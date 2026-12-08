import {
  AiAppTarget,
  DevSetupPackage,
  RawDevSetupItem,
  SkillLinkMode,
  SkillRecord,
  SkillSyncStrategy,
  SoftwareInstallMode,
} from '../types';
import { normalizeBaseUrl } from './format';

export interface GeneratorOptions {
  baseUrl: string;
  selectedSkills: SkillRecord[];
  allCoreSkillsCount: number;
  selectedTargetAppIds: string[];
  aiApps: AiAppTarget[];
  syncStrategy: SkillSyncStrategy;
  linkMode: SkillLinkMode;
  softwareMode: SoftwareInstallMode;
  selectedPackages: DevSetupPackage[];
  allPackages: DevSetupPackage[];
  rawDevSetupTemplate: RawDevSetupItem[];
}

export function buildCustomPackagesJson(
  allPackages: DevSetupPackage[],
  selectedNames: Set<string>,
  rawTemplate: RawDevSetupItem[]
): string {
  const rawMap = new Map(rawTemplate.map((item) => [item.Name, item]));
  const output: RawDevSetupItem[] = allPackages.map((pkg) => {
    const orig = rawMap.get(pkg.name);
    if (orig) {
      return {
        ...orig,
        Selected: selectedNames.has(pkg.name),
      };
    }
    // User-added custom WinGet item
    return {
      Name: pkg.name,
      Category: pkg.category,
      Id: pkg.id,
      Source: pkg.source || 'winget',
      Url: pkg.url || undefined,
      Note: pkg.note || '自定义新增安装项',
      Selected: selectedNames.has(pkg.name),
    };
  });
  return JSON.stringify(output, null, 2);
}

export function resolveSkillTargetAppIds(
  skill: SkillRecord,
  syncStrategy: SkillSyncStrategy,
  selectedTargetAppIds: string[]
): string[] {
  const targets = new Set<string>();
  // Always keep cc-switch central hub if selected
  if (selectedTargetAppIds.includes('cc-switch')) {
    targets.add('cc-switch');
  }
  if (syncStrategy === 'mirror-original') {
    // 1:1 mirror original enabled apps + any extra non-default app explicitly checked by user
    for (const appId of skill.enabledApps) {
      if (selectedTargetAppIds.includes(appId)) {
        targets.add(appId);
      }
    }
    // If a built-in/plugin skill had an origin app checked, or user explicitly selected extra targets like claude/codebuddy
    for (const extraId of selectedTargetAppIds) {
      if (!['cc-switch', 'codex', 'agy', 'workbuddy'].includes(extraId)) {
        targets.add(extraId);
      }
    }
    // Fallback if nothing matched (e.g. user unchecked original app) -> install into all selected targets
    if (targets.size === 0 || (targets.size === 1 && targets.has('cc-switch') && selectedTargetAppIds.length > 1)) {
      selectedTargetAppIds.forEach((id) => targets.add(id));
    }
  } else {
    selectedTargetAppIds.forEach((id) => targets.add(id));
  }
  return Array.from(targets);
}

export function generateSingleSkillPowerShell(
  skill: SkillRecord,
  baseUrlRaw: string,
  targetApps: AiAppTarget[]
): string {
  const base = normalizeBaseUrl(baseUrlRaw);
  const zipUrl = `${base}/packages/skills/${skill.archiveId}.zip`;
  const dirs = targetApps.length > 0
    ? targetApps.map((a) => `"${a.winPath}"`).join(', ')
    : '"$HOME\\.cc-switch\\skills", "$HOME\\.codex\\skills", "$HOME\\.gemini\\config\\skills", "$HOME\\.workbuddy\\skills"';

  return [
    `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`,
    `$tmp = Join-Path $env:TEMP "skill-${skill.archiveId}.zip"`,
    `$extract = Join-Path $env:TEMP "skill-extract-${skill.archiveId}"`,
    `Invoke-WebRequest -Uri "${zipUrl}" -OutFile $tmp -UseBasicParsing`,
    `if (Test-Path $extract) { Remove-Item $extract -Recurse -Force }`,
    `Expand-Archive -Path $tmp -DestinationPath $extract -Force`,
    `@(${dirs}) | ForEach-Object {`,
    `  New-Item -ItemType Directory -Path $_ -Force | Out-Null`,
    `  $dest = Join-Path $_ "${skill.slug}"`,
    `  if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }`,
    `  Copy-Item -Path (Join-Path $extract "${skill.slug}") -Destination $dest -Recurse -Force`,
    `  Write-Host "[OK] 已安装 ${skill.slug} -> $dest" -ForegroundColor Green`,
    `}`,
  ].join('\r\n');
}

