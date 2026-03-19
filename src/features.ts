/**
 * Feature flags - 通过 Vite 环境变量控制
 * 构建时通过 --mode 参数加载不同的 .env 文件
 */
export const FEATURES = {
  TTS: import.meta.env.VITE_FEATURE_TTS === 'true',
  APP_VERSION: import.meta.env.VITE_APP_VERSION || 'full',
} as const;

export function isFeatureEnabled(feature: keyof typeof FEATURES): boolean {
  return FEATURES[feature] === true || FEATURES[feature] !== 'false';
}
