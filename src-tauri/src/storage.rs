use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::AppHandle;

/// Simple global state persistence - one JSON file for the entire app state.
/// TypeScript serializes the full AppState as a JSON string; Rust stores it verbatim.

pub fn data_dir(_app: &AppHandle) -> PathBuf {
    // Portable mode: data stored in ./data/aigirlfriend relative to CWD
    std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("data")
        .join("aigirlfriend")
}

fn global_state_path(app: &AppHandle) -> PathBuf {
    data_dir(app).join("state.json")
}

fn ensure_dir(path: &Path) -> Result<(), String> {
    fs::create_dir_all(path).map_err(|e| format!("create_dir_all failed: {}", e))
}

/// Read the global app state. Returns the raw JSON string, or null if no file exists.
#[tauri::command]
pub fn read_state(app: AppHandle) -> Result<Option<String>, String> {
    let path = global_state_path(&app);
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("read_state failed: {}", e))?;
    if content.trim().is_empty() {
        return Ok(None);
    }
    Ok(Some(content))
}

/// Write the global app state. Payload is the full AppState as a JSON string.
#[tauri::command]
pub fn write_state(app: AppHandle, payload: String) -> Result<(), String> {
    let path = global_state_path(&app);
    if let Some(parent) = path.parent() {
        ensure_dir(parent)?;
    }
    // Validate it's valid JSON before writing
    let _: serde_json::Value =
        serde_json::from_str(&payload).map_err(|e| format!("invalid JSON: {}", e))?;
    fs::write(&path, &payload).map_err(|e| format!("write_state failed: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn append_message(app: AppHandle, conversation_id: String, message: String) -> Result<(), String> {
    let log_dir = data_dir(&app).join("logs");
    ensure_dir(&log_dir)?;
    let path = log_dir.join(format!("{}.jsonl", conversation_id));

    // Append one line
    use std::io::Write;
    let mut file = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
        .map_err(|e| format!("append_message open failed: {}", e))?;
    writeln!(file, "{}", message).map_err(|e| format!("append_message write failed: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn heartbeat(_app: AppHandle, _snapshot: String) -> Result<String, String> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    Ok(format!("heartbeat_ok_{}", now))
}

#[tauri::command]
pub fn export_memory_package(app: AppHandle) -> Result<String, String> {
    let state_path = global_state_path(&app);
    if !state_path.exists() {
        return Err("No state file found".to_string());
    }
    let content = fs::read_to_string(&state_path).map_err(|e| e.to_string())?;

    // Write export to data/exports/
    let export_dir = data_dir(&app).join("exports");
    ensure_dir(&export_dir)?;
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let export_path = export_dir.join(format!("memory_export_{}.json", ts));
    fs::write(&export_path, &content).map_err(|e| e.to_string())?;

    Ok(export_path.to_string_lossy().to_string())
}
