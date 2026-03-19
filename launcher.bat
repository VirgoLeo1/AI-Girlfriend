@echo off
chcp 65001 >nul 2>&1
title AI Girlfriend Launcher

:MENU
cls
echo.
echo  鈺斺晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?echo  鈺?      AI Girlfriend Launcher          鈺?echo  鈺?           v0.1.0                     鈺?echo  鈺犫晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?echo  鈺?                                      鈺?echo  鈺?  1. 鍚姩妗岄潰绋嬪簭 (Tauri App)         鈺?echo  鈺?  2. 鍚姩缃戦〉鐗?(WEBUI)               鈺?echo  鈺?  3. 鏋勫缓瀹屾暣鐗?(Full Build)          鈺?echo  鈺?  4. 鏋勫缓绮剧畝鐗?(Lite Build)          鈺?echo  鈺?  5. 鏋勫缓鍙岀増鏈?(Full + Lite)         鈺?echo  鈺?  6. 閫€鍑?                            鈺?echo  鈺?                                      鈺?echo  鈺氣晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺愨晲鈺?echo.
set /p choice="璇烽€夋嫨 [1-6]: "

if "%choice%"=="1" goto DESKTOP
if "%choice%"=="2" goto WEBUI
if "%choice%"=="3" goto BUILD_FULL
if "%choice%"=="4" goto BUILD_LITE
if "%choice%"=="5" goto BUILD_BOTH
if "%choice%"=="6" goto EXIT
echo 鏃犳晥閫夋嫨锛岃閲嶆柊杈撳叆銆?pause
goto MENU

:DESKTOP
echo.
echo [鍚姩] 姝ｅ湪鍚姩妗岄潰绋嬪簭...
cd /d "%~dp0"
if exist "src-tauri\target\release\AI Girlfriend.exe" (
    echo [淇℃伅] 鎵惧埌宸叉瀯寤虹殑妗岄潰绋嬪簭锛岀洿鎺ュ惎鍔?..
    start "" "src-tauri\target\release\AI Girlfriend.exe"
) else (
    echo [淇℃伅] 鏈壘鍒板凡鏋勫缓绋嬪簭锛屼娇鐢ㄥ紑鍙戞ā寮忓惎鍔?..
    echo [鎻愮ず] 棣栨鍚姩鍙兘闇€瑕佽緝闀挎椂闂?..
    call npm run tauri:dev
)
goto END

:WEBUI
echo.
echo [鍚姩] 姝ｅ湪鍚姩缃戦〉鐗?..
cd /d "%~dp0"
echo [淇℃伅] 鍚姩寮€鍙戞湇鍔″櫒...
echo [淇℃伅] 娴忚鍣ㄥ皢鑷姩鎵撳紑 http://localhost:5173
call npm run dev
goto END

:BUILD_FULL
echo.
echo [鏋勫缓] 寮€濮嬫瀯寤哄畬鏁寸増...
cd /d "%~dp0"
echo [淇℃伅] 瀹夎渚濊禆...
call npm install
echo [淇℃伅] 鏋勫缓鍓嶇...
call npm run build
echo [淇℃伅] 鏋勫缓 Tauri 瀹屾暣鐗?(鍚?TTS)...
call npm run tauri:build -- --features full
echo.
echo [瀹屾垚] 瀹屾暣鐗堟瀯寤哄畬鎴愶紒
echo [浣嶇疆] src-tauri\target\release\bundle\
pause
goto MENU

:BUILD_LITE
echo.
echo [鏋勫缓] 寮€濮嬫瀯寤虹簿绠€鐗?..
cd /d "%~dp0"
echo [淇℃伅] 瀹夎渚濊禆...
call npm install
echo [淇℃伅] 鏋勫缓鍓嶇...
call npm run build
echo [淇℃伅] 鏋勫缓 Tauri 绮剧畝鐗?(涓嶅惈 TTS)...
call npm run tauri:build -- --features lite
echo.
echo [瀹屾垚] 绮剧畝鐗堟瀯寤哄畬鎴愶紒
echo [浣嶇疆] src-tauri\target\release\bundle\
pause
goto MENU

:BUILD_BOTH
echo.
echo [鏋勫缓] 寮€濮嬫瀯寤哄弻鐗堟湰 (Full + Lite)...
cd /d "%~dp0"
call build-versions.bat
goto MENU

:EXIT
echo 鍐嶈锛?exit /b 0

:END
