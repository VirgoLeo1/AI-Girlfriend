# ============================================
# AI Girlfriend 一键安装程序构建脚本
# ============================================
# 用法：在项目根目录运行 build-installer.ps1
# 需要：Inno Setup (https://jrsoftware.org/isinfo.php)
# ============================================

param(
    [switch]$SkipBuild,    # 跳过 Tauri 构建，直接打包
    [switch]$OpenOutput    # 构建完成后打开输出目录
)

$ErrorActionPreference = "Stop"

# 颜色输出函数
function Write-Step($msg) { Write-Host "🔨 $msg" -ForegroundColor Cyan }
function Write-Ok($msg) { Write-Host "✅ $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "⚠️  $msg" -ForegroundColor Yellow }
function Write-Err($msg) { Write-Host "❌ $msg" -ForegroundColor Red }

$projectRoot = Split-Path -Parent $PSScriptRoot
$installerDir = $PSScriptRoot
$distDir = Join-Path $installerDir "dist"
$outputDir = Join-Path $installerDir "output"

# ============================================
# 步骤 1：构建 Tauri Release
# ============================================
if (-not $SkipBuild) {
    Write-Step "构建 Tauri Release 版本..."
    
    Push-Location $projectRoot
    try {
        # 检查 Node 依赖
        if (-not (Test-Path "node_modules")) {
            Write-Step "安装前端依赖..."
            npm install
        }
        
        # 构建前端
        Write-Step "构建前端资源..."
        npm run build
        
        # 构建 Tauri
        Write-Step "构建 Tauri 应用..."
        npm run tauri build
        
        Write-Ok "Tauri 构建完成"
    } catch {
        Write-Err "Tauri 构建失败: $_"
        exit 1
    } finally {
        Pop-Location
    }
} else {
    Write-Warn "跳过 Tauri 构建 (-SkipBuild)"
}

# ============================================
# 步骤 2：收集构建产物
# ============================================
Write-Step "收集构建产物..."

# 清理旧的 dist
if (Test-Path $distDir) { Remove-Item $distDir -Recurse -Force }
New-Item -ItemType Directory -Path $distDir -Force | Out-Null

# Tauri 构建产物位置
$bundleDir = Join-Path $projectRoot "src-tauri\target\release\bundle"

# 方式1：查找 MSI 安装包
$msiFiles = Get-ChildItem $bundleDir -Filter "*.msi" -Recurse -ErrorAction SilentlyContinue

# 方式2：查找 NSIS 安装包
$nsisFiles = Get-ChildItem $bundleDir -Filter "*.exe" -Recurse -ErrorAction SilentlyContinue | 
    Where-Object { $_.Name -notmatch "uninstall" -and $_.Name -match "setup|installer" }

# 方式3：直接使用 release 目录的 exe
$releaseExe = Get-ChildItem (Join-Path $projectRoot "src-tauri\target\release") -Filter "*.exe" -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notmatch "wry|tauri" } |
    Select-Object -First 1

if ($msiFiles) {
    Write-Step "找到 MSI 安装包，直接使用..."
    Copy-Item $msiFiles[0].FullName $distDir -Force
    Write-Ok "MSI: $($msiFiles[0].Name)"
} elseif ($nsisFiles) {
    Write-Step "找到 NSIS 安装包，直接使用..."
    Copy-Item $nsisFiles[0].FullName $distDir -Force
    Write-Ok "EXE: $($nsisFiles[0].Name)"
} elseif ($releaseExe) {
    Write-Step "使用 Release exe 打包..."
    
    # 复制主程序
    Copy-Item $releaseExe.FullName $distDir -Force
    
    # 复制必要的资源文件
    $resourcesDir = Join-Path $projectRoot "src-tauri\target\release\resources"
    if (Test-Path $resourcesDir) {
        Copy-Item $resourcesDir "$distDir\resources" -Recurse -Force
    }
    
    # 复制 webview2 loader if exists
    $webview2 = Get-ChildItem (Join-Path $projectRoot "src-tauri\target\release") -Filter "*Webview2*" -ErrorAction SilentlyContinue
    if ($webview2) {
        Copy-Item $webview2.FullName $distDir -Force
    }
    
    Write-Ok "文件收集完成: $($releaseExe.Name)"
} else {
    Write-Err "找不到构建产物！请先运行 npm run tauri build"
    Write-Host "或者使用 -SkipBuild 跳过构建直接打包"
    exit 1
}

# ============================================
# 步骤 3：使用 Inno Setup 编译安装程序
# ============================================
$innoSetup = @(
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles}\Inno Setup 6\ISCC.exe",
    "C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
    "C:\Program Files\Inno Setup 6\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($innoSetup) {
    Write-Step "使用 Inno Setup 编译安装程序..."
    
    if (-not (Test-Path $outputDir)) {
        New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
    }
    
    $issFile = Join-Path $installerDir "AIGirlfriend.iss"
    & $innoSetup $issFile
    
    if ($LASTEXITCODE -eq 0) {
        $setupFile = Get-ChildItem $outputDir -Filter "AI-Girlfriend-Setup*.exe"
        if ($setupFile) {
            Write-Ok "安装程序已生成！"
            Write-Host ""
            Write-Host "📦 安装包：$($setupFile.FullName)" -ForegroundColor Yellow
            Write-Host "📏 大小：$([math]::Round($setupFile.Length / 1MB, 2)) MB" -ForegroundColor Yellow
            Write-Host ""
            
            if ($OpenOutput) {
                Invoke-Item $outputDir
            }
        }
    } else {
        Write-Err "Inno Setup 编译失败"
        exit 1
    }
} else {
    Write-Warn "未找到 Inno Setup，跳过安装程序编译"
    Write-Host ""
    Write-Host "请安装 Inno Setup：" -ForegroundColor Yellow
    Write-Host "  https://jrsoftware.org/isinfo.php" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "安装后运行：" -ForegroundColor Yellow
    Write-Host "  & `"$innoSetup`" `"$installerDir\AIGirlfriend.iss`"" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "或手动用 Inno Setup Compiler 打开 AIGirlfriend.iss" -ForegroundColor Yellow
    Write-Host ""
    
    # 生成 7z 便携版作为备选
    $7z = @(
        "${env:ProgramFiles}\7-Zip\7z.exe",
        "${env:ProgramFiles(x86)}\7-Zip\7z.exe",
        "7z"
    ) | Where-Object { Test-Path $_ -Or $_ -eq "7z" } | Select-Object -First 1
    
    if ($7z) {
        Write-Step "生成便携版压缩包..."
        $portableName = "AI-Girlfriend-Portable.zip"
        $portablePath = Join-Path $outputDir $portableName
        
        if (-not (Test-Path $outputDir)) {
            New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
        }
        
        Push-Location $distDir
        & $7z a -tzip $portablePath "*"
        Pop-Location
        
        if ($LASTEXITCODE -eq 0) {
            Write-Ok "便携版已生成：$portablePath"
        }
    }
}
