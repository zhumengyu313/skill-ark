import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AiAppTarget, MachineSnapshot, SkillRecord, SkillRepo } from '../types';
import { copyTextToClipboard, formatBytes } from '../utils/format';
import { generateSingleSkillPowerShell } from '../utils/scriptGenerator';

interface SkillsArchifyPageProps {
  skills: SkillRecord[];
  aiApps: AiAppTarget[];
  skillRepos: SkillRepo[];
  snapshot: MachineSnapshot;
  coreBundleSizeBytes: number;
  serverBaseUrl: string;
  onInspectSkill: (skill: SkillRecord) => void;
}

const SOURCE_PODS = [
  { num: '01', id: 'cc-switch', label: '常用核心' },
  { num: '02', id: 'codex-mattpocock', label: 'Matt Pocock' },
  { num: '03', id: 'antigravity-builtin', label: 'AGY 内置' },
  { num: '04', id: 'codex-builtin-all', label: 'Codex 插件' },
  { num: '05', id: 'workbuddy-builtin', label: 'WorkBuddy' },
  { num: '06', id: 'qoder-builtin', label: 'Qoder' },
  { num: 'ALL', id: 'all', label: '全量' },
];

const APP_SHORT: Record<string, string> = {
  codex: 'Codex',
  agy: 'AGY',
  workbuddy: 'WB',
  qoder: 'Qoder',
  agents: '.agents',
  claude: 'Claude',
};

function categoryToTone(cat: string): 'cyan' | 'emerald' | 'amber' | 'violet' | 'rose' {
  switch (cat) {
    case '动效与交互':
      return 'emerald';
    case 'UI 与视觉设计':
      return 'cyan';
    case '代码审查与精简':
    case '工程研发与调试':
      return 'amber';
    case '架构图与可视化':
    case 'Agent 系统与扩展':
      return 'violet';
    default:
      return 'rose';
  }
}