export function generatePowerShellInstallScript(opts: GeneratorOptions): string {
  const base = normalizeBaseUrl(opts.baseUrl);
  const appMap = new Map(opts.aiApps.map((a) => [a.id, a]));
  const selectedNames = new Set(opts.selectedPackages.map((p) => p.name));
  const customPackagesJson = buildCustomPackagesJson(
    opts.allPackages,
    selectedNames,
    opts.rawDevSetupTemplate
  );

  // Check if all 31 core skills are selected -> use single fast bundle download!
  const selectedCore = opts.selectedSkills.filter((s) => s.sourceGroup === 'cc-switch');
  const useCoreBundle =
    opts.allCoreSkillsCount > 0 && selectedCore.length === opts.allCoreSkillsCount;
  const individualSkills = useCoreBundle
    ? opts.selectedSkills.filter((s) => s.sourceGroup !== 'cc-switch')
    : opts.selectedSkills;

  const lines: string[] = [
    `# ============================================================================`,
    `# AI Skill & DevSetup 跨电脑一键装机脚本 (Windows PowerShell 5.1 / 7+)`,
    `# 资源服务器: ${base}`,
    `# 已选 Skills: ${opts.selectedSkills.length} 个 | 已选装机软件: ${opts.selectedPackages.length} 项`,
    `# 使用方法: 打开 Windows PowerShell，粘贴整段脚本回车即可自动执行`,
    `# ============================================================================`,
    `$ErrorActionPreference = "Stop"`,
    `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`,
    `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`,
    ``,
    `$BaseUrl = "${base}"`,
    `$WorkTmp = Join-Path $env:TEMP ("ai-devsetup-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))`,
    `New-Item -ItemType Directory -Path $WorkTmp -Force | Out-Null`,
    `Write-Host ""`,
    `Write-Host ">>> 启动 AI 开发环境与 Skill 一键部署工作台 <<<" -ForegroundColor Cyan`,
    `Write-Host "临时工作目录: $WorkTmp" -ForegroundColor DarkGray`,
    ``,
  ];

  // Part 1: Skills Installation
  if (opts.selectedSkills.length > 0 && opts.selectedTargetAppIds.length > 0) {
    lines.push(
      `# ----------------------- 1. 部署 AI Skills (${opts.selectedSkills.length} 项) -----------------------`,
      `$StagingSkills = Join-Path $WorkTmp "staging-skills"`,
      `New-Item -ItemType Directory -Path $StagingSkills -Force | Out-Null`,
      ``
    );

    if (useCoreBundle) {
      lines.push(
        `Write-Host "[1/2] 正在极速拉取 CC Switch 全部 ${selectedCore.length} 个核心 Skill 合集包..." -ForegroundColor Yellow`,
        `$CoreZip = Join-Path $WorkTmp "cc-switch-core-31.zip"`,
        `Invoke-WebRequest -Uri "$BaseUrl/packages/bundles/cc-switch-core-31.zip" -OutFile $CoreZip -UseBasicParsing`,
        `Expand-Archive -Path $CoreZip -DestinationPath $StagingSkills -Force`,
        `Write-Host "  [OK] 核心合集包解压完成 (${selectedCore.length} 项)" -ForegroundColor Green`,
        ``
      );
    }

    if (individualSkills.length > 0) {
      lines.push(
        `Write-Host "正在下载已勾选的独立 Skill 包 (${individualSkills.length} 项)..." -ForegroundColor Yellow`,
        `$SkillArchives = @(`
      );
      individualSkills.forEach((sk, i) => {
        const comma = i < individualSkills.length - 1 ? ',' : '';
        lines.push(`  @{ Slug = "${sk.slug}"; Archive = "${sk.archiveId}" }${comma}`);
      });
      lines.push(
        `)`,
        `$idx = 0`,
        `foreach ($item in $SkillArchives) {`,
        `  $idx++`,
        `  $zipFile = Join-Path $WorkTmp ($item.Archive + ".zip")`,
        `  Write-Host ("  [{0}/{1}] 下载 {2} ..." -f $idx, $SkillArchives.Count, $item.Slug) -ForegroundColor Gray`,
        `  Invoke-WebRequest -Uri ("$BaseUrl/packages/skills/" + $item.Archive + ".zip") -OutFile $zipFile -UseBasicParsing`,
        `  Expand-Archive -Path $zipFile -DestinationPath $StagingSkills -Force`,
        `}`,
        ``
      );
    }

    // Install into central ~/.cc-switch/skills first (if cc-switch or junction mode is used)
    const useJunction = opts.linkMode === 'junction-auto';
    lines.push(
      `$CentralDir = "$HOME\\.cc-switch\\skills"`,
      `New-Item -ItemType Directory -Path $CentralDir -Force | Out-Null`,
      ``,
      `function Sync-SkillFolder {`,
      `  param([string]$Slug, [string]$TargetRoot, [bool]$PreferJunction)`,
      `  $src = Join-Path $StagingSkills $Slug`,
      `  if (-not (Test-Path $src)) { return }`,
      `  New-Item -ItemType Directory -Path $TargetRoot -Force | Out-Null`,
      `  $dest = Join-Path $TargetRoot $Slug`,
      `  if (Test-Path $dest) {`,
      `    $item = Get-Item $dest -Force`,
      `    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {`,
      `      cmd /c rmdir "$dest" | Out-Null`,
      `    } else {`,
      `      Remove-Item -Path $dest -Recurse -Force`,
      `    }`,
      `  }`,
      `  $centralSkill = Join-Path $CentralDir $Slug`,
      `  if ($TargetRoot -eq $CentralDir) {`,
      `    Copy-Item -Path $src -Destination $dest -Recurse -Force`,
      `    return`,
      `  }`,
      `  if ($PreferJunction -and (Test-Path $centralSkill)) {`,
      `    try {`,
      `      New-Item -ItemType Junction -Path $dest -Target $centralSkill -ErrorAction Stop | Out-Null`,
      `      return`,
      `    } catch {`,
      `      # 自动回退为目录完整拷贝`,
      `    }`,
      `  }`,
      `  Copy-Item -Path $src -Destination $dest -Recurse -Force`,
      `}`,
      ``,
      `Write-Host "正在将 Skills 分发同步至目标 AI 软件目录..." -ForegroundColor Cyan`
    );

    // Build compact dispatch table
    lines.push(`$DispatchPlan = @(`);
    opts.selectedSkills.forEach((sk, idx) => {
      const appIds = resolveSkillTargetAppIds(sk, opts.syncStrategy, opts.selectedTargetAppIds);
      // If using junction, ensure central cc-switch has a copy first
      const orderedIds = Array.from(new Set(useJunction ? ['cc-switch', ...appIds] : appIds));
      const pathsLiteral = orderedIds
        .map((id) => appMap.get(id)?.winPath)
        .filter(Boolean)
        .map((p) => `"${p}"`)
        .join(', ');
      const comma = idx < opts.selectedSkills.length - 1 ? ',' : '';
      lines.push(`  @{ Slug = "${sk.slug}"; Targets = @(${pathsLiteral}) }${comma}`);
    });
    lines.push(
      `)`,
      `foreach ($row in $DispatchPlan) {`,
      `  foreach ($tRoot in $row.Targets) {`,
      `    Sync-SkillFolder -Slug $row.Slug -TargetRoot $tRoot -PreferJunction:$${useJunction ? 'true' : 'false'}`,
      `  }`,
      `  Write-Host ("  [OK] {0} -> 已部署至 {1} 个目录" -f $row.Slug, $row.Targets.Count) -ForegroundColor Green`,
      `}`,
      ``
    );
  }

  // Part 2: DevSetup Software Installation
  if (opts.softwareMode === 'devsetup-gui') {
    lines.push(
      `# ----------------------- 2. 部署并启动定制版 DevSetup-v1.4 -----------------------`,
      `$DesktopDir = [Environment]::GetFolderPath("Desktop")`,
      `$DevSetupHome = Join-Path $DesktopDir "DevSetup-一键装机"`,
      `New-Item -ItemType Directory -Path $DevSetupHome -Force | Out-Null`,
      `$ExePath = Join-Path $DevSetupHome "DevSetup-v1.4.exe"`,
      `$JsonPath = Join-Path $DevSetupHome "packages.json"`,
      ``,
      `Write-Host "正在下载 DevSetup-v1.4.exe 经典安装器至桌面..." -ForegroundColor Yellow`,
      `Invoke-WebRequest -Uri "$BaseUrl/packages/devsetup/DevSetup-v1.4.exe" -OutFile $ExePath -UseBasicParsing`,
      ``,
      `$CustomPackagesJson = @'`,
      customPackagesJson,
      `'@`,
      `[System.IO.File]::WriteAllText($JsonPath, $CustomPackagesJson, [System.Text.UTF8Encoding]::new($true))`,
      `Write-Host "  [OK] 已写入网页定制勾选清单 -> $JsonPath" -ForegroundColor Green`,
      `Write-Host "  [启动] 正在打开 DevSetup-v1.4 图形安装器（自动检测本机已装软件）..." -ForegroundColor Cyan`,
      `Start-Process -FilePath $ExePath -WorkingDirectory $DevSetupHome`,
      ``
    );
  } else if (opts.softwareMode === 'winget-cli' && opts.selectedPackages.length > 0) {
    lines.push(
      `# ----------------------- 2. WinGet 命令行批量安装所选软件 (${opts.selectedPackages.length} 项) -----------------------`,
      `if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {`,
      `  Write-Warning "当前系统未找到 winget 命令，请先在 Microsoft Store 更新『应用安装程序 (App Installer)』，或改用 DevSetup-v1.4.exe 图形模式。"`,
      `} else {`
    );
    opts.selectedPackages.forEach((pkg, idx) => {
      const stepLabel = `[${idx + 1}/${opts.selectedPackages.length}]`;
      if (pkg.wingetCommand) {
        lines.push(
          `  Write-Host "${stepLabel} 正在安装 ${pkg.name} (${pkg.id})..." -ForegroundColor Yellow`,
          `  ${pkg.wingetCommand}`,
          `  if ($LASTEXITCODE -ne 0) { Write-Warning "  ${pkg.name} 返回状态码 $LASTEXITCODE（可能已安装或需交互确认），继续下一项..." }`
        );
      } else if (pkg.kind === 'website' && pkg.url) {
        lines.push(
          `  Write-Host "${stepLabel} 打开网络入口: ${pkg.name} (${pkg.url})" -ForegroundColor Cyan`,
          `  Start-Process "${pkg.url}"`
        );
      } else if (pkg.kind === 'local') {
        lines.push(
          `  Write-Host "${stepLabel} [需本地正版安装包] ${pkg.name}: ${pkg.note} (官网: ${pkg.url})" -ForegroundColor Magenta`
        );
      }
    });
    lines.push(`}`, ``);
  }

  lines.push(
    `# ----------------------- 清理临时下载缓存 -----------------------`,
    `Remove-Item -Path $WorkTmp -Recurse -Force -ErrorAction SilentlyContinue`,
    `Write-Host ""`,
    `Write-Host "============================================================" -ForegroundColor Green`,
    `Write-Host " 全部任务执行完毕！请重启打开的 AI 编辑器 / IDE 以加载新 Skills。" -ForegroundColor Green`,
    `Write-Host "============================================================" -ForegroundColor Green`
  );

  return lines.join('\r\n');
}

