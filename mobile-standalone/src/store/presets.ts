export interface AIPreset {
  name: string;
  apiBase: string;
  models: string[];
}

export const aiPresets: AIPreset[] = [
  { name: 'OpenAI', apiBase: 'https://api.openai.com/v1', models: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'] },
  { name: 'DeepSeek', apiBase: 'https://api.deepseek.com/v1', models: ['deepseek-chat', 'deepseek-coder'] },
  { name: '通义千问', apiBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1', models: ['qwen-turbo', 'qwen-plus', 'qwen-max'] },
  { name: '智谱GLM', apiBase: 'https://open.bigmodel.cn/api/paas/v4', models: ['glm-4', 'glm-4-flash'] },
  { name: 'Moonshot', apiBase: 'https://api.moonshot.cn/v1', models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'] },
  { name: 'NVIDIA', apiBase: 'https://integrate.api.nvidia.com/v1', models: ['qwen/qwen3.5-397b-a17b', 'deepseek-ai/deepseek-v3.2', 'z-ai/glm5', 'z-ai/glm4.7', 'openai/gpt-oss-120b', 'minimaxai/minimax-m2.1', 'llava-13b', 'llama-3.1-8b-instruct', 'llama-3.1-70b-instruct'] },
  { name: '自定义', apiBase: '', models: [] },
];

export const COLORS = ['#007AFF', '#5856D6', '#34C759', '#FF9500', '#FF2D55', '#8E8E93'];

export const VOICE_NAMES = ['晓晓（温柔）', '晓宇（沉稳）', '云希（活泼）', '云扬（磁性）', '晓辰（成熟）', '晓梦（甜美）'];
