import React, { useRef, useState } from 'react';
import JSZip from 'jszip';
import { SkillRecord } from '../types';

interface ImportSkillModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (newSkill: SkillRecord) => void;
}

const CATEGORIES = [
  '动效与交互',
  'UI 与视觉设计',
  '架构图与可视化',
  '代码审查与精简',
  '工程研发与调试',
  '方案规划与协作',
  '文档表格与演示',
  '办公与企微生态',
  'Agent 系统与扩展',
];

function extractFrontmatterHints(md: string): { name?: string; desc?: string } {
  if (!md.startsWith('---')) return {};
  const parts = md.split('---');
  if (parts.length < 3) return {};
  const fm = parts[1];
  const nameMatch = fm.match(/^name\s*:\s*(.+)$/m);
  const zhMatch = fm.match(/^description_zh\s*:\s*(.+)$/m);
  const descMatch = fm.match(/^description\s*:\s*([^|>].+)$/m);
  return {
    name: nameMatch?.[1]?.trim().replace(/^["']|["']$/g, ''),
    desc: (zhMatch?.[1] || descMatch?.[1] || '').trim().replace(/^["']|["']$/g, ''),
  };
}

export const ImportSkillModal: React.FC<ImportSkillModalProps> = ({
  open,
  onClose,
  onImported,
}) => {
  const [mode, setMode] = useState<'zip' | 'folder' | 'markdown'>('zip');
  const [slug, setSlug] = useState('');
  const [titleZh, setTitleZh] = useState('');
  const [whatItDoesZh, setWhatItDoesZh] = useState('');
  const [whenToUseZh, setWhenToUseZh] = useState('');
  const [category, setCategory] = useState(CATEGORIES[4]);
  const [apps, setApps] = useState<string[]>(['codex', 'agy', 'workbuddy']);
  const [rawMarkdown, setRawMarkdown] = useState('');
  const [preparedZipB64, setPreparedZipB64] = useState<string>('');
  const [pickedLabel, setPickedLabel] = useState<string>('');

  const [password, setPassword] = useState<string>(
    () => sessionStorage.getItem('sv-import-pwd') || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const toggleApp = (id: string) => {
    setApps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleZipPicked = async (file: File) => {
    setErrorMsg(null);
    try {
      const buf = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(buf);
      const files = Object.keys(zip.files).filter((k) => !zip.files[k].dir);
      const mdKey = files.find((k) => k.toLowerCase().endsWith('skill.md'));
      const guessSlug = file.name.replace(/\.zip$/i, '').replace(/[^A-Za-z0-9._-]/g, '-');
      if (mdKey) {
        const mdText = await zip.files[mdKey].async('string');
        const hints = extractFrontmatterHints(mdText);
        if (!slug) setSlug(hints.name || guessSlug);
        if (!whatItDoesZh && hints.desc) setWhatItDoesZh(hints.desc);
      } else if (!slug) {
        setSlug(guessSlug);
      }
      const b64 = await zip.generateAsync({ type: 'base64' });
      setPreparedZipB64(b64);
      setPickedLabel(`已加载 ${file.name}（共 ${files.length} 个文件）`);
    } catch {
      setErrorMsg('无法解析该 ZIP 文件，请确认格式正确');
    }
  };

  const handleFolderPicked = async (fileList: FileList) => {
    setErrorMsg(null);
    if (!fileList.length) return;
    const zip = new JSZip();
    let folderSlug = '';
    let foundMd = '';

    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      const parts = rel.split('/');
      if (!folderSlug && parts.length > 1) {
        folderSlug = parts[0].replace(/[^A-Za-z0-9._-]/g, '-');
      }
      const innerPath = parts.length > 1 ? parts.slice(1).join('/') : rel;
      zip.file(innerPath, await f.arrayBuffer());
      if (innerPath.toLowerCase() === 'skill.md') {
        foundMd = await f.text();
      }
    }

    if (foundMd) {
      const hints = extractFrontmatterHints(foundMd);
      if (!slug) setSlug(hints.name || folderSlug);
      if (!whatItDoesZh && hints.desc) setWhatItDoesZh(hints.desc);
    } else if (!slug && folderSlug) {
      setSlug(folderSlug);
    }

    const b64 = await zip.generateAsync({ type: 'base64' });
    setPreparedZipB64(b64);
    setPickedLabel(`已打包文件夹 ${folderSlug || ''}（共 ${fileList.length} 个文件）`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!password.trim()) {
      setErrorMsg('请输入导入验证密码');
      return;
    }
    if (!slug.trim()) {
      setErrorMsg('请填写 Skill 英文标识 (如 my-skill)');
      return;
    }

    let finalZipB64 = preparedZipB64;
    if (mode === 'markdown') {
      if (!rawMarkdown.trim()) {
        setErrorMsg('请粘贴 SKILL.md 内容');
        return;
      }
      const z = new JSZip();
      z.file('SKILL.md', rawMarkdown);
      finalZipB64 = await z.generateAsync({ type: 'base64' });
    } else if (!finalZipB64) {
      setErrorMsg('请先选择要导入的 .zip 压缩包或本地文件夹');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('./api/import-skill', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-import-password': password.trim(),
        },
        body: JSON.stringify({
          slug: slug.trim(),
          titleZh: titleZh.trim() || slug.trim(),
          whatItDoesZh: whatItDoesZh.trim() || `${titleZh.trim() || slug.trim()} 自定义技能`,
          whenToUseZh: whenToUseZh.trim(),
          category,
          enabledApps: apps,
          zipBase64: finalZipB64,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setErrorMsg(data.error || `导入失败 (HTTP ${resp.status})`);
        return;
      }
      sessionStorage.setItem('sv-import-pwd', password.trim());
      onImported(data.skill as SkillRecord);
      onClose();
    } catch {
      setErrorMsg('请求服务器接口失败，请确认线上服务正常运行');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="tech-backdrop" onClick={onClose}>
      <div className="tech-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="导入新 Skill">
        <header className="tech-modal-head">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="pulse-dot" />
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>导入新 Skill 到线上库（密码保护）</h2>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              导入成功后自动合入线上合集包，新电脑运行一键命令时会一并安装。
            </p>
          </div>
          <button type="button" className="pill-btn" onClick={onClose}>
            关闭
          </button>
        </header>

        <form className="tech-modal-body" onSubmit={handleSubmit}>
          {/* Mode Switch */}
          <div className="tab-seg" style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              aria-selected={mode === 'zip'}
              onClick={() => setMode('zip')}
            >
              1. 上传 .zip 包
            </button>
            <button
              type="button"
              aria-selected={mode === 'folder'}
              onClick={() => setMode('folder')}
            >
              2. 选择本地文件夹
            </button>
            <button
              type="button"
              aria-selected={mode === 'markdown'}
              onClick={() => setMode('markdown')}
            >
              3. 直接粘贴 SKILL.md
            </button>
          </div>

          {mode === 'zip' && (
            <div
              className="drop-zone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleZipPicked(f);
              }}
            >
              <input
                ref={zipInputRef}
                type="file"
                accept=".zip"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleZipPicked(f);
                }}
              />
              <button
                type="button"
                className="pill-btn glow-cyan"
                onClick={() => zipInputRef.current?.click()}
              >
                选择或拖入 Skill .zip 压缩包
              </button>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {pickedLabel || '自动识别压缩包内的 SKILL.md 并规范目录结构'}
              </span>
            </div>
          )}

          {mode === 'folder' && (
            <div className="drop-zone">
              <input
                ref={folderInputRef}
                type="file"
                hidden
                {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
                onChange={(e) => {
                  if (e.target.files) handleFolderPicked(e.target.files);
                }}
              />
              <button
                type="button"
                className="pill-btn glow-cyan"
                onClick={() => folderInputRef.current?.click()}
              >
                选择电脑上的 Skill 文件夹（如 ~/.cc-switch/skills/xxx）
              </button>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {pickedLabel || '无需手动压缩，浏览器自动打包整个目录上传'}
              </span>
            </div>
          )}

          {mode === 'markdown' && (
            <div className="form-field full">
              <label>粘贴 SKILL.md 内容</label>
              <textarea
                rows={6}
                className="tech-textarea mono"
                placeholder="---\nname: my-skill\ndescription: ...\n---\n# 技能指令内容..."
                value={rawMarkdown}
                onChange={(e) => {
                  const val = e.target.value;
                  setRawMarkdown(val);
                  const hints = extractFrontmatterHints(val);
                  if (!slug && hints.name) setSlug(hints.name);
                  if (!whatItDoesZh && hints.desc) setWhatItDoesZh(hints.desc);
                }}
              />
            </div>
          )}

          <div className="form-grid">
            <div className="form-field">
              <label>英文目录标识 (slug) *</label>
              <input
                required
                className="tech-input mono"
                placeholder="如: my-awesome-skill"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label>中文简称 *</label>
              <input
                required
                className="tech-input"
                placeholder="如: 接口自动化契约校验"
                value={titleZh}
                onChange={(e) => setTitleZh(e.target.value)}
              />
            </div>

            <div className="form-field full">
              <label>这个 Skill 是做什么的（一句话直白说明）*</label>
              <input
                required
                className="tech-input"
                placeholder="如: 自动对比前后端 OpenAPI 定义并标注字段不一致处"
                value={whatItDoesZh}
                onChange={(e) => setWhatItDoesZh(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label>所属功能分类</label>
              <select
                className="tech-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>新电脑默认同步到哪些软件</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4 }}>
                {[
                  { id: 'codex', label: 'Codex' },
                  { id: 'agy', label: 'Antigravity' },
                  { id: 'workbuddy', label: 'WorkBuddy' },
                  { id: 'claude', label: 'Claude' },
                ].map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="mini-act"
                    style={{
                      height: 28,
                      padding: '0 10px',
                      borderColor: apps.includes(a.id) ? 'var(--cyan)' : undefined,
                      color: apps.includes(a.id) ? 'var(--cyan)' : undefined,
                    }}
                    onClick={() => toggleApp(a.id)}
                  >
                    {apps.includes(a.id) ? '✓ ' : ''}
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field full">
              <label>🔒 管理员导入验证密码 *（防止他人乱传）</label>
              <input
                required
                type="password"
                className="tech-input"
                placeholder="输入你的管理员验证密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                background: 'var(--rose-fill)',
                border: '1px solid var(--rose-stroke)',
                color: 'var(--rose)',
                fontSize: 12.5,
              }}
            >
              {errorMsg}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
            <button type="button" className="pill-btn" onClick={onClose}>
              取消
            </button>
            <button type="submit" disabled={submitting} className="pill-btn glow-cyan">
              {submitting ? '正在校验并上传...' : '验证密码并确认导入'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
