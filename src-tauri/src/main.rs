#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    ai_girlfriend::run()
}

mod ai_girlfriend {
    use crate::storage;
    use crate::ai;
    use crate::memory;
    use crate::skills;
    use crate::integrations;
    use crate::log;

    pub fn run() {
        let context = tauri::generate_context!();
        
        tauri::Builder::default()
            .manage(integrations::IntegrationState::new())
            .invoke_handler(tauri::generate_handler![
                storage::read_state,
                storage::write_state,
                storage::append_message,
                storage::heartbeat,
                storage::export_memory_package,
                ai::chat_completion,
                ai::embed_texts,
                ai::tts_speech,
                memory::index_memory,
                memory::search_memory,
                memory::write_memory_snapshot,
                memory::summarize_conversation,
                skills::scan_skills,
                integrations::test_telegram,
                integrations::test_feishu,
                integrations::start_telegram,
                integrations::stop_telegram,
                integrations::start_discord,
                integrations::stop_discord,
                integrations::test_dingtalk,
                integrations::start_dingtalk,
                integrations::stop_dingtalk,
                integrations::send_dingtalk_message,
                log::save_log,
                log::read_logs
            ])
            .setup(|app| {
                // 检查 exe 同目录下是否有 dist/index.html 或 index.html
                let exe_dir = std::env::current_exe()
                    .ok()
                    .and_then(|p| p.parent().map(|p| p.to_path_buf()));
                
                let html_path = exe_dir
                    .as_ref()
                    .and_then(|d| {
                        let dist = d.join("dist").join("index.html");
                        if dist.exists() { Some(dist) }
                        else { let root = d.join("index.html"); if root.exists() { Some(root) } else { None } }
                    });
                
                if let Some(path) = html_path {
                    // 有本地文件，启动本地 HTTP 服务器
                    let serve_dir = path.parent().unwrap().to_path_buf();
                    
                    let (tx, rx) = std::sync::mpsc::channel();
                    
                    std::thread::spawn(move || {
                        use tokio::io::AsyncReadExt;
                        use tokio::io::AsyncWriteExt;
                        use tokio::net::TcpListener;
                        
                        let rt = tokio::runtime::Runtime::new().unwrap();
                        rt.block_on(async {
                            let listener = TcpListener::bind("127.0.0.1:18573").await.unwrap();
                            let port = listener.local_addr().unwrap().port();
                            let _ = tx.send(port);
                            
                            let base_dir = serve_dir.clone();
                            
                            loop {
                                let (mut stream, _) = listener.accept().await.unwrap();
                                let base = base_dir.clone();
                                
                                tokio::spawn(async move {
                                    let mut buf = [0u8; 4096];
                                    let n = stream.read(&mut buf).await.unwrap_or(0);
                                    if n == 0 { return; }
                                    
                                    let request = String::from_utf8_lossy(&buf[..n]);
                                    let path = request
                                        .lines()
                                        .next()
                                        .and_then(|line| line.split_whitespace().nth(1))
                                        .unwrap_or("/");
                                    
                                    let clean_path = path.split('?').next().unwrap_or("/");
                                    let clean_path = clean_path.trim_start_matches('/');
                                    let file_path = if clean_path.is_empty() {
                                        base.join("index.html")
                                    } else {
                                        base.join(clean_path)
                                    };
                                    
                                    let mime = if file_path.extension().map(|e| e == "html").unwrap_or(false) { "text/html; charset=utf-8" }
                                    else if file_path.extension().map(|e| e == "js").unwrap_or(false) { "application/javascript" }
                                    else if file_path.extension().map(|e| e == "css").unwrap_or(false) { "text/css" }
                                    else if file_path.extension().map(|e| e == "json").unwrap_or(false) { "application/json" }
                                    else if file_path.extension().map(|e| e == "png").unwrap_or(false) { "image/png" }
                                    else if file_path.extension().map(|e| e == "svg").unwrap_or(false) { "image/svg+xml" }
                                    else { "application/octet-stream" };
                                    
                                    match tokio::fs::read(&file_path).await {
                                        Ok(content) => {
                                            let header = format!(
                                                "HTTP/1.1 200 OK\r\nContent-Type: {}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                                                mime, content.len()
                                            );
                                            let _ = stream.write_all(header.as_bytes()).await;
                                            let _ = stream.write_all(&content).await;
                                        }
                                        Err(_) => {
                                            let body = "404 Not Found";
                                            let header = format!(
                                                "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                                                body.len()
                                            );
                                            let _ = stream.write_all(header.as_bytes()).await;
                                            let _ = stream.write_all(body.as_bytes()).await;
                                        }
                                    }
                                });
                            }
                        });
                    });
                    
                    let port = rx.recv().expect("Failed to get server port");
                    let url = format!("http://127.0.0.1:{}", port);
                    println!("Loading from: {}", url);
                    
                    let _window = tauri::WindowBuilder::new(
                        app,
                        "main".to_string(),
                        tauri::WindowUrl::External(url.parse().unwrap()),
                    )
                    .title("AI Girlfriend")
                    .inner_size(1280.0, 800.0)
                    .resizable(true)
                    .build()?;
                } else {
                    // 没有本地文件，用 bundled assets
                    let _window = tauri::WindowBuilder::new(
                        app,
                        "main".to_string(),
                        tauri::WindowUrl::App("index.html".into()),
                    )
                    .title("AI Girlfriend")
                    .inner_size(1280.0, 800.0)
                    .resizable(true)
                    .build()?;
                }
                
                Ok(())
            })
            .run(context)
            .expect("error while running tauri application");
    }
}

mod storage;
mod ai;
mod memory;
mod skills;
mod integrations;
mod log;
