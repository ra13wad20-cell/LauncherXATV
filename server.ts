import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_COMMANDS = new Set([
  'up',
  'down',
  'left',
  'right',
  'ok',
  'back',
  'home',
  'settings',
  'files',
  'vol_up',
  'vol_down',
  'brightness',
  'mouse_move',
  'mouse_click',
  'mouse_scroll',
  'key_text',
  'key_backspace',
  'key_enter',
]);

interface RemoteSession {
  clients: Set<Response>;
  lastActivity: number;
  lastPhonePing: number;
}

const sessions = new Map<string, RemoteSession>();
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const CODE_RE = /^[A-Z0-9_-]{3,16}$/;

function normalizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().trim().replace(/\s+/g, '');
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function getOrCreateSession(code: string): RemoteSession {
  let session = sessions.get(code);
  if (!session) {
    session = {
      clients: new Set<Response>(),
      lastActivity: Date.now(),
      lastPhonePing: 0,
    };
    sessions.set(code, session);
  }
  session.lastActivity = Date.now();
  return session;
}

function sendSse(res: Response, payload: Record<string, unknown>) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

// Cleanup stale pairing sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [code, session] of sessions.entries()) {
    if (session.clients.size === 0 && now - session.lastActivity > SESSION_TTL_MS) {
      sessions.delete(code);
    }
  }
}, 5 * 60 * 1000).unref();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  // Create or register a custom pairing code/name (e.g. "RY666")
  app.post('/api/remote/session', (req: Request, res: Response) => {
    const requested = normalizeCode(req.body?.code);
    if (requested) {
      if (!CODE_RE.test(requested)) {
        res.status(400).json({ error: 'استخدم 3 إلى 16 حرفاً أو رقماً بالإنجليزية فقط' });
        return;
      }
      getOrCreateSession(requested);
      res.json({ code: requested });
      return;
    }

    let code = generateCode();
    while (sessions.has(code)) {
      code = generateCode();
    }
    getOrCreateSession(code);
    res.json({ code });
  });

  // SSE stream subscribed by the TV launcher screen
  app.get('/api/remote/stream', (req: Request, res: Response) => {
    const rawCode = normalizeCode(req.query.code);
    if (!CODE_RE.test(rawCode)) {
      res.status(400).json({ error: 'Invalid pairing code' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const session = getOrCreateSession(rawCode);
    session.clients.add(res);

    sendSse(res, {
      type: 'status',
      phoneActive: Date.now() - session.lastPhonePing < 45_000,
    });

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 20_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      session.clients.delete(res);
      session.lastActivity = Date.now();
    });
  });

  // Phone pings when it opens the remote link or enters the code so the TV updates its live badge
  app.post('/api/remote/pair', (req: Request, res: Response) => {
    const rawCode = normalizeCode(req.body?.code);
    if (!CODE_RE.test(rawCode)) {
      res.status(400).json({ error: 'Invalid pairing code' });
      return;
    }

    const session = getOrCreateSession(rawCode);
    session.lastPhonePing = Date.now();

    for (const client of session.clients) {
      sendSse(client, { type: 'paired', ts: session.lastPhonePing });
    }

    res.json({ ok: true, tvConnected: session.clients.size > 0 });
  });

  // Phone sends a remote control command (buttons, mouse, or keyboard)
  app.post('/api/remote/send', (req: Request, res: Response) => {
    const rawCode = normalizeCode(req.body?.code);
    const cmd = typeof req.body?.cmd === 'string' ? req.body.cmd.trim() : '';

    if (!CODE_RE.test(rawCode) || !ALLOWED_COMMANDS.has(cmd)) {
      res.status(400).json({ error: 'Invalid command or code' });
      return;
    }

    const payload: Record<string, unknown> = { type: 'cmd', cmd, ts: Date.now() };
    if (cmd === 'mouse_move') {
      const dx = Number(req.body?.dx);
      const dy = Number(req.body?.dy);
      payload.dx = Number.isFinite(dx) ? Math.max(-200, Math.min(200, Math.round(dx))) : 0;
      payload.dy = Number.isFinite(dy) ? Math.max(-200, Math.min(200, Math.round(dy))) : 0;
    } else if (cmd === 'mouse_scroll') {
      const delta = Number(req.body?.delta);
      payload.delta = Number.isFinite(delta) ? Math.max(-400, Math.min(400, Math.round(delta))) : 0;
    } else if (cmd === 'key_text') {
      const text = typeof req.body?.text === 'string' ? req.body.text.slice(0, 200) : '';
      payload.text = text;
    }

    const session = getOrCreateSession(rawCode);
    session.lastPhonePing = payload.ts as number;

    let delivered = 0;
    for (const client of session.clients) {
      try {
        sendSse(client, payload);
        delivered += 1;
      } catch {
        session.clients.delete(client);
      }
    }

    res.json({ ok: true, delivered });
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`XA TV server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start XA TV server:', err);
  process.exit(1);
});
