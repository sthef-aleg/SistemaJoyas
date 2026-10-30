import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  app.use((req: Request, res: Response, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }

    next();
  });

  app.get('/api/public/config', (_req: Request, res: Response) => {
    res.json({
      storeName: 'Sthefy Joyas en Acero',
      domain: 'joyascharms.online',
      status: 'active',
      firebase: {
        projectId: 'sthefyjoyasprod',
        appId: '1:445365780859:web:7473d28dffee8b80463dde',
        apiKey: 'AIzaSyDnhRNcnIb0DTg-U5Tj_TZ7SfJ8lFye8Y8',
        authDomain: 'sthefyjoyasprod.firebaseapp.com',
        storageBucket: 'sthefyjoyasprod.firebasestorage.app',
      },
    });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      mode: 'joyas-admin',
      firebaseProject: 'sthefyjoyasprod',
      message: 'Sistema de Joyas conectado al proyecto nuevo de Firebase.',
    });
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Sthefy Joyas Admin] Servidor activo en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Sthefy Joyas Admin] Error fatal al iniciar:', err);
  process.exit(1);
});
