use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Serialize, Deserialize)]
pub struct SkillToggle {
    id: String,
    name: String,
    description: String,
    enabled: bool,
}

#[tauri::command]
pub fn scan_skills(dir: String) -> Result<Vec<SkillToggle>, String> {
    let path = Path::new(&dir);
    if !path.exists() {
        return Ok(vec![]);
    }
    let mut items: Vec<SkillToggle> = vec![];
    let entries = fs::read_dir(path).map_err(|e| e.to_string())?;
    for entry in entries {
        if let Ok(entry) = entry {
            let path = entry.path();
            if path.is_dir() {
                continue;
            }
            let file_name = path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("skill");
            let id = file_name.replace(' ', "_").to_lowercase();
            let mut description = "OpenClaw 技能".to_string();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(raw) = fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
                        if let Some(desc) = val.get("description").and_then(|d| d.as_str()) {
                            description = desc.to_string();
                        }
                    }
                }
            }
            items.push(SkillToggle {
                id,
                name: file_name.to_string(),
                description,
                enabled: true,
            });
        }
    }
    Ok(items)
}
