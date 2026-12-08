/**
 * Universal Cross-Platform AI Skill Extractor (Windows / macOS / Linux)
 * Zero Python dependency — runs purely on Node.js + JSZip!
 *
 * Usage:
 *   npm run extract
 *   PUBLIC_BASE_URL="https://skills.yourdomain.com" npm run extract
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';

const ROOT = process.cwd();
const HOME = os.homedir();
const PUBLIC_BASE = (process.env.PUBLIC_BASE_URL || 'https://skills.example.com').replace(/\/+$/, '');

const PUB_PKG = path.join(ROOT, 'public', 'packages');
const SKILLS_ZIP_DIR = path.join(PUB_PKG, 'skills');
const SKILLS_DOC_DIR = path.join(PUB_PKG, 'docs');
const BUNDLES_DIR = path.join(PUB_PKG, 'bundles');
const DEVSETUP_DIR = path.join(PUB_PKG, 'devsetup');
const DATA_DIR = path.join(ROOT, 'src', 'data');

for (const d of [SKILLS_ZIP_DIR, SKILLS_DOC_DIR, BUNDLES_DIR, DEVSETUP_DIR, DATA_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

// Standard AI coding agent skill locations across OSes
const AI_APPS = [
  {
    id: 'cc-switch',
    name: 'CC Switch 中央库',
    shortName: 'CC Switch',
    relDir: '.cc-switch/skills',
    winPath: '$HOME\\.cc-switch\\skills',
    unixPath: '~/.cc-switch/skills',
    defaultTarget: true,
    badgeColor: 'cyan',
    description: 'CC Switch 统一技能存储目录',
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    shortName: 'Codex',
    relDir: '.codex/skills',
    winPath: '$HOME\\.codex\\skills',
    unixPath: '~/.codex/skills',
    defaultTarget: true,
    badgeColor: 'emerald',
    description: 'OpenAI Codex 全局技能目录',
  },
  {
    id: 'agy',
    name: 'Antigravity IDE',
    shortName: 'Antigravity',
    relDir: '.gemini/config/skills',
    winPath: '$HOME\\.gemini\\config\\skills',
    unixPath: '~/.gemini/config/skills',
    defaultTarget: true,
    badgeColor: 'cyan',
    description: 'Google Antigravity IDE 用户技能目录',
  },
  {
    id: 'claude',
    name: 'Claude Code',
    shortName: 'Claude',
    relDir: '.claude/skills',
    winPath: '$HOME\\.claude\\skills',
    unixPath: '~/.claude/skills',
    defaultTarget: true,
    badgeColor: 'amber',
    description: 'Anthropic Claude Code 全局技能目录',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    shortName: 'Cursor',
    relDir: '.cursor/skills',
    winPath: '$HOME\\.cursor\\skills',
    unixPath: '~/.cursor/skills',
    defaultTarget: false,
    badgeColor: 'violet',
    description: 'Cursor 用户全局技能目录',
  },
  {
    id: 'workbuddy',
    name: 'WorkBuddy',
    shortName: 'WorkBuddy',
    relDir: '.workbuddy/skills',
    winPath: '$HOME\\.workbuddy\\skills',
    unixPath: '~/.workbuddy/skills',
    defaultTarget: false,
    badgeColor: 'emerald',
    description: 'WorkBuddy 全局技能目录',
  },
  {
    id: 'qoder',
    name: 'Qoder IDE',
    shortName: 'Qoder',
    relDir: '.qoder/skills',
    winPath: '$HOME\\.qoder\\skills',
    unixPath: '~/.qoder/skills',
    defaultTarget: false,
    badgeColor: 'violet',
    description: 'Qoder IDE 用户技能目录',
  },
  {
    id: 'agents',
    name: 'Agents 通用目录',
    shortName: '.agents',
    relDir: '.agents/skills',
    winPath: '$HOME\\.agents\\skills',
    unixPath: '~/.agents/skills',
    defaultTarget: false,
    badgeColor: 'slate',
    description: '跨 Agent 通用 .agents/skills 目录',
  },
];

function parseFrontmatter(md) {
  const meta = {};
  if (!md.startsWith('---')) return meta;
  const parts = md.split('---');
  if (parts.length < 3) return meta;
  const lines = parts[1].split(/\r?\n/);
  let curKey = null;
  let curVal = [];
  for (const line of lines) {
    const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (m && !line.startsWith(' ') && !line.startsWith('\t')) {
      if (curKey) meta[curKey] = curVal.join(' ').trim().replace(/^["']|["']$/g, '');
      curKey = m[1];
      const v = m[2].trim();
      curVal = ['|', '>', '|-', '>-'].includes(v) ? [] : [v];
    } else if (curKey && line.trim()) {
      curVal.push(line.trim());
    }
  }
  if (curKey) meta[curKey] = curVal.join(' ').trim().replace(/^["']|["']$/g, '');
  return meta;
}

function guessCategory(text) {
  const s = text.toLowerCase();
  if (/animat|motion|spring|gesture|transition|动效|动画|手势/.test(s)) return '动效与交互';
  if (/ui|ux|design|css|tailwind|layout|color|font|界面|视觉|设计|排版/.test(s)) return 'UI 与视觉设计';
  if (/diagram|arch|mermaid|erd|flow|visual|架构|图表|可视化/.test(s)) return '架构图与可视化';
  if (/review|audit|lint|security|refactor|审查|审计|安全|重构/.test(s)) return '代码审查与精简';
  if (/doc|pdf|ppt|slide|excel|sheet|word|文档|表格|演示/.test(s)) return '文档表格与演示';
  if (/plan|spec|ticket|grill|pr|workflow|规划|规格|协作/.test(s)) return '方案规划与协作';
  if (/mcp|plugin|skill|agent|hook|swarm|插件|代理/.test(s)) return 'Agent 系统与扩展';
  return '工程研发与调试';
}

function walkFiles(dir, baseDir = dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '__pycache__'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, baseDir, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join('/');
      acc.push({ full, rel, size: fs.statSync(full).size });
    }
  }
  return acc;
}

async function main() {
  console.log(`>>> Scanning local AI skill directories under ${HOME} ...`);

  // Map slug -> { primaryDir, enabledApps: Set }
  const discovered = new Map();
  const appCounts = {};

  for (const app of AI_APPS) {
    const dir = path.join(HOME, app.relDir);
    appCounts[app.id] = 0;
    if (!fs.existsSync(dir)) continue;

    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const skillDir = path.join(dir, entry.name);
      let isDir = entry.isDirectory();
      if (entry.isSymbolicLink()) {
        try {
          isDir = fs.statSync(skillDir).isDirectory();
        } catch {
          isDir = false;
        }
      }
      if (!isDir) continue;
      const mdPath = path.join(skillDir, 'SKILL.md');
      if (!fs.existsSync(mdPath)) continue;

      appCounts[app.id]++;
      const existing = discovered.get(entry.name);
      if (existing) {
        if (app.id !== 'cc-switch') existing.enabledApps.add(app.id);
      } else {
        const set = new Set();
        if (app.id !== 'cc-switch') set.add(app.id);
        discovered.set(entry.name, { slug: entry.name, dirPath: skillDir, enabledApps: set });
      }
    }
  }

  if (discovered.size === 0) {
    console.log('未在本机检测到已安装的 AI Skills，自动调用 seed-demo 生成演示数据...');
    await import('./seed-demo.mjs');
    return;
  }

  const catalogSkills = [];
  const coreBundle = new JSZip();
  let totalZipBytes = 0;

  for (const [slug, info] of Array.from(discovered.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const mdText = fs.readFileSync(path.join(info.dirPath, 'SKILL.md'), 'utf8');
    const fm = parseFrontmatter(mdText);
    const files = walkFiles(info.dirPath);
    const rawSize = files.reduce((s, f) => s + f.size, 0);

    const zip = new JSZip();
    for (const f of files) {
      const buf = fs.readFileSync(f.full);
      zip.file(`${slug}/${f.rel}`, buf);
      coreBundle.file(`${slug}/${f.rel}`, buf);
    }

    const archiveId = `ccswitch__${slug.replace(/[^A-Za-z0-9._-]+/g, '__')}`;
    const zipBuf = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 },
    });
    fs.writeFileSync(path.join(SKILLS_ZIP_DIR, `${archiveId}.zip`), zipBuf);
    totalZipBytes += zipBuf.length;

    const desc = fm.description_zh || fm.description || `${slug} 技能包`;
    const titleZh = fm.display_name || fm.name || slug;
    const category = guessCategory(`${slug} ${desc}`);
    const enabledApps = info.enabledApps.size > 0 ? Array.from(info.enabledApps) : ['codex'];

    fs.writeFileSync(
      path.join(SKILLS_DOC_DIR, `${archiveId}.json`),
      JSON.stringify({
        uid: `ccswitch:${slug}`,
        slug,
        name: fm.name || slug,
        titleZh,
        markdown: mdText,
        files: files.slice(0, 200).map((f) => ({ path: f.rel, size: f.size })),
        totalFiles: files.length,
      }),
      'utf8'
    );

    catalogSkills.push({
      uid: `ccswitch:${slug}`,
      archiveId,
      slug,
      name: fm.name || slug,
      titleZh,
      category,
      briefZh: desc.split(/[。；\n]/)[0].slice(0, 42),
      whatItDoesZh: desc.slice(0, 220),
      whenToUseZh: '在匹配该技能领域场景时自动或通过斜杠指令调用。',
      descriptionRaw: fm.description || desc,
      sourceGroup: 'cc-switch',
      sourceLabel: '本机提取 · 核心',
      originApp: 'Local Sync',
      isBuiltin: false,
      isPlugin: false,
      enabledApps,
      fileCount: files.length,
      rawSizeBytes: rawSize,
      zipSizeBytes: zipBuf.length,
      version: fm.version || '1.0',
      homepage: fm.homepage || '',
      zipUrl: `./packages/skills/${archiveId}.zip`,
      docUrl: `./packages/docs/${archiveId}.json`,
      defaultSelected: true,
    });
  }

  const bundleBuf = await coreBundle.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  const bundlePath = path.join(BUNDLES_DIR, 'cc-switch-core-31.zip');
  fs.writeFileSync(bundlePath, bundleBuf);

  // Merge existing devSetupPackages from catalog.json or load default open-source list
  const existingCatalogPath = path.join(DATA_DIR, 'catalog.json');
  let devSetupPackages = [];
  let devSetupRawJson = [];
  let devSetupReadme = '';
  if (fs.existsSync(existingCatalogPath)) {
    const prev = JSON.parse(fs.readFileSync(existingCatalogPath, 'utf8'));
    devSetupPackages = prev.devSetupPackages || [];
    devSetupRawJson = prev.devSetupRawJson || [];
    devSetupReadme = prev.devSetupReadme || '';
  }

  const catalog = {
    generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    machineSnapshot: {
      ccSwitchVersion: '4.x',
      devSetupVersion: '1.4',
      coreSkillsCount: catalogSkills.length,
      totalSkillsCount: catalogSkills.length,
      devSetupPackagesCount: devSetupPackages.length,
      coreBundleUrl: './packages/bundles/cc-switch-core-31.zip',
      coreBundleSizeBytes: bundleBuf.length,
      devSetupExeUrl: './packages/devsetup/install-winget-packages.ps1',
      devSetupExeSizeBytes: 2048,
      devSetupFullZipUrl: './packages/devsetup/packages.json',
      devSetupFullZipSizeBytes: 4096,
      devSetupPreviewUrl: '',
      devSetupIconUrl: '',
      totalSkillsZipSizeBytes: totalZipBytes,
    },
    aiApps: AI_APPS.map(({ relDir, ...rest }) => ({
      ...rest,
      currentCount: appCounts[rest.id] || 0,
    })),
    skillRepos: [
      { owner: 'anthropics', name: 'skills', branch: 'main', enabled: 1, host: 'github.com' },
      { owner: 'ComposioHQ', name: 'awesome-claude-skills', branch: 'master', enabled: 1, host: 'github.com' },
    ],
    skills: catalogSkills,
    devSetupPackages,
    devSetupRawJson,
    devSetupReadme,
  };

  fs.writeFileSync(existingCatalogPath, JSON.stringify(catalog, null, 2), 'utf8');

  // Generate clean generic PowerShell bootstrap script using PUBLIC_BASE
  const psInstall = [
    `# AI Skills One-Line Importer`,
    `$ErrorActionPreference = "Stop"`,
    `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`,
    `$BaseUrl = "${PUBLIC_BASE}"`,
    `$Tmp = Join-Path $env:TEMP ("ai-skills-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))`,
    `New-Item -ItemType Directory -Path $Tmp -Force | Out-Null`,
    `$Zip = Join-Path $Tmp "bundle.zip"`,
    `$Stage = Join-Path $Tmp "stage"`,
    `Invoke-WebRequest -Uri "$BaseUrl/packages/bundles/cc-switch-core-31.zip" -OutFile $Zip -UseBasicParsing`,
    `Expand-Archive -Path $Zip -DestinationPath $Stage -Force`,
    `$Central = "$HOME\\.cc-switch\\skills"`,
    `@($Central, "$HOME\\.codex\\skills", "$HOME\\.gemini\\config\\skills", "$HOME\\.claude\\skills") | ForEach-Object {`,
    `  New-Item -ItemType Directory -Path $_ -Force | Out-Null`,
    `  Copy-Item -Path "$Stage\\*" -Destination $_ -Recurse -Force`,
    `}`,
    `Remove-Item $Tmp -Recurse -Force -ErrorAction SilentlyContinue`,
    `Write-Host ">>> 已完成全部 ${catalogSkills.length} 个 AI Skills 导入！" -ForegroundColor Green`,
  ].join('\r\n');
  fs.writeFileSync(path.join(ROOT, 'public', 'install-skills.ps1'), psInstall, 'utf8');

  console.log(`>>> Extracted & packaged ${catalogSkills.length} local skills successfully!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
