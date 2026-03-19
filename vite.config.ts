import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Dev proxy: bypass CORS by proxying /api/proxy to the actual provider
function apiProxy() {
  return {
    name: 'api-proxy',
    configureServer(server: any) {
      // CORS 头：允许浏览器跨域请求
      const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept, Origin',
      };

      server.middlewares.use('/api/proxy', async (req: any, res: any) => {
        // 处理 OPTIONS 预检请求：直接返回 204 + CORS 头，不转发
        if (req.method === 'OPTIONS') {
          res.writeHead(204, corsHeaders);
          res.end();
          return;
        }

        const url = new URL(req.url || '', 'http://localhost');
        const targetUrl = url.searchParams.get('url');
        if (!targetUrl) {
          res.writeHead(400, { ...corsHeaders, 'Content-Type': 'text/plain' });
          res.end('Missing url param');
          return;
        }

        let body = '';
        req.on('data', (chunk: string) => body += chunk);
        req.on('end', async () => {
          try {
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
            };
            if (req.headers['authorization']) {
              headers['Authorization'] = req.headers['authorization'];
            }

            const response = await fetch(targetUrl, {
              method: req.method,
              headers,
              body: req.method !== 'GET' && body ? body : undefined,
            });

            res.writeHead(response.status, {
              'Content-Type': response.headers.get('content-type') || 'application/json',
              ...corsHeaders,
            });

            const responseText = await response.text();
            res.end(responseText);
          } catch (e: any) {
            res.writeHead(500, { ...corsHeaders, 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: e.message }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), viteSingleFile(), apiProxy()],
  server: {
    port: 5173,
  },
  build: {
    target: 'esnext',
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000000,
    cssCodeSplit: false,
  },
});