use serde::{Deserialize, Serialize};
#[cfg(feature = "tts")]
use base64::{engine::general_purpose, Engine as _};

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct Settings {
    #[serde(rename = "providerUrl")]
    pub provider_url: String,
    #[serde(rename = "apiKey")]
    pub api_key: String,
    pub model: String,
    #[serde(rename = "embedModel")]
    pub embed_model: String,
    pub temperature: f32,
    #[serde(rename = "maxTokens")]
    pub max_tokens: u32,
}

#[cfg(feature = "tts")]
#[derive(Debug, Deserialize)]
struct TtsSettings {
    #[serde(rename = "providerUrl")]
    provider_url: String,
    #[serde(rename = "apiKey")]
    api_key: String,
    #[serde(rename = "ttsModel")]
    tts_model: String,
    #[serde(rename = "ttsSpeed")]
    tts_speed: f32,
    #[serde(rename = "ttsFormat")]
    tts_format: String,
    voice: String,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Deserialize)]
struct ChatRequest {
    settings: Settings,
    messages: Vec<ChatMessage>,
}

#[derive(Debug, Serialize)]
struct ChatPayload<'a> {
    model: &'a str,
    messages: &'a [ChatMessage],
    temperature: f32,
    max_tokens: u32,
}

#[derive(Debug, Deserialize)]
struct ChatResponse {
    choices: Vec<ChatChoice>,
}

#[derive(Debug, Deserialize)]
struct ChatChoice {
    message: ChatChoiceMessage,
}

#[derive(Debug, Deserialize)]
struct ChatChoiceMessage {
    content: String,
}

#[derive(Debug, Deserialize)]
struct EmbedRequest {
    settings: Settings,
    input: Vec<String>,
}

#[derive(Debug, Serialize)]
struct EmbedPayload<'a> {
    model: &'a str,
    input: &'a [String],
}

#[derive(Debug, Deserialize)]
struct EmbedResponse {
    data: Vec<EmbedData>,
}

#[derive(Debug, Deserialize)]
struct EmbedData {
    embedding: Vec<f32>,
}

#[cfg(feature = "tts")]
#[derive(Debug, Deserialize)]
struct TtsRequest {
    settings: TtsSettings,
    input: String,
}

#[cfg(feature = "tts")]
#[derive(Debug, Serialize)]
struct TtsPayload<'a> {
    model: &'a str,
    input: &'a str,
    voice: &'a str,
    speed: f32,
    #[serde(rename = "response_format")]
    response_format: &'a str,
}

#[cfg(feature = "tts")]
#[derive(Debug, Serialize)]
pub struct TtsResponse {
    #[serde(rename = "dataUrl")]
    data_url: String,
}

fn normalize_base(base: &str, path: &str) -> String {
    let trimmed = base.trim_end_matches('/');
    if trimmed.ends_with("/v1") {
        return format!("{}{}", trimmed, path.replace("/v1", ""));
    }
    format!("{}{}", trimmed, path)
}

#[tauri::command]
pub async fn chat_completion(payload: String) -> Result<String, String> {
    let req: ChatRequest = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let url = normalize_base(&req.settings.provider_url, "/v1/chat/completions");
    let client = reqwest::Client::new();
    let response = client
        .post(url)
        .bearer_auth(req.settings.api_key)
        .json(&ChatPayload {
            model: &req.settings.model,
            messages: &req.messages,
            temperature: req.settings.temperature,
            max_tokens: req.settings.max_tokens,
        })
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let body = response.text().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        return Err(format!("chat error {}: {}", status, body));
    }
    let parsed: ChatResponse = serde_json::from_str(&body).map_err(|e| e.to_string())?;
    Ok(parsed
        .choices
        .first()
        .map(|c| c.message.content.clone())
        .unwrap_or_default())
}

#[tauri::command]
pub async fn embed_texts(payload: String) -> Result<Vec<Vec<f32>>, String> {
    let req: EmbedRequest = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    if req.settings.api_key.trim().is_empty() || req.settings.embed_model.trim().is_empty() {
        return Ok(vec![]);
    }
    let url = normalize_base(&req.settings.provider_url, "/v1/embeddings");
    let client = reqwest::Client::new();
    let response = client
        .post(url)
        .bearer_auth(req.settings.api_key)
        .json(&EmbedPayload {
            model: &req.settings.embed_model,
            input: &req.input,
        })
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let body = response.text().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        return Err(format!("embed error {}: {}", status, body));
    }
    let parsed: EmbedResponse = serde_json::from_str(&body).map_err(|e| e.to_string())?;
    Ok(parsed.data.into_iter().map(|d| d.embedding).collect())
}

#[cfg(feature = "tts")]
#[tauri::command]
pub async fn tts_speech(payload: String) -> Result<TtsResponse, String> {
    let req: TtsRequest = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let url = normalize_base(&req.settings.provider_url, "/v1/audio/speech");
    let client = reqwest::Client::new();
    let response = client
        .post(url)
        .bearer_auth(req.settings.api_key)
        .json(&TtsPayload {
            model: &req.settings.tts_model,
            input: &req.input,
            voice: &req.settings.voice,
            speed: req.settings.tts_speed,
            response_format: &req.settings.tts_format,
        })
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        return Err(format!("tts error {}: {}", status, String::from_utf8_lossy(&bytes)));
    }
    let encoded = general_purpose::STANDARD.encode(bytes);
    let mime = match req.settings.tts_format.as_str() {
        "wav" => "audio/wav",
        "opus" => "audio/ogg",
        "aac" => "audio/aac",
        "flac" => "audio/flac",
        _ => "audio/mpeg",
    };
    Ok(TtsResponse {
        data_url: format!("data:{};base64,{}", mime, encoded),
    })
}

#[cfg(not(feature = "tts"))]
#[tauri::command]
pub async fn tts_speech(_payload: String) -> Result<(), String> {
    Err("TTS 功能未启用（精简版）".to_string())
}
