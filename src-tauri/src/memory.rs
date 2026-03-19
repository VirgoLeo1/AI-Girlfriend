use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use tauri::AppHandle;

use crate::ai;
use crate::ai::ChatMessage;
use rusqlite::{params, Connection};

#[derive(Debug, Serialize, Deserialize, Clone)]
struct MemoryRecord {
    id: String,
    conversation_id: String,
    persona_id: String,
    text: String,
    emotion: String,
    ts: String,
    vector: Option<Vec<f32>>,
}

#[derive(Debug, Deserialize)]
struct IndexRequest {
    settings: ai::Settings,
    #[serde(rename = "conversationId")]
    conversation_id: String,
    #[serde(rename = "personaId")]
    persona_id: String,
    message: MessageInput,
}

#[derive(Debug, Deserialize)]
struct MessageInput {
    id: String,
    text: String,
    #[serde(default)]
    emotion: String,
    ts: String,
}

#[derive(Debug, Deserialize)]
struct SearchRequest {
    settings: ai::Settings,
    query: String,
    #[serde(rename = "topK")]
    top_k: usize,
    #[serde(rename = "conversationId")]
    conversation_id: String,
    #[serde(rename = "personaId")]
    persona_id: String,
}

#[derive(Debug, Deserialize)]
struct SummaryRequest {
    settings: ai::Settings,
    #[serde(rename = "conversationId")]
    conversation_id: String,
    #[serde(rename = "personaId")]
    persona_id: String,
    messages: Vec<MessageInput>,
}

#[derive(Debug, Deserialize)]
struct SnapshotPayload {
    ts: String,
    #[serde(rename = "conversationId")]
    conversation_id: String,
    #[serde(rename = "personaId")]
    persona_id: String,
    memories: Vec<SnapshotMemory>,
}

#[derive(Debug, Deserialize)]
struct SnapshotMemory {
    id: String,
    title: String,
    #[serde(default)]
    content: String,
    heat: f32,
    emotion: String,
    #[serde(default)]
    #[serde(rename = "emotionIntensity")]
    emotion_intensity: f32,
    #[serde(default = "default_importance")]
    importance: f32,
    #[serde(default = "default_frequency")]
    frequency: i32,
    #[serde(rename = "conversationId")]
    conversation_id: String,
    #[serde(rename = "personaId")]
    persona_id: String,
    #[serde(rename = "lastSeen")]
    last_seen: i64,
    #[serde(default)]
    #[serde(rename = "createdAt")]
    created_at: i64,
    #[serde(default)]
    archived: bool,
    #[serde(default)]
    tags: Vec<String>,
}

fn default_importance() -> f32 { 40.0 }
fn default_frequency() -> i32 { 1 }

fn data_dir(_app: &AppHandle) -> PathBuf {
    std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("data")
        .join("aigirlfriend")
}

fn ensure_dir(path: &Path) -> Result<(), String> {
    fs::create_dir_all(path).map_err(|e| e.to_string())
}

fn vectors_path(app: &AppHandle) -> PathBuf {
    data_dir(app).join("memory").join("memory.db")
}

fn open_db(app: &AppHandle) -> Result<Connection, String> {
    let path = vectors_path(app);
    ensure_dir(path.parent().unwrap_or(Path::new(".")))?;
    let conn = Connection::open(path).map_err(|e| e.to_string())?;
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS embeddings (
            id TEXT PRIMARY KEY,
            conversation_id TEXT,
            persona_id TEXT,
            text TEXT,
            emotion TEXT,
            ts TEXT,
            vector TEXT,
            created_at INTEGER
        );
        CREATE TABLE IF NOT EXISTS memories (
            id TEXT PRIMARY KEY,
            conversation_id TEXT,
            persona_id TEXT,
            title TEXT,
            content TEXT DEFAULT '',
            emotion TEXT,
            emotion_intensity REAL DEFAULT 30,
            heat REAL,
            importance REAL DEFAULT 40,
            frequency INTEGER DEFAULT 1,
            last_seen INTEGER,
            created_at INTEGER DEFAULT 0,
            archived INTEGER DEFAULT 0,
            tags TEXT DEFAULT '[]'
        );
        CREATE TABLE IF NOT EXISTS summaries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id TEXT,
            persona_id TEXT,
            summary TEXT,
            window_start TEXT,
            window_end TEXT,
            created_at INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_embed_conv_persona ON embeddings (conversation_id, persona_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_memory_conv_persona ON memories (conversation_id, persona_id, last_seen);
        ",
    )
    .map_err(|e| e.to_string())?;
    Ok(conn)
}

