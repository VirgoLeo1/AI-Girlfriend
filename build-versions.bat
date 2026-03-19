@echo off
chcp 65001 >nul 2>&1
title AIGF Build - Full & Lite

echo [1/4] 瀹夎渚濊禆...
call npm install

echo [2/4] 鏋勫缓瀹屾暣鐗?(Full - 鍚?TTS)...
copy /y .env.full .env >nul
call npm run build
if exist "src-tauri\target" (
  echo 娓呯悊鏃х殑 Rust 鏋勫缓缂撳瓨...
  cd src-tauri
  cargo clean
  cd ..
)
call npx tauri build
ren "src-tauri\target\release\bundle" bundle-full 2>nul
echo [瀹屾暣鐗圿 鏋勫缓瀹屾垚

echo [3/4] 鏋勫缓绮剧畝鐗?(Lite - 涓嶅惈 TTS)...
copy /y .env.lite .env >nul
cd src-tauri
cargo clean
cd ..
call npx tauri build --features lite
ren "src-tauri\target\release\bundle" bundle-lite 2>nul
echo [绮剧畝鐗圿 鏋勫缓瀹屾垚

echo [4/4] 鎭㈠榛樿鐜...
copy /y .env.full .env >nul

echo.
echo 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲
echo  鏋勫缓瀹屾垚锛?echo  瀹屾暣鐗? src-tauri\target\release\bundle-full\
echo  绮剧畝鐗? src-tauri\target\release\bundle-lite\
echo 鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲
pause
