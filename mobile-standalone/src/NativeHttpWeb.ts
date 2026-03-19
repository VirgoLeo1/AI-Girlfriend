import { WebPlugin } from '@capacitor/core';

export class NativeHttpWeb extends WebPlugin {
  async post(options: { url: string; body: string; headers?: Record<string, string> }): Promise<{ status: number; data: string }> {
    const resp = await fetch(options.url, {
      method: 'POST',
      headers: options.headers || {},
      body: options.body,
    });

    const data = await resp.text();
    return { status: resp.status, data };
  }
}
