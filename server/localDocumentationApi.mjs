/**
 * API dokumentasi lokal untuk mode development.
 *
 * Foto disimpan sebagai berkas di `data/documentation/` dan metadatanya di
 * `data/documentation/index.json`, sehingga tetap ada setelah refresh maupun
 * server dijalankan ulang. Ini bukan pengganti Supabase untuk deploy statis.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_CAPTION_LENGTH = 200;
const API_PATH = '/api/documentation';
const MEDIA_PATH = '/media/documentation';

const MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

const MEDIA_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
};

const root = process.cwd();
const dataDir = path.join(root, 'data', 'documentation');
const indexFile = path.join(dataDir, 'index.json');

function ensureStorage() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(indexFile)) fs.writeFileSync(indexFile, '[]\n', 'utf8');
}

function readRows() {
  try {
    const parsed = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRows(rows) {
  const temporary = `${indexFile}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(rows, null, 2)}\n`, 'utf8');
  fs.renameSync(temporary, indexFile);
}

function publicRow(row) {
  return { ...row, url: `${MEDIA_PATH}/${encodeURIComponent(row.storage_path)}` };
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;

    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) {
        const error = new Error('Berkas melebihi batas 15 MB.');
        error.code = 'TOO_LARGE';
        reject(error);
        return;
      }
      resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

function decodeHeader(value) {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return String(value);
  }
}

function safeFileName(value, fallback) {
  const name = path.basename(String(value || '').replace(/\\/g, '/')).trim();
  return (name || fallback).slice(0, 180);
}

export function localDocumentationApi() {
  return {
    name: 'local-documentation-api',
    apply: 'serve',
    configureServer(server) {
      ensureStorage();

      server.middlewares.use(API_PATH, async (req, res, next) => {
        const method = req.method ?? 'GET';
        const relative = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/^\/+/, '');

        if (method === 'GET' && !relative) {
          const rows = readRows().sort((a, b) => String(b.uploaded_at).localeCompare(String(a.uploaded_at)));
          return sendJson(res, 200, rows.map(publicRow));
        }

        if (method === 'POST' && !relative) {
          let mime = String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
          if (!MIME_EXTENSIONS[mime]) {
            const nameFromHeader = decodeHeader(req.headers['x-file-name']);
            const extension = path.extname(nameFromHeader).toLowerCase();
            const derived = MEDIA_TYPES[extension];
            if (derived && MIME_EXTENSIONS[derived]) mime = derived;
          }
          if (!MIME_EXTENSIONS[mime]) {
            return sendJson(res, 415, { error: 'Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, GIF, AVIF, BMP, HEIC, atau HEIF.' });
          }
          if (Number(req.headers['content-length'] ?? 0) > MAX_FILE_BYTES) {
            return sendJson(res, 413, { error: 'Berkas melebihi batas 15 MB.' });
          }

          let body;
          try {
            body = await readBody(req, MAX_FILE_BYTES);
          } catch (error) {
            const status = error.code === 'TOO_LARGE' ? 413 : 400;
            return sendJson(res, status, { error: error.message });
          }
          if (!body.length) {
            return sendJson(res, 400, { error: 'Berkas foto kosong.' });
          }

          const id = crypto.randomUUID();
          const extension = MIME_EXTENSIONS[mime];
          const storagePath = `${id}.${extension}`;
          const originalName = safeFileName(decodeHeader(req.headers['x-file-name']), `foto.${extension}`);
          const category = decodeHeader(req.headers['x-category']) === 'sampah' ? 'sampah' : 'acak';
          const caption =
            category === 'sampah'
              ? ''
              : decodeHeader(req.headers['x-caption']).trim().slice(0, MAX_CAPTION_LENGTH);

          try {
            fs.writeFileSync(path.join(dataDir, storagePath), body);
          } catch (error) {
            return sendJson(res, 500, { error: `Berkas gagal disimpan: ${error.message}` });
          }

          const row = {
            id,
            storage_path: storagePath,
            file_name: originalName,
            mime_type: mime,
            file_size: body.length,
            category,
            caption,
            uploaded_at: new Date().toISOString(),
          };

          try {
            writeRows([...readRows(), row]);
          } catch (error) {
            try {
              fs.rmSync(path.join(dataDir, storagePath), { force: true });
            } catch {
              /* pembersihan best effort */
            }
            return sendJson(res, 500, { error: `Metadata gagal dicatat: ${error.message}` });
          }

          return sendJson(res, 201, publicRow(row));
        }

        if (method === 'DELETE' && relative) {
          const rows = readRows();
          const row = rows.find((entry) => entry.id === relative);
          if (!row) return sendJson(res, 404, { error: 'Foto tidak ditemukan.' });

          writeRows(rows.filter((entry) => entry.id !== relative));
          try {
            fs.rmSync(path.join(dataDir, row.storage_path), { force: true });
          } catch {
            /* berkas mungkin sudah tidak ada */
          }
          res.writeHead(204, { 'Cache-Control': 'no-store' });
          return res.end();
        }

        return next();
      });

      server.middlewares.use(MEDIA_PATH, (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();

        const name = path.basename(decodeURIComponent((req.url ?? '/').split('?')[0]));
        const file = path.join(dataDir, name);
        const type = MEDIA_TYPES[path.extname(name).toLowerCase()];

        if (!name || name.startsWith('.') || !type || !fs.existsSync(file)) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Foto tidak ditemukan.');
          return;
        }

        res.writeHead(200, {
          'Content-Type': type,
          'Content-Length': fs.statSync(file).size,
          'Cache-Control': 'public, max-age=31536000, immutable',
        });
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}
