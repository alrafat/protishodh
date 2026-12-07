import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// Dev-only helper: POST a PNG data URL to /__shot?name=x and it lands in .shots/x.png (for play-testing).
const shots = {
  name: 'shots',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__shot', (req, res) => {
      const name = (new URL(req.url, 'http://x').searchParams.get('name') || 'shot').replace(/[^\w-]/g, '');
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        fs.mkdirSync('.shots', { recursive: true });
        fs.writeFileSync(path.join('.shots', `${name}.png`), Buffer.from(body.split(',')[1], 'base64'));
        res.end('ok');
      });
    });
  },
};

// base './' so the built game also works from a file path / inside a Capacitor Android app later.
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1' },
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [shots],
});
