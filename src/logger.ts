/**
 * 轻量级日志模块
 * 级别：debug < info < warn < error
 * 开发环境输出全部，生产环境只记录 warn+
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const isDev = import.meta.env.DEV;
const minLevel: LogLevel = isDev ? 'debug' : 'warn';

// 内存缓冲区，最近 200 条日志
const buffer: Array<{ level: LogLevel; time: string; tag: string; msg: string }> = [];
const MAX_BUFFER = 200;

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[minLevel];
}

function formatTime(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}.${d.getMilliseconds().toString().padStart(3, '0')}`;
}

function push(level: LogLevel, tag: string, msg: string) {
  const entry = { level, time: formatTime(), tag, msg };
  buffer.push(entry);
  if (buffer.length > MAX_BUFFER) buffer.shift();
}

function log(level: LogLevel, tag: string, ...args: unknown[]) {
  if (!shouldLog(level)) return;
  const msg = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  push(level, tag, msg);

  const prefix = `[${tag}]`;
  const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  fn(prefix, ...args);
}

export const logger = {
  debug: (tag: string, ...args: unknown[]) => log('debug', tag, ...args),
  info: (tag: string, ...args: unknown[]) => log('info', tag, ...args),
  warn: (tag: string, ...args: unknown[]) => log('warn', tag, ...args),
  error: (tag: string, ...args: unknown[]) => log('error', tag, ...args),
  /** 获取最近的日志缓冲 */
  getBuffer: () => [...buffer],
};

/** 初始化全局错误捕获 */
export function initErrorCapture() {
  // 未处理的 Promise rejection
  window.addEventListener('unhandledrejection', (event) => {
    logger.error('Promise', 'Unhandled rejection:', event.reason?.message || String(event.reason));
  });

  // 全局 JS 错误
  window.addEventListener('error', (event) => {
    logger.error('Window', event.message, `at ${event.filename}:${event.lineno}:${event.colno}`);
  });
}
