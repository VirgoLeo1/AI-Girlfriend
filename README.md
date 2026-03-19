<div align="center">

# 💕 AI Girlfriend

**AI 伴侣桌面 + 移动端应用**

基于 Tauri + React + Capacitor 构建的跨平台 AI 聊天伴侣，支持多种 AI 后端和丰富的个性化设置。

[📥 下载桌面版](https://github.com/VirgoLeo1/AI-Girlfriend/releases/latest) ·
[📱 下载安卓版](https://github.com/VirgoLeo1/AI-Girlfriend/releases/latest) ·
[📝 更新日志](https://github.com/VirgoLeo1/AI-Girlfriend/releases)

</div>

---

## ✨ 功能特色

### 🤖 多 AI 后端
- OpenAI / DeepSeek / 通义千问 / 智谱 GLM / Moonshot / NVIDIA / Ollama
- 支持自定义 API 地址
- Temperature、Max Tokens 可调

### 💬 智能对话
- 多对话管理，支持左滑删除/置顶
- 重新回复 / 删除单条消息
- AI 预设推荐
- 收藏表情包（emoji + 图片 + GIF）

### 🧠 记忆系统
- 持久化记忆，记住你们的每一次对话
- 记忆搜索与管理

### 💕 关系等级
- 陌生人 → 熟悉 → 心动 → 喜欢 → 爱慕 → 热恋
- 基于互动频率和记忆深度自动升级

### 🎨 个性化
- **8 个女友 + 4 个人格预设**
- 自定义性格、背景、对话风格
- **8 个一键换肤主题**（紫韵/暮色/樱花/深海/森林/暖阳/墨黑/糖果）
- 语音设置（每个角色独立）

### 📱 双端支持
- **桌面版** — Tauri (Rust + WebView)，轻量高效
- **手机版** — Capacitor 打包为原生 Android APP

---

## 📥 下载

| 平台 | 格式 | 说明 |
|------|------|------|
| Windows | `.exe` | Inno Setup 安装程序 |
| Windows | `.zip` | 免安装便携版，解压即用 |
| Windows | `.7z` | 更小体积的便携版 |
| Android | `.apk` | Android 安装包 |

👉 **[GitHub Releases 下载最新版](https://github.com/VirgoLeo1/AI-Girlfriend/releases/latest)**

---

## 🛠️ 技术栈

**桌面版**
- [Tauri](https://tauri.app/) — Rust 后端 + WebView 前端
- React + TypeScript + Vite
- Inno Setup 打包

**手机版**
- [Capacitor](https://capacitorjs.com/) — 原生 Android 容器
- React + TypeScript + Vite
- NativeHttp 插件（绕过 WebView 限制直接请求 API）

**通用**
- React 18、TypeScript、CSS 变量主题系统
- localStorage 持久化

---

## 📖 使用方法

### 桌面版

1. 下载 `.exe` 安装包，双击安装，或下载 `.zip` / `.7z` 便携版解压后运行 `AI-Girlfriend.exe`
2. 首次启动进入设置页面，配置 **AI 后端**
3. 选择预设 API（OpenAI / DeepSeek / 通义千问 / 智谱GLM / Moonshot / NVIDIA / Ollama）或填入自定义 API 地址
4. 输入 **API Key**，保存设置
5. 返回聊天页面，选择或创建一个对话，开始聊天

### 手机版

1. 下载 `.apk` 文件，传到手机安装（需允许「安装未知来源应用」）
2. 打开 APP，进入设置配置 AI 后端和 API Key
3. 开始聊天

### 常用操作

| 操作 | 桌面版 | 手机版 |
|------|--------|--------|
| 新建对话 | 点击左上角 ➕ | 点击左上角 ➕ |
| 删除对话 | 右键菜单 | 左滑删除 |
| 置顶对话 | 右键菜单 | 左滑置顶 |
| 切换角色 | 点击角色名 → 预设 | 设置 → 预设 |
| 换主题 | 设置 → 主题 | 设置 → 主题 |
| 查看记忆 | 左侧栏「记忆」 | Tab「记忆」 |
| 查看关系 | 顶部栏关系图标 | 关系页面 |

### 配置说明

- **API Key**：在对应 AI 平台申请，如 [platform.openai.com](https://platform.openai.com)、[platform.deepseek.com](https://platform.deepseek.com) 等
- **Temperature**：控制回复随机性，0.2=严谨，0.8=有创意，默认 0.7
- **Max Tokens**：最大回复长度，默认 2048
- **System Prompt**：设定 AI 的人格、背景、说话风格

---

## 📂 项目结构

```
AIgirlfriend/
├── src/                    # 桌面版前端源码
│   ├── components/         # UI 组件（Chat、Settings、Persona 等）
│   ├── pages/              # 移动端页面组件
│   ├── App.tsx             # 主应用入口
│   ├── themePresets.ts     # 8 个主题预设
│   ├── affinity.ts         # 关系等级系统
│   └── ...
├── src-tauri/              # Tauri Rust 后端
│   └── src/
│       ├── ai.rs           # AI API 调用
│       ├── memory.rs       # 记忆系统
│       ├── storage.rs      # 本地存储
│       └── ...
├── mobile-standalone/      # 手机版独立项目
│   ├── src/                # 手机版前端源码
│   └── android/            # Android 原生工程
├── installer/              # Inno Setup 安装包脚本
│   ├── AIGirlfriend.iss
│   └── output/             # 构建产物
└── dist/                   # 前端构建输出
```

---

## 📄 License

详见 [LICENSE.txt](installer/LICENSE.txt)
