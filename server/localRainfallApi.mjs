/**
 * API curah hujan lokal untuk mode development.
 *
 * Setiap unggahan CSV dicatat sebagai versi baru di
 * `data/rainfall/index.json` (teks CSV disimpan utuh di kolom `content`).
 * Data tetap ada setelah refresh maupun server dijalankan ulang.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const API_PATH = '/api/rainfall';
const MAX_CONTENT_BYTES = 5 * 1024 * 1024;

const root = process.cwd();
const dataDir = path.join(root, 'data', 'rainfall');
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
        const error = new Error('Berkas melebihi batas 5 MB.');
        error.code = 'TOO_LARGE';
        reject(error);
        return;
      }
      resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

export function localRainfallApi() {
  return {
    name: 'local-rainfall-api',
    apply: 'serve',
    configureServer(server) {
      ensureStorage();

      server.middlewares.use(API_PATH, async (req, res, next) => {
        const method = req.method ?? 'GET';
        const relative = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/^\/+/, '');

        if (method === 'GET' && !relative) {
          const rows = readRows().sort((a, b) =>
            String(b.uploaded_at).localeCompare(String(a.uploaded_at)),
          );
          return sendJson(res, 200, rows);
        }

        if (method === 'POST' && !relative) {
          let body;
          try {
            body = await readBody(req, MAX_CONTENT_BYTES);
          } catch (error) {
            const status = error.code === 'TOO_LARGE' ? 413 : 400;
            return sendJson(res, status, { error: error.message });
          }

          let payload;
          try {
            payload = JSON.parse(body.toString('utf8'));
          } catch {
            return sendJson(res, 400, { error: 'Body harus JSON valid.' });
          }

          const kind = payload?.kind === 'accumulation' ? 'accumulation' : payload?.kind === 'daily' ? 'daily' : null;
          const fileName = String(payload?.file_name ?? '').trim();
          const content = String(payload?.content ?? '');

          if (!kind) return sendJson(res, 400, { error: 'Jenis data (kind) tidak valid.' });
          if (!fileName) return sendJson(res, 400, { error: 'Nama file wajib diisi.' });
          if (!content.trim()) return sendJson(res, 400, { error: 'Konten CSV kosong.' });

          const row = {
            id: crypto.randomUUID(),
            kind,
            file_name: fileName.slice(0, 180),
            content,
            file_size: Buffer.byteLength(content, 'utf8'),
            uploaded_at: new Date().toISOString(),
          };

          try {
            writeRows([...readRows(), row]);
          } catch (error) {
            return sendJson(res, 500, { error: `Metadata gagal dicatat: ${error.message}` });
          }

          return sendJson(res, 201, row);
        }

        return next();
      });
    },
  };
}