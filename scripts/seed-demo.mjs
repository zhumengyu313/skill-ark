/**
 * Generates 100% clean, desensitized open-source starter sample data
 * so anyone cloning the repo can immediately run `npm install && npm run dev`
 * without any private files, IPs, domains, or proprietary binaries.
 */
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const ROOT = process.cwd();
const PUB_PKG = path.join(ROOT, 'public', 'packages');
const SKILLS_ZIP_DIR = path.join(PUB_PKG, 'skills');
const SKILLS_DOC_DIR = path.join(PUB_PKG, 'docs');
const BUNDLES_DIR = path.join(PUB_PKG, 'bundles');
const DEVSETUP_DIR = path.join(PUB_PKG, 'devsetup');
const DATA_DIR = path.join(ROOT, 'src', 'data');

for (const d of [SKILLS_ZIP_DIR, SKILLS_DOC_DIR, BUNDLES_DIR, DEVSETUP_DIR, DATA_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const DEMO_SKILLS = [
  {
    slug: 'ui-motion-craft',
    titleZh: 'Web 微交互与帧率守卫',
    category: '动效与交互',
    whatItDoesZh: '按专业动效决策顺序编写仅使用 transform 与 opacity 的 60fps 交互过渡，内置中断衔接与减弱动态兼容。',
    whenToUseZh: '为前端按钮、抽屉弹窗或视图切换添加流畅微交互动画时使用。',
    apps: ['codex', 'agy', 'claude'],
  },
  {
    slug: 'gesture-sheet',
    titleZh: '1:1 跟手拖拽与底部抽屉',
    category: '动效与交互',
    whatItDoesZh: '实现紧跟手指移动、带橡皮筋阻尼且动画中途可随时重新接管的滑动抽屉与卡片手势。',
    whenToUseZh: '开发移动端或桌面端拖拽面板、左滑操作与下拉交互时使用。',
    apps: ['codex', 'agy'],
  },
  {
    slug: 'design-polish',
    titleZh: '生产级前端视觉与排版打磨',
    category: 'UI 与视觉设计',
    whatItDoesZh: '基于 OKLCH 感知均匀色彩、模块化字阶比例与容器查询打磨前端界面，消除千篇一律的模板感。',
    whenToUseZh: '新建控制台、落地页或对现有前端组件做视觉升级与上线前走查时使用。',
    apps: ['codex', 'agy', 'claude', 'cursor'],
  },
  {
    slug: 'ui-stress-breaker',
    titleZh: '极端边界数据 UI 压测',
    category: 'UI 与视觉设计',
    whatItDoesZh: '自动向组件注入超长无空格文本、空值、超大计数与多语种字符，揪出所有布局撑爆与溢出隐患。',
    whenToUseZh: '组件完成后排查文本截断、空状态与极端屏幕宽度容错时使用。',
    apps: ['codex', 'agy'],
  },
  {
    slug: 'minimal-senior-dev',
    titleZh: 'YAGNI 极简代码准则',
    category: '代码审查与精简',
    whatItDoesZh: '坚持用最小改动完整解决需求，拒绝过度设计、无用抽象层与防御性代码膨胀。',
    whenToUseZh: '日常功能开发、重构与修 Bug 希望保持代码高度克制易读时使用。',
    apps: ['codex', 'agy', 'claude'],
  },
  {
    slug: 'defect-first-review',
    titleZh: '上下文关联缺陷代码审查',
    category: '代码审查与精简',
    whatItDoesZh: '结合调用链上下文（而非仅看 git diff）排查并发竞争、注入风险、边界漏判与缺失测试。',
    whenToUseZh: '发起 PR 前或进行深度 Code Review 时使用。',
    apps: ['codex', 'claude'],
  },
  {
    slug: 'bug-root-diagnosis',
    titleZh: '疑难故障最小复现诊断闭环',
    category: '工程研发与调试',
    whatItDoesZh: '建立「提出假设 → 构造最小复现与日志证据 → 锁定根因」的排障闭环，杜绝盲目猜改。',
    whenToUseZh: '遇到偶发报错、性能回退或复杂异步状态故障时使用。',
    apps: ['codex', 'agy', 'claude'],
  },
  {
    slug: 'system-arch-visualizer',
    titleZh: '代码库证据驱动架构图生成',
    category: '架构图与可视化',
    whatItDoesZh: '扫描真实代码目录与调用链，输出支持亮暗双主题与交互缩放的独立 HTML 系统架构图与时序图。',
    whenToUseZh: '梳理复杂项目模块拓扑、接口调用链路或编写技术交接图解时使用。',
    apps: ['codex', 'agy', 'claude'],
  },
  {
    slug: 'spec-interview',
    titleZh: '编码前方案深度拷问对齐',
    category: '方案规划与协作',
    whatItDoesZh: '在动手写代码前通过直击痛点的追问澄清模糊需求、数据结构与异常分支，输出无歧义开发规格。',
    whenToUseZh: '启动复杂新特性或跨模块重构，希望先把设计盲区问透时使用。',
    apps: ['codex', 'agy', 'claude'],
  },
  {
    slug: 'mcp-extension-builder',
    titleZh: 'MCP 工具与自定义 Skill 脚手架',
    category: 'Agent 系统与扩展',
    whatItDoesZh: '按标准规范快速生成带明确触发边界、参数校验与参考文档的 MCP Server 或自定义 Skill 包。',
    whenToUseZh: '将团队内部研发脚本或常用规范封装为 AI 编程助手扩展能力时使用。',
    apps: ['codex', 'agy', 'claude'],
  },
];

const OPEN_SOURCE_PACKAGES = [
  { Name: 'Git', Category: '开发环境', Id: 'Git.Git', Source: 'winget', Url: 'https://git-scm.com/', Note: '分布式版本控制工具，安装器自动配置 PATH', Selected: true },
  { Name: 'nvm for Windows', Category: '开发环境', Id: 'CoreyButler.NVMforWindows', Source: 'winget', Url: 'https://github.com/coreybutler/nvm-windows', Note: 'Node 多版本管理器（与独立 Node.js LTS 二选一）', Selected: false },
  { Name: 'Node.js LTS', Category: '开发环境', Id: 'OpenJS.NodeJS.LTS', Source: 'winget', Url: 'https://nodejs.org/', Note: 'Node.js 长期支持版，内置 npm', Selected: true },
  { Name: 'Java JDK 21', Category: '开发环境', Id: 'EclipseAdoptium.Temurin.21.JDK', Source: 'winget', Url: 'https://adoptium.net/', Note: 'Eclipse Temurin 21 LTS 开源 JDK', Selected: false },
  { Name: 'Python 3.13', Category: '开发环境', Id: 'Python.Python.3.13', Source: 'winget', Url: 'https://www.python.org/', Note: 'Python 3.13 运行时，含 pip', Selected: true },
  { Name: 'Visual Studio Code', Category: '编辑器 / AI', Id: 'Microsoft.VisualStudioCode', Source: 'winget', Url: 'https://code.visualstudio.com/', Note: '轻量跨平台主力代码编辑器', Selected: true },
  { Name: 'IntelliJ IDEA Community', Category: '编辑器 / AI', Id: 'JetBrains.IntelliJIDEA.Community', Source: 'winget', Url: 'https://www.jetbrains.com/idea/', Note: 'JetBrains Java / Kotlin 开源社区版 IDE', Selected: false },
  { Name: 'Codex Desktop', Category: '编辑器 / AI', Id: '9PLM9XGG6VKS', Source: 'msstore', Url: 'https://chatgpt.com/download/', Note: 'OpenAI 官方桌面端（内置 Codex 能力）', Selected: true },
  { Name: 'Antigravity IDE', Category: '编辑器 / AI', Id: 'Google.AntigravityIDE', Source: 'winget', Url: 'https://antigravity.google/download', Note: 'Google Agentic 独立编程 IDE', Selected: true },
  { Name: 'CC Switch', Category: '编辑器 / AI', Id: 'farion1231.CC-Switch', Source: 'winget', Url: 'https://github.com/farion1231/cc-switch', Note: '跨 AI 编程软件统一模型、MCP 与 Skill 管理器', Selected: true },
  { Name: 'MySQL Server', Category: '数据库', Id: 'Oracle.MySQL', Source: 'winget', Url: 'https://dev.mysql.com/downloads/mysql/', Note: '关系型数据库服务端（安装后需初始化端口与密码）', Selected: false },
  { Name: 'DBeaver Community', Category: '数据库', Id: 'dbeaver.dbeaver', Source: 'winget', Url: 'https://dbeaver.io/', Note: '开源跨平台通用数据库图形客户端', Selected: true },
  { Name: 'Google Chrome', Category: '常用工具', Id: 'Google.Chrome', Source: 'winget', Url: 'https://www.google.com/chrome/', Note: '前端开发与调试主力浏览器', Selected: true },
  { Name: '7-Zip', Category: '常用工具', Id: '7zip.7zip', Source: 'winget', Url: 'https://www.7-zip.org/', Note: '开源轻量高压缩率归档解压工具', Selected: true },
  { Name: 'Snipaste', Category: '常用工具', Id: 'liule.Snipaste', Source: 'winget', Url: 'https://www.snipaste.com/', Note: '开发对像素级截图与桌面贴图工具', Selected: false },
  { Name: 'Sourcetree', Category: '常用工具', Id: 'Atlassian.Sourcetree', Source: 'winget', Url: 'https://www.sourcetreeapp.com/', Note: '可视化 Git 分支与提交历史管理工具', Selected: false },
  { Name: 'uTools', Category: '常用工具', Id: 'Yuanli.uTools', Source: 'winget', Url: 'https://www.u-tools.cn/', Note: '呼出式效率插件工具箱', Selected: false },
];

async function buildSeed() {
  const catalogSkills = [];
  const coreBundle = new JSZip();
  let totalZipBytes = 0;

  for (const item of DEMO_SKILLS) {
    const md = [
      `---`,
      `name: ${item.slug}`,
      `description: "${item.whatItDoesZh}"`,
      `description_zh: "${item.whatItDoesZh}"`,
      `version: "1.0.0"`,
      `license: "MIT"`,
      `---`,
      ``,
      `# ${item.titleZh} (${item.slug})`,
      ``,
      `## 核心职责`,
      `${item.whatItDoesZh}`,
      ``,
      `## 适用触发场景`,
      `${item.whenToUseZh}`,
      ``,
      `> 这是 \`ai-devsetup-hub\` 开源版自带的演示示例 Skill。在项目根目录运行 \`npm run extract\` 即可自动扫描并替换为你本机真实的全部 AI Skills！`,
      ``,
    ].join('\n');

    const mdBuf = Buffer.from(md, 'utf8');
    const archiveId = `ccswitch__${item.slug}`;
    const singleZip = new JSZip();
    singleZip.file(`${item.slug}/SKILL.md`, mdBuf);
    coreBundle.file(`${item.slug}/SKILL.md`, mdBuf);

    const zipBuf = await singleZip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    fs.writeFileSync(path.join(SKILLS_ZIP_DIR, `${archiveId}.zip`), zipBuf);
    totalZipBytes += zipBuf.length;

    fs.writeFileSync(
      path.join(SKILLS_DOC_DIR, `${archiveId}.json`),
      JSON.stringify({
        uid: `ccswitch:${item.slug}`,
        slug: item.slug,
        name: item.slug,
        titleZh: item.titleZh,
        markdown: md,
        files: [{ path: 'SKILL.md', size: mdBuf.length }],
        totalFiles: 1,
      }),
      'utf8'
    );

    catalogSkills.push({
      uid: `ccswitch:${item.slug}`,
      archiveId,
      slug: item.slug,
      name: item.slug,
      titleZh: item.titleZh,
      category: item.category,
      briefZh: item.whatItDoesZh.slice(0, 38),
      whatItDoesZh: item.whatItDoesZh,
      whenToUseZh: item.whenToUseZh,
      descriptionRaw: item.whatItDoesZh,
      sourceGroup: 'cc-switch',
      sourceLabel: '示例核心 Skill',
      originApp: 'Demo Seed',
      isBuiltin: false,
      isPlugin: false,
      enabledApps: item.apps,
      fileCount: 1,
      rawSizeBytes: mdBuf.length,
      zipSizeBytes: zipBuf.length,
      version: '1.0.0',
      homepage: '',
      zipUrl: `./packages/skills/${archiveId}.zip`,
      docUrl: `./packages/docs/${archiveId}.json`,
      defaultSelected: true,
    });
  }

  const bundleBuf = await coreBundle.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.writeFileSync(path.join(BUNDLES_DIR, 'cc-switch-core-31.zip'), bundleBuf);

  // Write open-source packages.json & batch winget script
  const pkgJsonText = JSON.stringify(OPEN_SOURCE_PACKAGES, null, 2);
  fs.writeFileSync(path.join(DEVSETUP_DIR, 'packages.json'), pkgJsonText, 'utf8');

  const wingetBatchPs = [
    `# Open-Source Windows Dev Environment Batch Installer (WinGet)`,
    `$ErrorActionPreference = "Continue"`,
    `$DefaultPackages = @(`,
    ...OPEN_SOURCE_PACKAGES.filter((p) => p.Selected).map(
      (p) => `  @{ Name = "${p.Name}"; Id = "${p.Id}"; Source = "${p.Source}" }`
    ),
    `)`,
    `foreach ($pkg in $DefaultPackages) {`,
    `  Write-Host ">>> Installing $($pkg.Name) ($($pkg.Id))..." -ForegroundColor Cyan`,
    `  winget install --exact --id $pkg.Id --source $pkg.Source --no-upgrade --accept-package-agreements --accept-source-agreements`,
    `}`,
    `Write-Host ">>> 装机队列执行完成！" -ForegroundColor Green`,
  ].join('\r\n');
  const wingetPsPath = path.join(DEVSETUP_DIR, 'install-winget-packages.ps1');
  fs.writeFileSync(wingetPsPath, wingetBatchPs, 'utf8');

  // Zip devsetup config pack
  const devZip = new JSZip();
  devZip.file('packages.json', pkgJsonText);
  devZip.file('install-winget-packages.ps1', wingetBatchPs);
  const devZipBuf = await devZip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.writeFileSync(path.join(DEVSETUP_DIR, 'devsetup-winget-pack.zip'), devZipBuf);

  const devSetupPackages = OPEN_SOURCE_PACKAGES.map((p, idx) => ({
    index: idx + 1,
    name: p.Name,
    category: p.Category,
    id: p.Id,
    source: p.Source,
    kind: p.Source === 'msstore' ? 'store' : 'winget',
    url: p.Url,
    note: p.Note,
    interactive: false,
    defaultSelected: p.Selected,
    exeNames: [],
    detectPaths: [],
    versionPrefix: '',
    verifiedRepoInfo: `${p.Id} (${p.Source})`,
    localDetectedStatus: p.Selected ? '推荐默认' : '按需选装',
    localDetectedVersion: p.Selected ? '推荐安装' : '',
    wingetCommand: `winget install --exact --id ${p.Id} --source ${p.Source} --no-upgrade --accept-package-agreements --accept-source-agreements`,
    mutexWith: p.Name === 'nvm for Windows' ? 'Node.js LTS' : p.Name === 'Node.js LTS' ? 'nvm for Windows' : '',
  }));

  const aiApps = [
    { id: 'cc-switch', name: 'CC Switch 中央库', shortName: 'CC Switch', winPath: '$HOME\\.cc-switch\\skills', unixPath: '~/.cc-switch/skills', currentCount: DEMO_SKILLS.length, defaultTarget: true, badgeColor: 'cyan', description: 'CC Switch 统一技能存储目录' },
    { id: 'codex', name: 'OpenAI Codex', shortName: 'Codex', winPath: '$HOME\\.codex\\skills', unixPath: '~/.codex/skills', currentCount: DEMO_SKILLS.length, defaultTarget: true, badgeColor: 'emerald', description: 'OpenAI Codex 全局技能目录' },
    { id: 'agy', name: 'Antigravity IDE', shortName: 'Antigravity', winPath: '$HOME\\.gemini\\config\\skills', unixPath: '~/.gemini/config/skills', currentCount: 9, defaultTarget: true, badgeColor: 'cyan', description: 'Google Antigravity IDE 用户技能目录' },
    { id: 'claude', name: 'Claude Code', shortName: 'Claude', winPath: '$HOME\\.claude\\skills', unixPath: '~/.claude/skills', currentCount: 8, defaultTarget: true, badgeColor: 'amber', description: 'Anthropic Claude Code 全局技能目录' },
    { id: 'cursor', name: 'Cursor', shortName: 'Cursor', winPath: '$HOME\\.cursor\\skills', unixPath: '~/.cursor/skills', currentCount: 1, defaultTarget: false, badgeColor: 'violet', description: 'Cursor 用户全局技能目录' },
    { id: 'workbuddy', name: 'WorkBuddy', shortName: 'WorkBuddy', winPath: '$HOME\\.workbuddy\\skills', unixPath: '~/.workbuddy/skills', currentCount: 0, defaultTarget: false, badgeColor: 'emerald', description: 'WorkBuddy 全局技能目录' },
  ];

  const catalog = {
    generatedAt: 'Open-Source Demo',
    machineSnapshot: {
      ccSwitchVersion: '4.x',
      devSetupVersion: '1.4',
      coreSkillsCount: catalogSkills.length,
      totalSkillsCount: catalogSkills.length,
      devSetupPackagesCount: devSetupPackages.length,
      coreBundleUrl: './packages/bundles/cc-switch-core-31.zip',
      coreBundleSizeBytes: bundleBuf.length,
      devSetupExeUrl: './packages/devsetup/install-winget-packages.ps1',
      devSetupExeSizeBytes: Buffer.byteLength(wingetBatchPs),
      devSetupFullZipUrl: './packages/devsetup/devsetup-winget-pack.zip',
      devSetupFullZipSizeBytes: devZipBuf.length,
      devSetupPreviewUrl: '',
      devSetupIconUrl: '',
      totalSkillsZipSizeBytes: totalZipBytes,
    },
    aiApps,
    skillRepos: [
      { owner: 'anthropics', name: 'skills', branch: 'main', enabled: 1, host: 'github.com' },
      { owner: 'ComposioHQ', name: 'awesome-claude-skills', branch: 'master', enabled: 1, host: 'github.com' },
    ],
    skills: catalogSkills,
    devSetupPackages,
    devSetupRawJson: OPEN_SOURCE_PACKAGES,
    devSetupReadme: '# Windows 开发环境 WinGet 批量装机清单\n\n可在网页端复制单条 `winget` 安装命令，或直接下载批量装机脚本与 `packages.json`。',
  };

  fs.writeFileSync(path.join(DATA_DIR, 'catalog.json'), JSON.stringify(catalog, null, 2), 'utf8');

  // Public generic PowerShell scripts (using relative origin placeholder)
  fs.writeFileSync(
    path.join(ROOT, 'public', 'install-skills.ps1'),
    [
      `# AI Skills One-Line Importer (Configure $BaseUrl to your deployed domain)`,
      `$ErrorActionPreference = "Stop"`,
      `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`,
      `$BaseUrl = if ($env:SKILLS_HUB_URL) { $env:SKILLS_HUB_URL } else { "https://skills.example.com" }`,
      `$Tmp = Join-Path $env:TEMP ("ai-skills-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))`,
      `New-Item -ItemType Directory -Path $Tmp -Force | Out-Null`,
      `$Zip = Join-Path $Tmp "bundle.zip"`,
      `$Stage = Join-Path $Tmp "stage"`,
      `Invoke-WebRequest -Uri "$BaseUrl/packages/bundles/cc-switch-core-31.zip" -OutFile $Zip -UseBasicParsing`,
      `Expand-Archive -Path $Zip -DestinationPath $Stage -Force`,
      `@("$HOME\\.cc-switch\\skills", "$HOME\\.codex\\skills", "$HOME\\.gemini\\config\\skills", "$HOME\\.claude\\skills") | ForEach-Object {`,
      `  New-Item -ItemType Directory -Path $_ -Force | Out-Null`,
      `  Copy-Item -Path "$Stage\\*" -Destination $_ -Recurse -Force`,
      `}`,
      `Remove-Item $Tmp -Recurse -Force -ErrorAction SilentlyContinue`,
      `Write-Host ">>> AI Skills imported successfully!" -ForegroundColor Green`,
    ].join('\r\n'),
    'utf8'
  );

  fs.writeFileSync(path.join(ROOT, 'public', 'install-devsetup.ps1'), wingetBatchPs, 'utf8');
  console.log(`>>> Seeded ${catalogSkills.length} clean demo skills & ${devSetupPackages.length} open-source software items.`);
}

buildSeed().catch((err) => {
  console.error(err);
  process.exit(1);
});
