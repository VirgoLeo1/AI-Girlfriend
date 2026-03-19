use serde::Deserialize;
use std::fs;
use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use tauri::AppHandle;

/// Log directory: data/aigirlfriend/logs/
fn log_dir(app: &AppHandle) -> PathBuf {
    super::storage::data_dir(app).join("logs")
}

fn ensure_dir(path: &std::path::Path) -> Result<(), String> {
    fs::create_dir_all(path).map_err(|e| e.to_string())
}

#[derive(Debug, Deserialize)]
struct SaveLogPayload {
    level: String,
    tag: String,
    msg: String,
    #[serde(default)]
    ts: String,
}

/// Save a frontend log entry to file
#[tauri::command]
pub fn save_log(app: AppHandle, payload: String) -> Result<(), String> {
    let req: SaveLogPayload = serde_json::from_str(&payload).map_err(|e| e.to_string())?;
    let dir = log_dir(&app);
    ensure_dir(&dir)?;

    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    let path = dir.join(format!("{}.log", today));

    let ts = if req.ts.is_empty() {
        chrono::Local::now().format("%H:%M:%S%.3f").to_string()
    } else {
        req.ts
    };

    let line = format!("[{}] [{}] [{}] {}\n", ts, req.level, req.tag, req.msg);

    use std::io::Write;
    let mut file = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
        .map_err(|e| e.to_string())?;
    file.write_all(line.as_bytes()).map_err(|e| e.to_string())?;

    Ok(())
}

/// Read logs by name (heartbeat, memory, integrations, etc.)
#[tauri::command]
pub fn read_logs(app: AppHandle, name: String, limit: Option<usize>) -> Result<String, String> {
    let dir = log_dir(&app);
    if !dir.exists() {
        return Ok(String::new());
    }

    let max_lines = limit.unwrap_or(200);

    // Try named log file first: logs/{name}.log, then fall back to today's log
    let named_path = dir.join(format!("{}.log", name));
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    let today_path = dir.join(format!("{}.log", today));

    let path = if named_path.exists() {
        named_path
    } else if today_path.exists() {
        today_path.clone()
    } else {
        // Find latest .log file
        let mut entries: Vec<_> = fs::read_dir(&dir)
            .map_err(|e| e.to_string())?
            .filter_map(|e| e.ok())
            .filter(|e| e.path().extension().map_or(false, |ext| ext == "log"))
            .collect();
        entries.sort_by_key(|e| e.file_name());
        match entries.last() {
            Some(e) => e.path(),
            None => return Ok(String::new()),
        }
    };

    let file = fs::File::open(&path).map_err(|e| e.to_string())?;
    let reader = BufReader::new(file);
    let lines: Vec<String> = reader.lines().filter_map(|l| l.ok()).collect();

    // Filter by name tag if reading from a combined log
    let filtered: Vec<String> = if path == today_path || path.file_name().map_or(false, |f| f.to_string_lossy().contains("-")) {
        lines
            .into_iter()
            .filter(|l| l.contains(&format!("[{}]", name)) || name == "all")
            .collect()
    } else {
        lines
    };

    let start = if filtered.len() > max_lines {
        filtered.len() - max_lines
    } else {
        0
    };
    Ok(filtered[start..].join("\n"))
}
