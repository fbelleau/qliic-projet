import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const PROJETS_DIR = path.resolve(__dirname, 'public', 'projets');
const SCRIPTS_DIR = path.resolve(__dirname, 'public', 'scripts');

const ALLOWED_PROJECT_IDS = new Set([
  'proj-1',
  'noel',
  'qliic-led',
  'dht-oled',
  'proj-5',
  'proj-6',
  'proj-7',
  'proj-8',
  'proj-9',
  'proj-10',
  'proj-11',
  'proj-12',
]);

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

function sanitizeImageSrc(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    if (
      /^[a-zA-Z0-9._/-]+$/.test(trimmed) &&
      !trimmed.includes('..') &&
      !trimmed.startsWith('//')
    ) {
      return trimmed;
    }
  }
  return undefined;
}

function sanitizeBundleBody(raw: unknown, projectId: string): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const body = raw as Record<string, unknown>;

  const result: Record<string, unknown> = {
    version: 1,
    projectId,
    exportedAt: new Date().toISOString(),
  };

  if (body.project && typeof body.project === 'object' && !Array.isArray(body.project)) {
    const proj = body.project as Record<string, unknown>;
    const cleanedProj: Record<string, string> = {};
    if (typeof proj.title === 'string' && proj.title.trim()) {
      cleanedProj.title = proj.title.trim();
    }
    if (typeof proj.description === 'string' && proj.description.trim()) {
      cleanedProj.description = proj.description.trim();
    }
    const projectImage = sanitizeImageSrc(proj.projectImage);
    if (projectImage) {
      cleanedProj.projectImage = projectImage;
    }
    const microblocksImage = sanitizeImageSrc(proj.microblocksImage);
    if (microblocksImage) {
      cleanedProj.microblocksImage = microblocksImage;
    }
    if (typeof proj.updatedAt === 'string' && proj.updatedAt.trim()) {
      cleanedProj.updatedAt = proj.updatedAt.trim();
    }
    if (
      cleanedProj.title ||
      cleanedProj.description ||
      cleanedProj.projectImage ||
      cleanedProj.microblocksImage
    ) {
      result.project = cleanedProj;
    }
  }

  if (
    body.wiringTable &&
    typeof body.wiringTable === 'object' &&
    !Array.isArray(body.wiringTable)
  ) {
    const table = body.wiringTable as Record<string, unknown>;
    if (
      Array.isArray(table.headers) &&
      table.headers.length === 3 &&
      Array.isArray(table.rows) &&
      table.rows.length > 0
    ) {
      const headers = [
        String(table.headers[0] ?? ''),
        String(table.headers[1] ?? ''),
        String(table.headers[2] ?? ''),
      ];
      const rows = table.rows
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
        .map((r, idx) => ({
          id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `row-${idx + 1}`,
          col1: String(r.col1 ?? ''),
          col2: String(r.col2 ?? ''),
          col3: String(r.col3 ?? ''),
        }));
      if (rows.length > 0) {
        result.wiringTable = { headers, rows };
      }
    }
  }

  if (Array.isArray(body.steps) && body.steps.length > 0) {
    const steps = body.steps
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .map((s, idx) => {
        const cleanedStep: Record<string, string> = {
          id: typeof s.id === 'string' && s.id.trim() ? s.id.trim() : `step-${idx + 1}`,
          title: typeof s.title === 'string' ? s.title : '',
          description: typeof s.description === 'string' ? s.description : '',
        };
        const blocksImage = sanitizeImageSrc(s.blocksImage);
        if (blocksImage) {
          cleanedStep.blocksImage = blocksImage;
        }
        return cleanedStep;
      });
    if (steps.length > 0) {
      result.steps = steps;
    }
  }

  return result;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/projets/:fileName', (req, res, next) => {
    const fileName = String(req.params.fileName ?? '');
    if (!fileName.endsWith('.json')) {
      next();
      return;
    }
    const projectId = fileName.slice(0, -5);
    if (!ALLOWED_PROJECT_IDS.has(projectId)) {
      next();
      return;
    }
    const targetPath = path.resolve(PROJETS_DIR, `${projectId}.json`);
    if (!targetPath.startsWith(PROJETS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.type('application/json');
    res.sendFile(targetPath);
  });

  app.post('/api/projets/:projectId', (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ error: 'Workspace export is only enabled in development mode' });
      return;
    }

    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'QliiC-Export') {
      res.status(403).json({ error: 'Missing required request header' });
      return;
    }

    const projectId = String(req.params.projectId ?? '').trim();
    if (!ALLOWED_PROJECT_IDS.has(projectId)) {
      res.status(400).json({ error: 'Unknown projectId' });
      return;
    }

    const sanitized = sanitizeBundleBody(req.body, projectId);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid JSON payload' });
      return;
    }

    fs.mkdirSync(PROJETS_DIR, { recursive: true });
    const targetPath = path.resolve(PROJETS_DIR, `${projectId}.json`);
    if (!targetPath.startsWith(PROJETS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid target path' });
      return;
    }

    try {
      const jsonText = `${JSON.stringify(sanitized, null, 2)}\n`;
      fs.writeFileSync(targetPath, jsonText, 'utf-8');
      res.json({
        ok: true,
        path: `public/projets/${projectId}.json`,
      });
    } catch {
      res.status(500).json({ error: 'Failed to write project JSON file' });
    }
  });

  app.get('/scripts/:fileName', (req, res, next) => {
    const fileName = String(req.params.fileName ?? '');
    if (!fileName.endsWith('.ubp')) {
      next();
      return;
    }
    const projectId = fileName.slice(0, -4);
    if (!ALLOWED_PROJECT_IDS.has(projectId)) {
      next();
      return;
    }
    const targetPath = path.resolve(SCRIPTS_DIR, `${projectId}.ubp`);
    if (!targetPath.startsWith(SCRIPTS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/plain; charset=utf-8');
    res.sendFile(targetPath);
  });

  app.post('/api/scripts/:projectId', (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ error: 'Workspace script export is only enabled in development mode' });
      return;
    }

    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'QliiC-Export') {
      res.status(403).json({ error: 'Missing required request header' });
      return;
    }

    const projectId = String(req.params.projectId ?? '').trim();
    if (!ALLOWED_PROJECT_IDS.has(projectId)) {
      res.status(400).json({ error: 'Unknown projectId' });
      return;
    }

    const body = req.body as { source?: unknown } | null;
    if (!body || typeof body.source !== 'string' || !body.source.trim()) {
      res.status(400).json({ error: 'Invalid Smalltalk script payload' });
      return;
    }

    fs.mkdirSync(SCRIPTS_DIR, { recursive: true });
    const targetPath = path.resolve(SCRIPTS_DIR, `${projectId}.ubp`);
    if (!targetPath.startsWith(SCRIPTS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid target path' });
      return;
    }

    try {
      const normalized = `${body.source.trimEnd()}\n`;
      fs.writeFileSync(targetPath, normalized, 'utf-8');
      res.json({
        ok: true,
        path: `public/scripts/${projectId}.ubp`,
      });
    } catch {
      res.status(500).json({ error: 'Failed to write Smalltalk .ubp script' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QliiC server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
