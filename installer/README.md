# AI Girlfriend 安装程序构建

## 一键构建

### 方式 1：安装 Inno Setup（推荐，生成专业安装包）

1. 下载安装 Inno Setup：https://jrsoftware.org/isinfo.php
2. 双击运行 `build-installer.bat`
3. 等待完成，安装包在 `output/` 目录

### 方式 2：不装 Inno Setup（生成便携版）

直接双击 `build-installer.bat`，会自动生成 zip 便携版。

## 构建输出

- **安装版**：`output/AI-Girlfriend-Setup-v1.0.0.exe` — 双击安装，有安装向导
- **便携版**：`output/AI-Girlfriend-Portable.zip` — 解压即用

## 发给别人的使用方法

### 安装版
1. 把 `AI-Girlfriend-Setup-v1.0.0.exe` 发给对方
2. 对方双击运行
3. 按提示完成安装
4. 桌面快捷方式启动

### 便携版
1. 把 `AI-Girlfriend-Portable.zip` 发给对方
2. 对方解压到任意文件夹
3. 双击 `AI-Girlfriend.exe` 启动

## 注意事项

- 需要 Windows 10/11
- 首次运行需要网络（AI 对话需要 API）
- 如果提示缺少 WebView2，Windows 10 需要单独安装（Win11 自带）
