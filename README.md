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

## 🚀 本地开发

### 桌面版

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建 Tauri 应用
npm run tauri build
```

### 手机版

```bash
cd mobile-standalone

# 安装依赖
npm install

# 开发模式
npm run dev

# 构建 Android APK
npx capacitor sync android
# 用 Android Studio 打开 android/ 目录 → Build
```

### 构建安装包

```bash
# Inno Setup 打包 (需要安装 Inno Setup 6)
installer/build-installer.bat
```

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
