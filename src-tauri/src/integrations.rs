use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{AppHandle, State, Manager};
use tokio::time::sleep;

#[derive(Debug, Serialize, Deserialize)]
pub struct TestResult {
    pub ok: bool,
    pub message: String,
}

#[derive(Default)]
pub struct IntegrationState {
    telegram: Mutex<Option<IntegrationRunner>>,
    discord: Mutex<Option<IntegrationRunner>>,
    dingtalk: Mutex<Option<IntegrationRunner>>,
}

impl IntegrationState {
    pub fn new() -> Self {
        Self {
            telegram: Mutex::new(None),
            discord: Mutex::new(None),
            dingtalk: Mutex::new(None),
        }
    }
}

struct IntegrationRunner {
    stop: Arc<AtomicBool>,
}

#[derive(Debug, Serialize, Clone)]
struct IntegrationPayload {
    platform: String,
    conversation_id: String,
    conversation_title: String,
    sender: String,
    text: String,
    ts: String,
}

#[tauri::command]
pub async fn test_telegram(bot_token: String) -> Result<TestResult, String> {
    if bot_token.trim().is_empty() {
        return Ok(TestResult {
            ok: false,
            message: "Bot Token 为空".to_string(),
        });
    }
    let url = format!("https://api.telegram.org/bot{}/getMe", bot_token);
    let client = reqwest::Client::new();
    let response = client.get(url).send().await.map_err(|e| e.to_string())?;
    let status = response.status();
    let body = response.text().await.map_err(|e| e.to_string())?;
    if status.is_success() {
        return Ok(TestResult { ok: true, message: "ok".to_string() });
    }
    Ok(TestResult {
        ok: false,
        message: format!("status {}: {}", status, body),
    })
}

#[tauri::command]
pub async fn test_feishu(app_id: String, app_secret: String) -> Result<TestResult, String> {
    if app_id.trim().is_empty() || app_secret.trim().is_empty() {
        return Ok(TestResult {
            ok: false,
            message: "App ID / App Secret 为空".to_string(),
        });
    }
    let url = "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal";
    let client = reqwest::Client::new();
    let response = client
        .post(url)
        .json(&serde_json::json!({
            "app_id": app_id,
            "app_secret": app_secret
        }))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let status = response.status();
    let body = response.text().await.map_err(|e| e.to_string())?;
    if status.is_success() {
        return Ok(TestResult { ok: true, message: "ok".to_string() });
    }
    Ok(TestResult {
        ok: false,
        message: format!("status {}: {}", status, body),
    })
}

#[derive(Debug, Deserialize)]
struct TelegramResponse {
    ok: bool,
    result: Vec<TelegramUpdate>,
}

#[derive(Debug, Deserialize)]
struct TelegramUpdate {
    update_id: i64,
    message: Option<TelegramMessage>,
}

#[derive(Debug, Deserialize)]
struct TelegramMessage {
    message_id: i64,
    date: i64,
    text: Option<String>,
    chat: TelegramChat,
    from: Option<TelegramUser>,
}

