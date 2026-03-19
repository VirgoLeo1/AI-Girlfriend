import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aigirlfriend.app',
  appName: 'AI Girlfriend',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: [
      '*.openai.com', 'https://api.openai.com',
      '*.deepseek.com', 'https://api.deepseek.com',
      '*.integrate.api.nvidia.com', 'https://integrate.api.nvidia.com',
      '*.moonshot.cn', 'https://api.moonshot.cn',
      '*.zhipuai.cn', 'https://open.bigmodel.cn',
      '*.dashscope.aliyuncs.com', 'https://dashscope.aliyuncs.com',
      '*.ollama.localhost'
    ]
  },
  android: {
    mixedContentMode: 'always'
  }
};

export default config;
