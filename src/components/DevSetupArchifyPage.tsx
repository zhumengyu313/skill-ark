import React, { useMemo, useState } from 'react';
import { DevSetupPackage, MachineSnapshot } from '../types';
import { copyTextToClipboard, formatBytes } from '../utils/format';

interface DevSetupArchifyPageProps {
  packages: DevSetupPackage[];
  snapshot: MachineSnapshot;
  serverBaseUrl: string;
}

function catTone(cat: string): 'emerald' | 'cyan' | 'violet' | 'amber' | 'rose' {
  switch (cat) {
    case '开发环境':
      return 'emerald';
    case '编辑器 / AI':
      return 'cyan';
    case '数据库':
      return 'violet';
    case '常用工具':
      return 'amber';
    default:
      return 'rose';
  }
}

export const DevSetupArchifyPage: React.FC<DevSetupArchifyPageProps> = ({
  packages,
  snapshot,
  serverBaseUrl,
}) => {
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const launchCmd = `[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; irm "${serverBaseUrl}/install-devsetup.ps1" | iex`;

  const lanes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = packages.filter((p) => {
      if (!q) return true;
      return `${p.name} ${p.category} ${p.id} ${p.note}`.toLowerCase().includes(q);
    });
    const map = new Map<string, DevSetupPackage[]>();
    for (const p of list) {
      const arr = map.get(p.category) || [];
      arr.push(p);
      map.set(p.category, arr);
    }
    return Array.from(map.entries()).map(([cat, items], idx) => ({
      num: String(idx + 1).padStart(2, '0'),
      category: cat,
      tone: catTone(cat),
      items,
    }));
  }, [packages, query]);

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  return (
    <div>
      {/* Top Action Bar (100% Independent from Skills) */}
      <div className="action-strip">
        <div className="import-hero-box">
          <a
            href={snapshot.devSetupExeUrl}
            download={
              snapshot.devSetupExeUrl.endsWith('.exe')
                ? 'DevSetup-v1.4.exe'
                : 'install-winget-packages.ps1'
            }
            className="pill-btn glow-emerald"
          >
            <span>↓</span>
            <span>
              {snapshot.devSetupExeUrl.endsWith('.exe')
                ? `下载 DevSetup 安装器 (${formatBytes(snapshot.devSetupExeSizeBytes)})`
                : `下载 WinGet 批量装机脚本 (${formatBytes(snapshot.devSetupExeSizeBytes)})`}
            </span>
          </a>

          <button
            type="button"
            className="pill-btn glow-cyan"
            onClick={() => handleCopy(launchCmd, 'launch')}
          >
            {copiedKey === 'launch' ? '✓ 已复制启动命令' : '复制 PowerShell 一键下载启动命令'}
          </button>

          <a
            href={snapshot.devSetupFullZipUrl}
            download="DevSetup-v1.4-win经典样式完整包.zip"
            className="pill-btn"
          >
            完整包与源码 .zip ({formatBytes(snapshot.devSetupFullZipSizeBytes)})
          </a>
        </div>
      </div>

      {/* Main Blueprint Stage */}
      <section className="blueprint-stage">
        <div className="stage-toolbar">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }} className="mono">
            DevSetup v{snapshot.devSetupVersion} 内置装机目录：共{' '}
            <strong style={{ color: 'var(--text)' }}>{packages.length}</strong> 项（独立于 AI Skills）
          </div>

          <input
            type="search"
            className="tech-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索软件名或 WinGet ID..."
          />
        </div>

        {lanes.map((lane) => (
          <div key={lane.category} className="tech-lane">
            <div className="lane-header">
              <span>
                {lane.num} / {lane.category} · {lane.items.length} 项
              </span>
            </div>

            <div className="nodes-grid">
              {lane.items.map((pkg) => {
                const detected = pkg.localDetectedStatus === '已检测到';
                return (
                  <div
                    key={pkg.name}
                    className="tech-node"
                    data-tone={lane.tone}
                    style={{ cursor: 'default' }}
                  >
                    <div className="node-top">
                      <span className="node-slug">{pkg.id || pkg.source}</span>
                      <div className="node-actions">
                        {pkg.wingetCommand && (
                          <button
                            type="button"
                            className="mini-act"
                            onClick={() => handleCopy(pkg.wingetCommand, pkg.name)}
                            title={pkg.wingetCommand}
                          >
                            {copiedKey === pkg.name ? '✓ 已复制' : '复制 winget'}
                          </button>
                        )}
                        {pkg.url && (
                          <a
                            href={pkg.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mini-act"
                            title={pkg.url}
                          >
                            官网 ↗
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="node-title">{pkg.name}</div>
                    <div className="node-desc">{pkg.note}</div>

                    <div className="node-foot">
                      <div className="app-tags">
                        <span
                          className="app-tag"
                          style={{
                            color: detected ? 'var(--emerald)' : 'var(--text-muted)',
                            borderColor: detected ? 'var(--emerald-stroke)' : undefined,
                          }}
                        >
                          {detected
                            ? `原机 ${pkg.localDetectedVersion || '已装'}`
                            : pkg.localDetectedStatus}
                        </span>
                        {pkg.defaultSelected && <span className="app-tag">默认勾选</span>}
                      </div>
                      <span style={{ fontSize: 10.5, color: 'var(--text-dim)' }} className="mono">
                        {pkg.source}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Bottom Two Concise Cards */}
      <div className="bottom-cards">
        <div className="note-card">
          <h3>
            <span className="pulse-dot" />
            怎么用 DevSetup 装机
          </h3>
          <ul className="note-list">
            <li>
              下载运行 <code>DevSetup-v1.4.exe</code>，无需附带安装包，启动自动扫描新电脑已装版本
            </li>
            <li>
              点击窗体「全选未装」或按需勾选，阅读勾选协议后点击「开始安装」自动队列下载
            </li>
            <li>
              在 EXE 同目录放自定义 <code>packages.json</code> 即可自动覆盖默认内置软件清单
            </li>
          </ul>
        </div>

        <div className="note-card">
          <h3>
            <span className="pulse-dot amber" />
            三个装机提醒
          </h3>
          <ul className="note-list">
            <li>
              <strong>Node 互斥</strong>：<code>nvm for Windows</code> 与独立 <code>Node.js LTS</code>{' '}
              互斥二选一
            </li>
            <li>
              <strong>数据库初始化</strong>：<code>MySQL</code> 装完后需通过其原厂配置器设置 root 密码与服务
            </li>
            <li>
              <strong>Navicat 15</strong>：需自备客户中心原厂正版 15.x EXE，程序会校验数字签名
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