export const SkillsArchifyPage: React.FC<SkillsArchifyPageProps> = ({
  skills,
  aiApps,
  skillRepos,
  snapshot,
  coreBundleSizeBytes,
  serverBaseUrl,
  onInspectSkill,
}) => {
  const [sourceId, setSourceId] = useState<string>('cc-switch');
  const [query, setQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  // Instant keyboard `/` shortcut without sluggish animation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const matchGroup = (sk: SkillRecord, grp: string) => {
    if (grp === 'all') return true;
    if (grp === 'codex-builtin-all') {
      return sk.sourceGroup === 'codex-system' || sk.sourceGroup === 'codex-openai-plugins';
    }
    return sk.sourceGroup === grp;
  };

  const counts = useMemo(() => {
    const res: Record<string, number> = {};
    for (const pod of SOURCE_PODS) {
      res[pod.id] = skills.filter((s) => matchGroup(s, pod.id)).length;
    }
    return res;
  }, [skills]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((sk) => {
      if (!matchGroup(sk, sourceId)) return false;
      if (q) {
        const hay = `${sk.slug} ${sk.titleZh} ${sk.whatItDoesZh} ${sk.category} ${sk.originApp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [skills, sourceId, query]);

  // Group filtered skills into ordered dashed domain lanes (like screenshot's 01 / 02 / 03 / 04 lanes!)
  const lanes = useMemo(() => {
    const order = [
      '动效与交互',
      'UI 与视觉设计',
      '代码审查与精简',
      '工程研发与调试',
      '架构图与可视化',
      '方案规划与协作',
      'Agent 系统与扩展',
      '文档表格与演示',
      '办公与企微生态',
    ];
    const bucket = new Map<string, SkillRecord[]>();
    for (const sk of filtered) {
      const arr = bucket.get(sk.category) || [];
      arr.push(sk);
      bucket.set(sk.category, arr);
    }
    const sortedKeys = Array.from(bucket.keys()).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return sortedKeys.map((cat, idx) => ({
      num: String(idx + 1).padStart(2, '0'),
      category: cat,
      tone: categoryToTone(cat),
      items: bucket.get(cat)!,
    }));
  }, [filtered]);

  const importCoreCmd = `[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; irm "${serverBaseUrl}/install-skills.ps1" | iex`;

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleCopySingle = async (e: React.MouseEvent, sk: SkillRecord) => {
    e.stopPropagation();
    const appMap = new Map(aiApps.map((a) => [a.id, a]));
    const targets = sk.enabledApps
      .map((id) => appMap.get(id))
      .filter((x): x is AiAppTarget => Boolean(x));
    const cmd = generateSingleSkillPowerShell(
      sk,
      serverBaseUrl,
      targets.length > 0 ? targets : aiApps.filter((a) => a.defaultTarget)
    );
    await handleCopy(cmd, sk.uid);
  };

  return (
    <div>
      {/* Prominent Top Import Action & Source Pod Bar */}
      <div className="action-strip">
        <div className="import-hero-box">
          <button
            type="button"
            className="pill-btn glow-cyan"
            onClick={() => handleCopy(importCoreCmd, 'hero-cmd')}
          >
            <span>▶</span>
            <span>
              {copiedId === 'hero-cmd'
                ? '✓ 已复制！去新电脑 PowerShell 粘贴回车'
                : `一键复制新电脑导入命令 (${counts['cc-switch']} 项常用)`}
            </span>
          </button>

          <a
            href={snapshot.coreBundleUrl}
            download="cc-switch-core-skills.zip"
            className="pill-btn"
            title="下载全部常用核心 Skill 合集压缩包，解压放入 ~/.cc-switch/skills 即可"
          >
            下载合集包 .zip ({formatBytes(coreBundleSizeBytes)})
          </a>

          <div className="cmd-inline-box" title={importCoreCmd}>
            <code>irm "{serverBaseUrl}/install-skills.ps1" | iex</code>
          </div>
        </div>

        <div className="source-pods" role="group" aria-label="Skill 来源分组">
          {SOURCE_PODS.map((pod) => (
            <button
              key={pod.id}
              type="button"
              className="source-pod"
              aria-pressed={sourceId === pod.id}
              onClick={() => setSourceId(pod.id)}
            >
              <span className="pod-num">{pod.num}</span>
              <span>
                {pod.label} · {counts[pod.id] || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Blueprint Grid Stage */}
      <section className="blueprint-stage">
        <div className="stage-toolbar">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }} className="mono">
            当前视图：<strong style={{ color: 'var(--text)' }}>{filtered.length}</strong> 个 Skill ·{' '}
            {lanes.length} 个能力分区（点卡片看 SKILL.md，点「复制」单独装）
          </div>

          <input
            ref={searchRef}
            type="search"
            className="tech-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="按 / 搜索技能名或它是做什么的..."
          />
        </div>

        {lanes.length === 0 ? (
          <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
            没有找到匹配的 Skill，试试切换上方分组或清空搜索词。
          </div>
        ) : (
          lanes.map((lane) => (
            <div key={lane.category} className="tech-lane">
              <div className="lane-header">
                <span>
                  {lane.num} / {lane.category} · {lane.items.length} 项
                </span>
              </div>

              <div className="nodes-grid">
                {lane.items.map((sk) => (
                  <div
                    key={sk.uid}
                    role="button"
                    tabIndex={0}
                    className="tech-node"
                    data-tone={lane.tone}
                    onClick={() => onInspectSkill(sk)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onInspectSkill(sk);
                      }
                    }}
                  >
                    <div className="node-top">
                      <span className="node-slug">{sk.slug}</span>
                      <div className="node-actions">
                        <button
                          type="button"
                          className="mini-act"
                          onClick={(e) => handleCopySingle(e, sk)}
                          title="复制此 Skill 的单条 PowerShell 导入命令"
                        >
                          {copiedId === sk.uid ? '✓ 已复制' : '复制命令'}
                        </button>
                        <a
                          href={sk.zipUrl}
                          download={`${sk.slug}.zip`}
                          className="mini-act"
                          onClick={(e) => e.stopPropagation()}
                          title={`下载 ${sk.slug}.zip`}
                        >
                          ↓
                        </a>
                      </div>
                    </div>

                    <div className="node-title">{sk.titleZh}</div>
                    <div className="node-desc">{sk.whatItDoesZh}</div>

                    <div className="node-foot">
                      <div className="app-tags">
                        {sk.enabledApps.map((a) => (
                          <span key={a} className="app-tag">
                            {APP_SHORT[a] || a}
                          </span>
                        ))}
                        {sk.isCustomImported && (
                          <span
                            className="app-tag"
                            style={{ color: 'var(--cyan)', borderColor: 'var(--cyan-stroke)' }}
                          >
                            新导入
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 10.5, color: 'var(--text-dim)' }} className="mono">
                        {formatBytes(sk.zipSizeBytes)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

        {/* Legend Footer matching Screenshot */}
        <div className="stage-legend">
          <div className="legend-items">
            <strong style={{ color: 'var(--text-secondary)' }}>图例</strong>
            <span className="legend-swatch" style={{ color: 'var(--emerald)' }}>
              <i className="legend-box" /> 动效交互
            </span>
            <span className="legend-swatch" style={{ color: 'var(--cyan)' }}>
              <i className="legend-box" /> UI 视觉
            </span>
            <span className="legend-swatch" style={{ color: 'var(--amber)' }}>
              <i className="legend-box" /> 代码与工程
            </span>
            <span className="legend-swatch" style={{ color: 'var(--violet)' }}>
              <i className="legend-box" /> 架构与系统
            </span>
            <span className="legend-swatch" style={{ color: 'var(--rose)' }}>
              <i className="legend-box" /> 规划与办公
            </span>
          </div>
          <span className="mono">点击任意卡片查看完整 SKILL.md</span>
        </div>
      </section>

      {/* Bottom Two Concise Cards (Matching Screenshot's ● 怎么用这张图 & ● 两个提醒) */}
      <div className="bottom-cards">
        <div className="note-card">
          <h3>
            <span className="pulse-dot" />
            怎么导入到新电脑
          </h3>
          <ul className="note-list">
            <li>
              <strong>最省事一键全装</strong>：点顶部「一键复制新电脑导入命令」，在新电脑打开{' '}
              <code>Windows PowerShell</code> 粘贴回车即可
            </li>
            <li>
              <strong>手动拖入 CC Switch</strong>：点「下载合集包 .zip」，解压放进新电脑{' '}
              <code>~/.cc-switch/skills</code> 目录，打开 CC Switch 勾选即可
            </li>
            <li>
              <strong>只装某一个</strong>：直接点卡片右上角的「复制命令」或 <code>↓</code> 下载单包
            </li>
          </ul>
        </div>

        <div className="note-card">
          <h3>
            <span className="pulse-dot amber" />
            目录与发现仓库备忘
          </h3>
          <ul className="note-list">
            <li>
              <strong>各软件目录</strong>：CC Switch <code>~/.cc-switch/skills</code> · Codex{' '}
              <code>~/.codex/skills</code> · AGY <code>~/.gemini/config/skills</code> · WB{' '}
              <code>~/.workbuddy/skills</code>
            </li>
            <li>
              <strong>已配仓库源</strong>：
              {skillRepos.map((r, idx) => (
                <React.Fragment key={`${r.owner}/${r.name}`}>
                  {idx > 0 && ' · '}
                  <a
                    href={`https://${r.host}/${r.owner}/${r.name}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {r.owner}/{r.name}
                  </a>
                </React.Fragment>
              ))}{' '}
              ·{' '}
              <a href="https://archify.si" target="_blank" rel="noreferrer">
                archify.si
              </a>
            </li>
            <li>
              <strong>新增收录</strong>：点右上角「🔒 + 导入 Skill」输入密码即可直接上传文件夹或{' '}
              <code>.zip</code>，防止外人乱传
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