fn cosine(a: &[f32], b: &[f32]) -> f32 {
    if a.is_empty() || b.is_empty() || a.len() != b.len() {
        return 0.0;
    }
    let mut dot = 0.0;
    let mut na = 0.0;
    let mut nb = 0.0;
    for i in 0..a.len() {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }
    if na == 0.0 || nb == 0.0 {
        0.0
    } else {
        dot / (na.sqrt() * nb.sqrt())
    }
}

#[tauri::command]
pub async fn index_memory(app: AppHandle, payload: String) -> Result<(), String> {
    let req: IndexRequest = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let mut vector: Option<Vec<f32>> = None;
    if !req.settings.api_key.trim().is_empty() && !req.settings.embed_model.trim().is_empty() {
        let embed_payload = serde_json::json!({
            "settings": req.settings,
            "input": [req.message.text.clone()]
        });
        let result = ai::embed_texts(embed_payload.to_string()).await?;
        if let Some(first) = result.first() {
            vector = Some(first.clone());
        }
    }

    let record = MemoryRecord {
        id: req.message.id,
        conversation_id: req.conversation_id,
        persona_id: req.persona_id,
        text: req.message.text,
        emotion: if req.message.emotion.is_empty() {
            "record".to_string()
        } else {
            req.message.emotion
        },
        ts: req.message.ts,
        vector,
    };
    let conn = open_db(&app)?;
    let vector_json = record
        .vector
        .as_ref()
        .map(|v| serde_json::to_string(v).unwrap_or_default())
        .unwrap_or_default();
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;
    conn.execute(
        "INSERT OR REPLACE INTO embeddings (id, conversation_id, persona_id, text, emotion, ts, vector, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            record.id,
            record.conversation_id,
            record.persona_id,
            record.text,
            record.emotion,
            record.ts,
            vector_json,
            now
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn search_memory(app: AppHandle, payload: String) -> Result<Vec<String>, String> {
    let req: SearchRequest = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let mut query_vec: Option<Vec<f32>> = None;
    if !req.settings.api_key.trim().is_empty() && !req.settings.embed_model.trim().is_empty() {
        let embed_payload = serde_json::json!({
            "settings": req.settings.clone(),
            "input": [req.query.clone()]
        });
        let query_vecs = ai::embed_texts(embed_payload.to_string()).await?;
        if let Some(first) = query_vecs.first() {
            query_vec = Some(first.clone());
        }
    }

    let conn = open_db(&app)?;
    let mut stmt = conn
        .prepare(
            "SELECT text, emotion, ts, vector
             FROM embeddings
             WHERE conversation_id = ?1 AND persona_id = ?2
             ORDER BY created_at DESC
             LIMIT 2000",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![req.conversation_id, req.persona_id], |row| {
            let text: String = row.get(0)?;
            let emotion: String = row.get(1)?;
            let ts: String = row.get(2)?;
            let vector_json: String = row.get(3)?;
            let vector: Option<Vec<f32>> = serde_json::from_str(&vector_json).ok();
            Ok(MemoryRecord {
                id: format!("{}-{}", &text, &ts),
                conversation_id: req.conversation_id.clone(),
                persona_id: req.persona_id.clone(),
                text,
                emotion,
                ts,
                vector,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut records: Vec<MemoryRecord> = vec![];
    for r in rows {
        if let Ok(record) = r {
            records.push(record);
        }
    }

    if query_vec.is_none() {
        let mut scored: Vec<(f32, String)> = records
            .into_iter()
            .map(|r| {
                let score = r
                    .text
                    .to_lowercase()
                    .matches(&req.query.to_lowercase())
                    .count() as f32;
                (score, r.text)
            })
            .filter(|(s, _)| *s > 0.0)
            .collect();
        scored.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));
        let mut results: Vec<String> = scored
            .into_iter()
            .take(req.top_k)
            .map(|(_, t)| t)
            .collect();
        if let Ok(summary) = latest_summary(&conn, &req.conversation_id, &req.persona_id) {
            if let Some(text) = summary {
                results.push(text);
            }
        }
        return Ok(results);
    }
    let query_vec = match query_vec {
        Some(v) => v,
        None => return Ok(vec![]),
    };

    let mut scored: Vec<(f32, String)> = records
        .into_iter()
        .filter_map(|r| r.vector.map(|v| (cosine(&query_vec, &v), r.text)))
        .collect();
    scored.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));
    let mut results: Vec<String> = scored
        .into_iter()
        .take(req.top_k)
        .map(|(_, t)| t)
        .collect();
    if let Ok(summary) = latest_summary(&conn, &req.conversation_id, &req.persona_id) {
        if let Some(text) = summary {
            results.push(text);
        }
    }
    Ok(results)
}

#[tauri::command]
pub fn write_memory_snapshot(app: AppHandle, payload: String) -> Result<(), String> {
    let dir = data_dir(&app).join("memory");
    ensure_dir(&dir)?;
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let path = dir.join(format!("snapshot_{}.json", ts));
    fs::write(path, &payload).map_err(|e| e.to_string())?;

    let snapshot: SnapshotPayload = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let mut conn = open_db(&app)?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    for mem in snapshot.memories {
        let tags_json = serde_json::to_string(&mem.tags).unwrap_or_else(|_| "[]".to_string());
        tx.execute(
            "INSERT OR REPLACE INTO memories (id, conversation_id, persona_id, title, content, emotion, emotion_intensity, heat, importance, frequency, last_seen, created_at, archived, tags)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
            params![
                mem.id,
                mem.conversation_id,
                mem.persona_id,
                mem.title,
                mem.content,
                mem.emotion,
                mem.emotion_intensity,
                mem.heat,
                mem.importance,
                mem.frequency,
                mem.last_seen,
                mem.created_at,
                mem.archived as i32,
                tags_json
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn summarize_conversation(app: AppHandle, payload: String) -> Result<(), String> {
    let req: SummaryRequest = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let window_start = req.messages.first().map(|m| m.ts.clone()).unwrap_or_default();
    let window_end = req.messages.last().map(|m| m.ts.clone()).unwrap_or_default();

    let summary = if req.settings.api_key.trim().is_empty() || req.settings.model.trim().is_empty() {
        fallback_summary(&req.messages)
    } else {
        let prompt = format!(
            "Summarize the conversation in 2-3 sentences, keep emotions and key facts:\n{}",
            req.messages
                .iter()
                .map(|m| format!("{}: {}", if m.emotion.is_empty() { "dialogue" } else { &m.emotion }, m.text))
                .collect::<Vec<String>>()
                .join("\n")
        );
        let messages = vec![
            ChatMessage {
                role: "system".to_string(),
                content: "You are a helpful memory curator.".to_string(),
            },
            ChatMessage {
                role: "user".to_string(),
                content: prompt,
            },
        ];
        let payload = serde_json::json!({
            "settings": req.settings,
            "messages": messages
        });
        match ai::chat_completion(payload.to_string()).await {
            Ok(text) => if text.trim().is_empty() { fallback_summary(&req.messages) } else { text },
            Err(_) => fallback_summary(&req.messages),
        }
    };

    let conn = open_db(&app)?;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;
    conn.execute(
        "INSERT INTO summaries (conversation_id, persona_id, summary, window_start, window_end, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            req.conversation_id,
            req.persona_id,
            summary,
            window_start,
            window_end,
            now
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn latest_summary(
    conn: &Connection,
    conversation_id: &str,
    persona_id: &str,
) -> Result<Option<String>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT summary FROM summaries
             WHERE conversation_id = ?1 AND persona_id = ?2
             ORDER BY created_at DESC
             LIMIT 1",
        )
        .map_err(|e| e.to_string())?;
    let mut rows = stmt
        .query(params![conversation_id, persona_id])
        .map_err(|e| e.to_string())?;
    if let Some(row) = rows.next().map_err(|e| e.to_string())? {
        let summary: String = row.get(0).map_err(|e| e.to_string())?;
        Ok(Some(format!("Summary: {}", summary)))
    } else {
        Ok(None)
    }
}

fn fallback_summary(messages: &[MessageInput]) -> String {
    let mut out: Vec<String> = vec![];
    for m in messages.iter().rev().take(3).rev() {
        let trimmed: String = m.text.chars().take(40).collect();
        let text = if m.text.chars().count() > 40 {
            format!("{}...", trimmed)
        } else {
            m.text.clone()
        };
        out.push(text);
    }
    format!("Summary: {}", out.join(" / "))
}
