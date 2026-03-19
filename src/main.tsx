import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { MobileApp } from './components/mobile/MobileApp';
import './styles.css';

// 根据 URL 决定渲染桌面版还是移动端
// ?mobile=true 或 /mobile 路径 → 移动端
const isMobileRoute =
  window.location.search.includes('mobile=true') ||
  window.location.pathname.includes('/mobile');

const root = document.getElementById('root') as HTMLElement;

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    {isMobileRoute ? <MobileApp /> : <App />}
  </React.StrictMode>
);
