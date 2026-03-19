Set-Location $PSScriptRoot

Write-Output "Starting AI Girlfriend dev app..."
Write-Output "If this is the first run, dependencies will be installed."

if (-not (Test-Path -Path "node_modules")) {
  Write-Output "Installing npm dependencies..."
  cmd /c npm install
}

Write-Output "Launching Tauri dev..."
cmd /c npm run tauri:dev
