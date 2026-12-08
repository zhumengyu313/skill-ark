/**
 * Online Skill Import & Management Backend API
 * - Protects write operations with scrypt timing-safe password verification + IP rate limiting
 * - Accepts uploaded Skill .zip / folder / SKILL.md, normalizes archive structure,
 *   saves static .zip & doc .json, and injects into cc-switch-core-31.zip so new PCs get it automatically!
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import JSZip from 'jszip';

const PORT = Number(process.env.SKILL_API_PORT || 8790);
const WEB_ROOT = process.env.SKILL_WEB_ROOT || path.resolve(process.cwd(), 'dist');
const ADMIN_PASS = process.env.IMPORT_ADMIN_PASSWORD || '';

if (!ADMIN_PASS) {
  console.warn('[WARN] IMPORT_ADMIN_PASSWORD is empty — import requests will be rejected until set.');
}

// Pre-derive scrypt hash in memory so plain password is not compared directly
const SALT = crypto.randomBytes(16);
const EXPECTED_HASH = ADMIN_PASS ? crypto.scryptSync(ADMIN_PASS, SALT, 64) : null;

// Brute-force rate limiter per IP
const failedMap = new Map();
function checkRateLimit(ip) {
  const rec = failedMap.get(ip);
  if (!rec) return true;
  if (Date.now() > rec.resetAt) {
    failedMap.delete(ip);
    return true;
  }
  return rec.count < 6;
}
function recordFailure(ip) {
  const now = Date.now();
  const rec = failedMap.get(ip);
  if (!rec || now > rec.resetAt) {
    failedMap.set(ip, { count: 1, resetAt: now + 60_000 });
  } else {
    rec.count += 1;
  }
}

function verifyPassword(candidate) {
  if (!EXPECTED_HASH || typeof candidate !== 'string' || !candidate) return false;
  const actual = crypto.scryptSync(candidate, SALT, 64);
  return crypto.timingSafeEqual(actual, EXPECTED_HASH);
}

const DATA_DIR = path.join(WEB_ROOT, 'api-data');
const EXTRA_JSON = path.join(DATA_DIR, 'custom-skills.json');
const SKILLS_ZIP_DIR = path.join(WEB_ROOT, 'packages', 'skills');
const SKILLS_DOC_DIR = path.join(WEB_ROOT, 'packages', 'docs');
const CORE_BUNDLE_PATH = path.join(WEB_ROOT, 'packages', 'bundles', 'cc-switch-core-31.zip');

for (const d of [DATA_DIR, SKILLS_ZIP_DIR, SKILLS_DOC_DIR, path.dirname(CORE_BUNDLE_PATH)]) {
  fs.mkdirSync(d, { recursive: true });
}

function readExtraStore() {
  if (!fs.existsSync(EXTRA_JSON)) {
    return { customSkills: [], deletedUids: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(EXTRA_JSON, 'utf8'));
  } catch {
    return { customSkills: [], deletedUids: [] };
  }
}

function writeExtraStore(store) {
  fs.writeFileSync(EXTRA_JSON, JSON.stringify(store, null, 2), 'utf8');
}

function parseFrontmatter(mdText) {
  const meta = {};
  if (mdText.startsWith('---')) {
    const parts = mdText.split('---');
    if (parts.length >= 3) {
      const fm = parts[1];
      for (const line of fm.split(/\r?\n/)) {
        const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/);
        if (m && !m[2].startsWith('|') && !m[2].startsWith('>')) {
          meta[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
        }
      }
    }
  }
  return meta;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 55 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('上传体积超过 55MB 限制'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('无效的 JSON 请求格式'));
      }
    });
    req.on('error', reject);
  });
}

async function syncIntoCoreBundle(slug, normalizedZip, removeOnly = false) {
  try {
    let bundleZip;
    if (fs.existsSync(CORE_BUNDLE_PATH)) {
      bundleZip = await JSZip.loadAsync(fs.readFileSync(CORE_BUNDLE_PATH));
    } else {
      bundleZip = new JSZip();
    }
    // Remove old files under <slug>/
    const prefix = `${slug}/`;
    for (const key of Object.keys(bundleZip.files)) {
      if (key.startsWith(prefix)) {
        bundleZip.remove(key);
      }
    }
    if (!removeOnly && normalizedZip) {
      for (const [relPath, entry] of Object.entries(normalizedZip.files)) {
        if (!entry.dir) {
          const content = await entry.async('nodebuffer');
          bundleZip.file(relPath, content);
        }
      }
    }
    const outBuf = await bundleZip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    fs.writeFileSync(CORE_BUNDLE_PATH, outBuf);
  } catch (err) {
    console.error('[syncIntoCoreBundle error]', err);
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const clientIp =
    (req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')
      .toString()
      .split(',')[0]
      .trim();

  if (req.method === 'GET' && url.pathname === '/api/skills-extra') {
    const store = readExtraStore();
    let bundleSize = 0;
    if (fs.existsSync(CORE_BUNDLE_PATH)) {
      bundleSize = fs.statSync(CORE_BUNDLE_PATH).size;
    }
    return sendJson(res, 200, { ...store, coreBundleSizeBytes: bundleSize });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth-verify') {
    if (!checkRateLimit(clientIp)) {
      return sendJson(res, 429, { ok: false, error: '密码尝试次数过多，请 1 分钟后再试' });
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      if (!verifyPassword(body.password)) {
        recordFailure(clientIp);
        return sendJson(res, 401, { ok: false, error: '密码不正确，拒绝访问' });
      }
      return sendJson(res, 200, { ok: true });
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/import-skill') {
    if (!checkRateLimit(clientIp)) {
      return sendJson(res, 429, { ok: false, error: '密码尝试次数过多，请 1 分钟后再试' });
    }
    try {
      const body = await readJsonBody(req);
      const pwd = req.headers['x-import-password'] || body.password;
      if (!verifyPassword(String(pwd || ''))) {
        recordFailure(clientIp);
        return sendJson(res, 401, { ok: false, error: '导入密码错误，已拦截未授权操作' });
      }

      const rawSlug = String(body.slug || '').trim();
      if (!/^[a-zA-Z0-9._-]{1,64}$/.test(rawSlug)) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Skill 标识名仅允许字母、数字、连字符(-)、下划线(_)与点(.)',
        });
      }

      if (!body.zipBase64 || typeof body.zipBase64 !== 'string') {
        return sendJson(res, 400, { ok: false, error: '缺少 Skill 文件内容' });
      }

      const inputBuf = Buffer.from(body.zipBase64, 'base64');
      const rawZip = await JSZip.loadAsync(inputBuf);

      // Locate SKILL.md inside uploaded zip to strip any redundant outer wrapper folder
      const allPaths = Object.keys(rawZip.files).filter((k) => !rawZip.files[k].dir);
      if (allPaths.length === 0) {
        return sendJson(res, 400, { ok: false, error: '上传的压缩包为空' });
      }

      let stripPrefix = '';
      const skillMdEntry = allPaths.find(
        (p) => path.posix.basename(p).toLowerCase() === 'skill.md'
      );
      if (skillMdEntry) {
        const dir = path.posix.dirname(skillMdEntry);
        stripPrefix = dir === '.' ? '' : `${dir}/`;
      } else {
        // Check if all files share a single top-level directory
        const firstSegs = new Set(allPaths.map((p) => p.split('/')[0]));
        if (firstSegs.size === 1 && allPaths.every((p) => p.includes('/'))) {
          stripPrefix = `${Array.from(firstSegs)[0]}/`;
        }
      }

      const normalizedZip = new JSZip();
      const fileManifest = [];
      let rawSizeBytes = 0;
      let skillMarkdown = '';

      for (const p of allPaths) {
        let rel = stripPrefix && p.startsWith(stripPrefix) ? p.slice(stripPrefix.length) : p;
        rel = rel.replace(/^\/+/, '');
        if (!rel || rel.includes('..')) continue;
        const content = await rawZip.files[p].async('nodebuffer');
        rawSizeBytes += content.length;
        fileManifest.push({ path: rel, size: content.length });
        normalizedZip.file(`${rawSlug}/${rel}`, content);
        if (rel.toLowerCase() === 'skill.md') {
          skillMarkdown = content.toString('utf8');
        }
      }

      // If no SKILL.md was inside zip, generate one from metadata
      if (!skillMarkdown) {
        skillMarkdown = `---\nname: ${rawSlug}\ndescription: ${body.whatItDoesZh || rawSlug}\n---\n\n# ${body.titleZh || rawSlug}\n\n${body.whatItDoesZh || ''}\n`;
        const buf = Buffer.from(skillMarkdown, 'utf8');
        rawSizeBytes += buf.length;
        fileManifest.unshift({ path: 'SKILL.md', size: buf.length });
        normalizedZip.file(`${rawSlug}/SKILL.md`, buf);
      }

      const fm = parseFrontmatter(skillMarkdown);
      const uid = `ccswitch:${rawSlug}`;
      const archiveId = `ccswitch__${rawSlug.replace(/[^A-Za-z0-9._-]+/g, '__')}`;

      const outZipBuf = await normalizedZip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 },
      });

      fs.writeFileSync(path.join(SKILLS_ZIP_DIR, `${archiveId}.zip`), outZipBuf);
      fs.writeFileSync(
        path.join(SKILLS_DOC_DIR, `${archiveId}.json`),
        JSON.stringify({
          uid,
          slug: rawSlug,
          name: fm.name || rawSlug,
          titleZh: body.titleZh || fm.display_name || rawSlug,
          markdown: skillMarkdown,
          files: fileManifest.slice(0, 200),
          totalFiles: fileManifest.length,
        }),
        'utf8'
      );

      const whatZh =
        String(body.whatItDoesZh || '').trim() ||
        fm.description_zh ||
        fm.description ||
        '自定义导入的 AI Skill';
      const briefZh = whatZh.split(/[。；：—]/)[0].slice(0, 40);
      const enabledApps =
        Array.isArray(body.enabledApps) && body.enabledApps.length > 0
          ? body.enabledApps
          : ['codex', 'agy', 'workbuddy'];

      const record = {
        uid,
        archiveId,
        slug: rawSlug,
        name: fm.name || rawSlug,
        titleZh: String(body.titleZh || '').trim() || rawSlug,
        category: String(body.category || '').trim() || '工程研发与调试',
        briefZh,
        whatItDoesZh: whatZh,
        whenToUseZh: String(body.whenToUseZh || '').trim() || '按需在对应场景调用此技能。',
        descriptionRaw: fm.description || whatZh,
        sourceGroup: 'cc-switch',
        sourceLabel: '网页导入 · 核心',
        originApp: 'Web 导入',
        isBuiltin: false,
        isPlugin: false,
        isCustomImported: true,
        enabledApps,
        fileCount: fileManifest.length,
        rawSizeBytes,
        zipSizeBytes: outZipBuf.length,
        version: fm.version || '1.0',
        homepage: fm.homepage || '',
        zipUrl: `./packages/skills/${archiveId}.zip`,
        docUrl: `./packages/docs/${archiveId}.json`,
        defaultSelected: true,
      };

      const store = readExtraStore();
      store.deletedUids = (store.deletedUids || []).filter((id) => id !== uid);
      const idx = store.customSkills.findIndex((s) => s.uid === uid);
      if (idx >= 0) store.customSkills[idx] = record;
      else store.customSkills.unshift(record);
      writeExtraStore(store);

      await syncIntoCoreBundle(rawSlug, normalizedZip, false);

      return sendJson(res, 200, {
        ok: true,
        skill: record,
        coreBundleSizeBytes: fs.existsSync(CORE_BUNDLE_PATH)
          ? fs.statSync(CORE_BUNDLE_PATH).size
          : 0,
      });
    } catch (e) {
      console.error('[import-skill error]', e);
      return sendJson(res, 500, { ok: false, error: e.message || '服务器处理导入失败' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/delete-skill') {
    if (!checkRateLimit(clientIp)) {
      return sendJson(res, 429, { ok: false, error: '密码尝试次数过多，请 1 分钟后再试' });
    }
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const pwd = req.headers['x-import-password'] || body.password;
      if (!verifyPassword(String(pwd || ''))) {
        recordFailure(clientIp);
        return sendJson(res, 401, { ok: false, error: '密码错误，无权删除' });
      }
      const uid = String(body.uid || '');
      const slug = String(body.slug || '');
      const store = readExtraStore();
      store.customSkills = store.customSkills.filter((s) => s.uid !== uid);
      if (!store.deletedUids.includes(uid)) {
        store.deletedUids.push(uid);
      }
      writeExtraStore(store);
      if (slug && uid.startsWith('ccswitch:')) {
        await syncIntoCoreBundle(slug, null, true);
      }
      return sendJson(res, 200, { ok: true });
    } catch (e) {
      return sendJson(res, 500, { ok: false, error: e.message });
    }
  }

  // Serve static files from WEB_ROOT when running standalone / inside Docker without Nginx
  if (req.method === 'GET' || req.method === 'HEAD') {
    const cleanPath = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (cleanPath.startsWith('api-data') || cleanPath.includes('..')) {
      return sendJson(res, 404, { error: 'Not found' });
    }
    let filePath = path.join(WEB_ROOT, cleanPath || 'index.html');
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath) && !path.extname(cleanPath)) {
      filePath = path.join(WEB_ROOT, 'index.html');
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const mimeMap = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.zip': 'application/zip',
        '.exe': 'application/octet-stream',
        '.ps1': 'text/plain; charset=utf-8',
        '.sh': 'text/plain; charset=utf-8',
        '.md': 'text/plain; charset=utf-8',
      };
      const stat = fs.statSync(filePath);
      res.writeHead(200, {
        'Content-Type': mimeMap[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
      });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(filePath).pipe(res);
    }
  }

  sendJson(res, 404, { error: 'Not found' });
});

const BIND_HOST = process.env.SKILL_API_HOST || '0.0.0.0';
server.listen(PORT, BIND_HOST, () => {
  console.log(`[skill-api] Listening on http://${BIND_HOST}:${PORT} (webroot=${WEB_ROOT})`);
});
