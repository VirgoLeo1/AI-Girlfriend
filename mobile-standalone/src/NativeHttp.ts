import { WebPlugin, registerPlugin } from '@capacitor/core';

export interface NativeHttpPluginInterface {
  post(options: { url: string; body: string; headers?: Record<string, string> }): Promise<{ status: number; data: string }>;
}

// Register the plugin - Capacitor will use the native implementation on Android/iOS
// and fall back to the web implementation on web/PWA
const NativeHttp = registerPlugin<NativeHttpPluginInterface>('NativeHttp', {
  web: () => import('./NativeHttpWeb').then((m) => new m.NativeHttpWeb()),
});

export default NativeHttp;
