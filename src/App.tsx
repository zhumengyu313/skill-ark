import React, { useCallback, useEffect, useMemo, useState } from 'react';
import catalogJson from './data/catalog.json';
import { CatalogData, SkillRecord } from './types';
import { getDefaultServerBaseUrl } from './utils/format';
import { BrandTechIcon } from './components/BrandTechIcon';
import { SkillsArchifyPage } from './components/SkillsArchifyPage';
import { DevSetupArchifyPage } from './components/DevSetupArchifyPage';
import { SkillDocModal } from './components/SkillDocModal';
import { ImportSkillModal } from './components/ImportSkillModal';

const catalog = catalogJson as unknown as CatalogData;

type ModulePage = 'skills' | 'devsetup';

export function App() {
  const [page, setPage] = useState<ModulePage>('skills');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('sv-tech-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [inspectingSkill, setInspectingSkill] = useState<SkillRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const [customSkills, setCustomSkills] = useState<SkillRecord[]>([]);
  const [deletedUids, setDeletedUids] = useState<string[]>([]);
  const [coreBundleSize, setCoreBundleSize] = useState<number>(
    catalog.machineSnapshot.coreBundleSizeBytes
  );

  const serverBaseUrl = getDefaultServerBaseUrl();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sv-tech-theme', theme);
  }, [theme]);

  const fetchExtraSkills = useCallback(() => {
    fetch(`./api/skills-extra?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          if (Array.isArray(data.customSkills)) setCustomSkills(data.customSkills);
          if (Array.isArray(data.deletedUids)) setDeletedUids(data.deletedUids);
          if (data.coreBundleSizeBytes) setCoreBundleSize(data.coreBundleSizeBytes);
        }
      })
      .catch(() => {
        // Fallback silently when opened statically offline
      });
  }, []);

  useEffect(() => {
    fetchExtraSkills();
  }, [fetchExtraSkills]);

  const mergedSkills = useMemo(() => {
    const delSet = new Set(deletedUids);
    const customMap = new Map(customSkills.map((s) => [s.uid, s]));
    const baseFiltered = catalog.skills
      .filter((s) => !delSet.has(s.uid) && !customMap.has(s.uid));
    return [...customSkills, ...baseFiltered];
  }, [customSkills, deletedUids]);

  const coreCount = useMemo(
    () => mergedSkills.filter((s) => s.sourceGroup === 'cc-switch').length,
    [mergedSkills]
  );

  return (
    <div className="tech-shell">
      {/* Top Cyber-Blueprint Header */}
      <header className="tech-header">
        <div className="tech-brand">
          <span className="pulse-dot" />
          <BrandTechIcon size={28} />
          <h1 className="tech-title">
            {page === 'skills' ? 'AI Skills 技能矩阵 · 记忆与导入' : 'DevSetup v1.4 · 装机软件清单'}
          </h1>

          {/* Strict 2-Module Separation Switch */}
          <div className="tab-seg" role="tablist" aria-label="功能切换">
            <button
              type="button"
              role="tab"
              aria-selected={page === 'skills'}
              onClick={() => setPage('skills')}
            >
              <span>AI Skills</span>
              <span className="tab-badge">{coreCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={page === 'devsetup'}
              onClick={() => setPage('devsetup')}
            >
              <span>装机软件</span>
              <span className="tab-badge">{catalog.devSetupPackages.length}</span>
            </button>
          </div>
        </div>

        {/* Right Compact Tech Pills */}
        <div className="tech-toolbar">
          {page === 'skills' && (
            <button
              type="button"
              className="pill-btn glow-cyan"
              onClick={() => setImportOpen(true)}
            >
              <span>🔒</span>
              <span>+ 导入新 Skill</span>
            </button>
          )}

          <button
            type="button"
            className="pill-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            <span>{theme === 'dark' ? '🌙 深色' : '☀️ 浅色'}</span>
          </button>
        </div>
      </header>

      <main>
        {page === 'skills' ? (
          <SkillsArchifyPage
            skills={mergedSkills}
            aiApps={catalog.aiApps}
            skillRepos={catalog.skillRepos}
            snapshot={catalog.machineSnapshot}
            coreBundleSizeBytes={coreBundleSize}
            serverBaseUrl={serverBaseUrl}
            onInspectSkill={setInspectingSkill}
          />
        ) : (
          <DevSetupArchifyPage
            packages={catalog.devSetupPackages}
            snapshot={catalog.machineSnapshot}
            serverBaseUrl={serverBaseUrl}
          />
        )}
      </main>

      <SkillDocModal
        skill={inspectingSkill}
        onClose={() => setInspectingSkill(null)}
        onDeleted={() => fetchExtraSkills()}
        aiApps={catalog.aiApps}
        serverBaseUrl={serverBaseUrl}
      />

      <ImportSkillModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => fetchExtraSkills()}
      />
    </div>
  );
}

export default App;