#[derive(Debug, Deserialize)]
struct TelegramChat {
    id: i64,
    title: Option<String>,
    username: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TelegramUser {
    username: Option<String>,
    first_name: Option<String>,
}

#[tauri::command]
pub async fn start_telegram(
    app: AppHandle,
    state: State<'_, IntegrationState>,
    bot_token: String,
    chat_id: Option<String>,
) -> Result<TestResult, String> {
    if bot_token.trim().is_empty() {
        return Ok(TestResult {
            ok: false,
            message: "Bot Token 为空".to_string(),
        });
    }

    let mut guard = state.telegram.lock().map_err(|_| "lock failed".to_string())?;
    if guard.is_some() {
        return Ok(TestResult { ok: true, message: "已在运行".to_string() });
    }

    let stop = Arc::new(AtomicBool::new(false));
    let stop_clone = stop.clone();
    let app_clone = app.clone();
    let token = bot_token.clone();
    let filter_chat = chat_id.clone();

    tauri::async_runtime::spawn(async move {
        let client = reqwest::Client::new();
        let mut offset: i64 = 0;
        loop {
            if stop_clone.load(Ordering::Relaxed) {
                break;
            }
            let url = format!(
                "https://api.telegram.org/bot{}/getUpdates?timeout=20&offset={}",
                token, offset
            );
            let response = match client.get(&url).send().await {
                Ok(r) => r,
                Err(_) => {
                    sleep(Duration::from_secs(2)).await;
                    continue;
                }
            };
            let body = match response.text().await {
                Ok(t) => t,
                Err(_) => continue,
            };
            let parsed: TelegramResponse = match serde_json::from_str(&body) {
                Ok(p) => p,
                Err(_) => continue,
            };
            if !parsed.ok {
                sleep(Duration::from_secs(2)).await;
                continue;
            }
            for update in parsed.result {
                offset = update.update_id + 1;
                let msg = match update.message {
                    Some(m) => m,
                    None => continue,
                };
                let text = match msg.text {
                    Some(t) => t,
                    None => continue,
                };
                let chat_id_str = msg.chat.id.to_string();
                if let Some(filter) = &filter_chat {
                    if !filter.trim().is_empty() && filter.trim() != chat_id_str {
                        continue;
                    }
                }
                let sender = msg
                    .from
                    .and_then(|u| u.username.or(u.first_name))
                    .unwrap_or_else(|| "Telegram 用户".to_string());
                let title = msg
                    .chat
                    .title
                    .or(msg.chat.username)
                    .unwrap_or_else(|| format!("Telegram {}", chat_id_str));
                let payload = IntegrationPayload {
                    platform: "telegram".to_string(),
                    conversation_id: format!("ext_telegram_{}", chat_id_str),
                    conversation_title: format!("Telegram · {}", title),
                    sender,
                    text,
                    ts: msg.date.to_string(),
                };
                let _ = app_clone.emit_all("integration_message", payload);
            }
        }
    });

    *guard = Some(IntegrationRunner { stop });
    Ok(TestResult { ok: true, message: "started".to_string() })
}

#[tauri::command]
pub async fn stop_telegram(state: State<'_, IntegrationState>) -> Result<TestResult, String> {
    let mut guard = state.telegram.lock().map_err(|_| "lock failed".to_string())?;
    if let Some(runner) = guard.take() {
        runner.stop.store(true, Ordering::Relaxed);
    }
    Ok(TestResult { ok: true, message: "stopped".to_string() })
}

#[derive(Debug, Deserialize)]
struct DiscordAuthor {
    username: String,
}

#[derive(Debug, Deserialize)]
struct DiscordMessage {
    id: String,
    content: String,
    author: DiscordAuthor,
    timestamp: String,
}

fn parse_snowflake(id: &str) -> Option<u64> {
    id.parse::<u64>().ok()
}

#[tauri::command]
pub async fn start_discord(
    app: AppHandle,
    state: State<'_, IntegrationState>,
    bot_token: String,
    channel_id: String,
) -> Result<TestResult, String> {
    if bot_token.trim().is_empty() || channel_id.trim().is_empty() {
        return Ok(TestResult { ok: false, message: "Token 或 Channel ID 为空".to_string() });
    }

    let mut guard = state.discord.lock().map_err(|_| "lock failed".to_string())?;
    if guard.is_some() {
        return Ok(TestResult { ok: true, message: "已在运行".to_string() });
    }

    let stop = Arc::new(AtomicBool::new(false));
    let stop_clone = stop.clone();
    let app_clone = app.clone();
    let token = bot_token.clone();
    let channel = channel_id.clone();

    tauri::async_runtime::spawn(async move {
        let client = reqwest::Client::new();
        let mut last_id: u64 = 0;
        loop {
            if stop_clone.load(Ordering::Relaxed) {
                break;
            }
            let url = format!(
                "https://discord.com/api/v10/channels/{}/messages?limit=20",
                channel
            );
            let response = match client
                .get(&url)
                .header("Authorization", format!("Bot {}", token))
                .send()
                .await
            {
                Ok(r) => r,
                Err(_) => {
                    sleep(Duration::from_secs(3)).await;
                    continue;
                }
            };
            let body = match response.text().await {
                Ok(t) => t,
                Err(_) => continue,
            };
            let messages: Vec<DiscordMessage> = match serde_json::from_str(&body) {
                Ok(m) => m,
                Err(_) => {
                    sleep(Duration::from_secs(3)).await;
                    continue;
                }
            };
            for msg in messages.into_iter().rev() {
                let id_num = parse_snowflake(&msg.id).unwrap_or(0);
                if id_num <= last_id {
                    continue;
                }
                last_id = id_num;
                if msg.content.trim().is_empty() {
                    continue;
                }
                let payload = IntegrationPayload {
                    platform: "discord".to_string(),
                    conversation_id: format!("ext_discord_{}", channel),
                    conversation_title: format!("Discord · {}", channel),
                    sender: msg.author.username,
                    text: msg.content,
                    ts: msg.timestamp,
                };
                let _ = app_clone.emit_all("integration_message", payload);
            }
            sleep(Duration::from_secs(4)).await;
        }
    });

    *guard = Some(IntegrationRunner { stop });
    Ok(TestResult { ok: true, message: "started".to_string() })
}

#[tauri::command]
pub async fn stop_discord(state: State<'_, IntegrationState>) -> Result<TestResult, String> {
    let mut guard = state.discord.lock().map_err(|_| "lock failed".to_string())?;
    if let Some(runner) = guard.take() {
        runner.stop.store(true, Ordering::Relaxed);
    }
    Ok(TestResult { ok: true, message: "stopped".to_string() })
}

#[tauri::command]
pub async fn test_dingtalk(webhook_url: String) -> Result<TestResult, String> {
    if webhook_url.trim().is_empty() {
        return Ok(TestResult {
            ok: false,
            message: "Webhook URL 为空".to_string(),
        });
    }
    // 钉钉机器人 webhook 发送消息格式
    let client = reqwest::Client::new();
    let payload = serde_json::json!({
        "msgtype": "text",
        "text": {
            "content": "🔔 AIGF 连接测试：收到这条消息说明钉钉集成工作正常。"
        }
    });
    let response = client.post(&webhook_url).json(&payload).send().await.map_err(|e| e.to_string())?;
    let status = response.status();
    let body = response.text().await.map_err(|e| e.to_string())?;
    if status.is_success() {
        return Ok(TestResult { ok: true, message: "钉钉 webhook 可访问".to_string() });
    }
    Ok(TestResult {
        ok: false,
        message: format!("status {}: {}", status, body),
    })
}

#[tauri::command]
pub async fn start_dingtalk(
    app: AppHandle,
    state: State<'_, IntegrationState>,
    webhook_url: String,
    _chat_id: Option<String>,
) -> Result<TestResult, String> {
    if webhook_url.trim().is_empty() {
        return Ok(TestResult {
            ok: false,
            message: "Webhook URL 为空".to_string(),
        });
    }

    // 在获取锁之前先检查是否已在运行，避免锁被跨越 await 持有
    let already_running = {
        let guard = state.dingtalk.lock().map_err(|_| "lock failed".to_string())?;
        guard.is_some()
    };
    if already_running {
        return Ok(TestResult { ok: true, message: "已在运行".to_string() });
    }

    // 发送一条启动通知到钉钉（在获取锁之前）
    let client = reqwest::Client::new();
    let payload = serde_json::json!({
        "msgtype": "text",
        "text": {
            "content": "🤖 AIGF 已连接，现在可以通过此机器人发送消息。"
        }
    });
    let _ = client.post(&webhook_url).json(&payload).send().await;

    // 现在获取锁并设置 runner
    let mut guard = state.dingtalk.lock().map_err(|_| "lock failed".to_string())?;
    if guard.is_some() {
        return Ok(TestResult { ok: true, message: "已在运行".to_string() });
    }
    let stop = Arc::new(AtomicBool::new(false));
    *guard = Some(IntegrationRunner { stop });

    Ok(TestResult { ok: true, message: "钉钉已连接（单向发送）".to_string() })
}

#[tauri::command]
pub async fn stop_dingtalk(state: State<'_, IntegrationState>) -> Result<TestResult, String> {
    let mut guard = state.dingtalk.lock().map_err(|_| "lock failed".to_string())?;
    if let Some(runner) = guard.take() {
        runner.stop.store(true, Ordering::Relaxed);
    }
    Ok(TestResult { ok: true, message: "stopped".to_string() })
}

#[tauri::command]
pub async fn send_dingtalk_message(webhook_url: String, content: String) -> Result<TestResult, String> {
    if webhook_url.trim().is_empty() || content.trim().is_empty() {
        return Ok(TestResult {
            ok: false,
            message: "Webhook URL 或消息内容为空".to_string(),
        });
    }
    let client = reqwest::Client::new();
    // 如果内容过长，截断到钉钉限制（约 1000 字）
    let truncated = if content.len() > 1000 { &content[..1000] } else { &content };
    let payload = serde_json::json!({
        "msgtype": "text",
        "text": {
            "content": truncated
        }
    });
    let response = client.post(&webhook_url).json(&payload).send().await.map_err(|e| e.to_string())?;
    let status = response.status();
    if status.is_success() {
        Ok(TestResult { ok: true, message: "sent".to_string() })
    } else {
        let body = response.text().await.map_err(|e| e.to_string())?;
        Ok(TestResult {
            ok: false,
            message: format!("status {}: {}", status, body),
        })
    }
}
