import React, { useEffect, useState } from 'react';
import { AiAppTarget, SkillDocPayload, SkillRecord } from '../types';
import { copyTextToClipboard, formatBytes } from '../utils/format';
import { generateSingleSkillPowerShell } from '../utils/scriptGenerator';

interface SkillDocModalProps {
  skill: SkillRecord | null;
  onClose: () => void;
  onDeleted?: (uid: string) => void;
  aiApps: AiAppTarget[];
  serverBaseUrl: string;
}

export const SkillDocModal: React.FC<SkillDocModalProps> = ({
  skill,
  onClose,
  onDeleted,
  aiApps,
  serverBaseUrl,
}) => {
  const [docData, setDocData] = useState<SkillDocPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'md' | 'files'>('md');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!skill) {
      setDocData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setTab('md');
    fetch(`${skill.docUrl}?t=${Date.now()}`)
      .then((r) => r.json())
      .then((d: SkillDocPayload) => {
        if (!cancelled) {
          setDocData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [skill]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (skill) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skill, onClose]);

  if (!skill) return null;

  const appMap = new Map(aiApps.map((a) => [a.id, a]));
  const targets = skill.enabledApps
    .map((id) => appMap.get(id))
    .filter((x): x is AiAppTarget => Boolean(x));

  const singleCmd = generateSingleSkillPowerShell(
    skill,
    serverBaseUrl,
    targets.length > 0 ? targets : aiApps.filter((a) => a.defaultTarget)
  );

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const handleDeleteCustom = async () => {
    const savedPwd = sessionStorage.getItem('sv-import-pwd') || '';
    const pwd = window.prompt('请输入管理员密码确认移除该导入的 Skill：', savedPwd);
    if (!pwd) return;
    setDeleting(true);
    try {
      const resp = await fetch('./api/delete-skill', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-import-password': pwd.trim(),
        },
        body: JSON.stringify({ uid: skill.uid, slug: skill.slug }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        alert(data.error || '密码错误，删除失败');
        return;
      }
      sessionStorage.setItem('sv-import-pwd', pwd.trim());
      onDeleted?.(skill.uid);
      onClose();
    } catch {
      alert('请求服务器删除接口失败');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="tech-backdrop" onClick={onClose}>
      <div
        className="tech-modal"
        role="dialog"
        aria-label={skill.slug}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="tech-modal-head">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <code
                style={{
                  padding: '2px 7px',
                  borderRadius: 5,
                  background: 'var(--cyan-fill)',
                  color: 'var(--cyan)',
                  border: '1px solid var(--cyan-stroke)',
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                {skill.slug}
              </code>
              <span className="app-tag">{skill.category}</span>
              <span className="app-tag">{skill.sourceLabel}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }} className="mono">
                {skill.fileCount} 文件 · {formatBytes(skill.zipSizeBytes)}
              </span>
            </div>
            <h2 style={{ marginTop: 7, fontSize: 17, fontWeight: 700 }}>{skill.titleZh}</h2>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
            {skill.isCustomImported && (
              <button
                type="button"
                disabled={deleting}
                className="pill-btn"
                style={{ borderColor: 'var(--rose-stroke)', color: 'var(--rose)' }}
                onClick={handleDeleteCustom}
              >
                移除
              </button>
            )}
            <a href={skill.zipUrl} download={`${skill.slug}.zip`} className="pill-btn glow-cyan">
              下载 .zip
            </a>
            <button type="button" className="pill-btn" onClick={onClose}>
              关闭
            </button>
          </div>
        </header>

        <div className="tech-modal-body">
          {/* Core Purpose */}
          <div
            style={{
              padding: '12px 15px',
              borderRadius: 10,
              background: 'var(--cyan-fill)',
              border: '1px solid var(--cyan-stroke)',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--cyan)', marginBottom: 4 }}>
              它是做什么的
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text)' }}>
              {skill.whatItDoesZh}
            </p>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>
              <strong style={{ color: 'var(--text-secondary)' }}>何时用：</strong>
              {skill.whenToUseZh}
            </p>
          </div>

          {/* Single Skill Import Command */}
          <div className="code-box">
            <div className="code-box-head">
              <span>单独导入 {skill.slug} 到新电脑 (PowerShell)</span>
              <button
                type="button"
                className="mini-act"
                onClick={() => handleCopy(singleCmd, 'cmd')}
              >
                {copiedKey === 'cmd' ? '✓ 已复制' : '复制命令'}
              </button>
            </div>
            <pre>
              <code>{singleCmd}</code>
            </pre>
          </div>

          {/* SKILL.md / File List */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <div className="tab-seg">
                <button
                  type="button"
                  aria-selected={tab === 'md'}
                  onClick={() => setTab('md')}
                >
                  SKILL.md 原文
                </button>
                <button
                  type="button"
                  aria-selected={tab === 'files'}
                  onClick={() => setTab('files')}
                >
                  目录文件 ({skill.fileCount})
                </button>
              </div>

              {tab === 'md' && docData?.markdown && (
                <button
                  type="button"
                  className="mini-act"
                  onClick={() => handleCopy(docData.markdown, 'md')}
                >
                  {copiedKey === 'md' ? '✓ 已复制全文' : '复制全文'}
                </button>
              )}
            </div>

            {tab === 'md' ? (
              <div className="code-box">
                <pre style={{ maxHeight: 340, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  <code>
                    {loading
                      ? '正在加载...'
                      : docData?.markdown || skill.descriptionRaw || '暂无内容'}
                  </code>
                </pre>
              </div>
            ) : (
              <div className="code-box" style={{ maxHeight: 340, overflowY: 'auto' }}>
                {(docData?.files || []).map((f) => (
                  <div
                    key={f.path}
                    className="mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '7px 13px',
                      fontSize: 12,
                      borderBottom: '1px solid var(--panel-border)',
                    }}
                  >
                    <span>
                      {skill.slug}/{f.path}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>{formatBytes(f.size)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
