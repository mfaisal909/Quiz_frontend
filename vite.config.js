import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const frontendDir = fileURLToPath(new URL('.', import.meta.url));
const backendDir = fileURLToPath(new URL('../backend', import.meta.url));
const retryableCodes = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EPIPE']);

function recoverFromConnectionErrors(proxy) {
  const forward = proxy.web.bind(proxy);

  proxy.web = (req, res, options, callback) => {
    forward(req, res, options, (error) => {
      if (callback) callback(error);
      if (res.headersSent || res.writableEnded || res.destroyed) return;

      const retryable = retryableCodes.has(error?.code);
      res.writeHead(retryable ? 503 : 502, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          message: retryable ? 'Backend is restarting. Retrying request.' : error?.message || 'Proxy error',
          ...(retryable ? { retryable: true } : {})
        })
      );
    });
  };
}

export default defineConfig(({ mode }) => {
  const frontendEnv = loadEnv(mode, frontendDir, 'VITE_');
  const backendEnv = loadEnv(mode, backendDir, '');
  const port = backendEnv.PORT || '5000';
  const target = frontendEnv.VITE_API_TARGET || `http://127.0.0.1:${port}`;

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          configure: recoverFromConnectionErrors
        },
        '/uploads': {
          target,
          changeOrigin: true,
          configure: recoverFromConnectionErrors
        }
      }
    }
  };
});