export function generateUnixBashSkillScript(opts: GeneratorOptions): string {
  const base = normalizeBaseUrl(opts.baseUrl);
  const appMap = new Map(opts.aiApps.map((a) => [a.id, a]));
  const lines: string[] = [
    `#!/usr/bin/env bash`,
    `# AI Skills 跨平台一键同步脚本 (macOS / Linux)`,
    `set -euo pipefail`,
    `BASE_URL="${base}"`,
    `TMP_DIR="$(mktemp -d)"`,
    `trap 'rm -rf "$TMP_DIR"' EXIT`,
    `mkdir -p "$TMP_DIR/skills"`,
    `echo ">>> 正在从 $BASE_URL 下载 ${opts.selectedSkills.length} 个 AI Skills..."`,
  ];

  opts.selectedSkills.forEach((sk) => {
    const appIds = resolveSkillTargetAppIds(sk, opts.syncStrategy, opts.selectedTargetAppIds);
    const unixDirs = appIds
      .map((id) => appMap.get(id)?.unixPath)
      .filter(Boolean)
      .map((p) => `"${p!.replace(/^~/, '$HOME')}"`)
      .join(' ');
    lines.push(
      `curl -fsSL "$BASE_URL/packages/skills/${sk.archiveId}.zip" -o "$TMP_DIR/${sk.archiveId}.zip"`,
      `unzip -qo "$TMP_DIR/${sk.archiveId}.zip" -d "$TMP_DIR/skills"`,
      `for target in ${unixDirs}; do`,
      `  mkdir -p "$target"`,
      `  rm -rf "$target/${sk.slug}"`,
      `  cp -R "$TMP_DIR/skills/${sk.slug}" "$target/${sk.slug}"`,
      `done`,
      `echo "  [OK] ${sk.slug}"`
    );
  });
  lines.push(`echo ">>> 全部 ${opts.selectedSkills.length} 个 Skills 安装完成！"`);
  return lines.join('\n');
}
