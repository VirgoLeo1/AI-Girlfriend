@echo off
chcp 65001 >nul
echo ============================================
echo   AI Girlfriend 安装程序构建工具
echo ============================================
echo.
echo 正在检查环境...

REM 检查 Inno Setup
set "INNO="
for %%p in (
    "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
    "C:\Program Files\Inno Setup 6\ISCC.exe"
) do (
    if exist "%%p" set "INNO=%%p"
)

if defined INNO (
    echo [OK] 找到 Inno Setup
    echo.
    echo 正在构建安装程序...
    echo.
    
    REM 构建前端和 Tauri
    echo [1/3] 安装依赖...
    call npm install
    if errorlevel 1 goto :error
    
    echo [2/3] 构建前端...
    call npm run build
    if errorlevel 1 goto :error
    
    echo [3/3] 构建 Tauri...
    call npm run tauri build
    if errorlevel 1 goto :error
    
    echo.
    echo 正在编译安装程序...
    "%INNO%" "AIGirlfriend.iss"
    if errorlevel 1 goto :error
    
    echo.
    echo ============================================
    echo   ✅ 安装程序构建完成！
    echo ============================================
    echo.
    echo 安装包位置：output\
    echo.
    if exist "output" explorer "output"
    pause
    exit /b
) else (
    echo [!] 未找到 Inno Setup
    echo.
    echo 方式1：安装 Inno Setup（生成专业安装包）
    echo        下载地址：https://jrsoftware.org/isinfo.php
    echo        安装后重新运行本脚本
    echo.
    echo 方式2：生成便携版
    echo        需要 7-Zip（https://www.7-zip.org）
    echo.
    
    REM 尝试生成便携版
    set "SEVENZ="
    for %%p in (
        "C:\Program Files\7-Zip\7z.exe"
        "C:\Program Files (x86)\7-Zip\7z.exe"
    ) do (
        if exist "%%p" set "SEVENZ=%%p"
    )
    
    if defined SEVENZ (
        echo 正在构建便携版...
        echo.
        call npm install
        if errorlevel 1 goto :error
        call npm run build
        if errorlevel 1 goto :error
        call npm run tauri build
        if errorlevel 1 goto :error
        
        if not exist "output" mkdir output
        if not exist "dist" mkdir dist
        
        REM 复制构建产物
        for /f "delims=" %%i in ('dir /s /b "src-tauri\target\release\*.exe" 2^>nul ^| findstr /v "wry\|tauri\|d3dcompiler\|libGLES\|libEGL"') do (
            copy "%%i" "dist\" >nul
        )
        
        "%SEVENZ%" a -tzip "output\AI-Girlfriend-Portable.zip" ".\dist\*"
        
        echo.
        echo ============================================
        echo   ✅ 便携版构建完成！
        echo ============================================
        echo.
        echo 压缩包位置：output\AI-Girlfriend-Portable.zip
        echo.
        if exist "output" explorer "output"
    ) else (
        echo 请先安装以下任一工具：
        echo   - Inno Setup: https://jrsoftware.org/isinfo.php
        echo   - 7-Zip: https://www.7-zip.org
    )
    pause
    exit /b
)

:error
echo.
echo ❌ 构建失败！请检查上方错误信息。
pause
exit /b 1
