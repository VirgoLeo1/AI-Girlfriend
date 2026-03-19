/**
 * 移动端入口文件
 * 不依赖 Tauri API，使用 localStorage 存储数据
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MobileApp } from './components/mobile/MobileApp';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <MobileApp />
  </React.StrictMode>
);
