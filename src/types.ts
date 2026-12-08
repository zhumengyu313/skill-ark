export interface MachineSnapshot {
  ccSwitchVersion: string;
  devSetupVersion: string;
  coreSkillsCount: number;
  totalSkillsCount: number;
  devSetupPackagesCount: number;
  coreBundleUrl: string;
  coreBundleSizeBytes: number;
  devSetupExeUrl: string;
  devSetupExeSizeBytes: number;
  devSetupFullZipUrl: string;
  devSetupFullZipSizeBytes: number;
  devSetupPreviewUrl: string;
  devSetupIconUrl: string;
  totalSkillsZipSizeBytes: number;
}

export interface AiAppTarget {
  id: string;
  name: string;
  shortName: string;
  winPath: string;
  unixPath: string;
  currentCount: number;
  defaultTarget: boolean;
  badgeColor: string;
  description: string;
}

export interface SkillRepo {
  owner: string;
  name: string;
  branch: string;
  enabled: number;
  host: string;
}

export interface SkillRecord {
  uid: string;
  archiveId: string;
  slug: string;
  name: string;
  titleZh: string;
  category: string;
  briefZh?: string;
  whatItDoesZh: string;
  whenToUseZh: string;
  descriptionRaw: string;
  sourceGroup: string;
  sourceLabel: string;
  originApp: string;
  isBuiltin: boolean;
  isPlugin: boolean;
  isCustomImported?: boolean;
  enabledApps: string[];
  fileCount: number;
  rawSizeBytes: number;
  zipSizeBytes: number;
  version: string;
  homepage: string;
  zipUrl: string;
  docUrl: string;
  defaultSelected: boolean;
}

export interface SkillDocPayload {
  uid: string;
  slug: string;
  name: string;
  titleZh: string;
  markdown: string;
  files: { path: string; size: number }[];
  totalFiles: number;
}

export interface DevSetupPackage {
  index: number;
  name: string;
  category: string;
  id: string;
  source: string;
  kind: string;
  url: string;
  note: string;
  interactive: boolean;
  defaultSelected: boolean;
  exeNames: string[];
  detectPaths: string[];
  versionPrefix: string;
  verifiedRepoInfo: string;
  localDetectedStatus: string;
  localDetectedVersion: string;
  wingetCommand: string;
  mutexWith: string;
  isCustom?: boolean;
}

export interface RawDevSetupItem {
  Name: string;
  Category: string;
  Id?: string;
  Source?: string;
  Kind?: string;
  Url?: string;
  Note?: string;
  Interactive?: boolean;
  Selected: boolean;
  DetectName?: string;
  VersionPrefix?: string;
  ExeNames?: string[];
  DetectPaths?: string[];
}

export interface CatalogData {
  generatedAt: string;
  machineSnapshot: MachineSnapshot;
  aiApps: AiAppTarget[];
  skillRepos: SkillRepo[];
  skills: SkillRecord[];
  devSetupPackages: DevSetupPackage[];
  devSetupRawJson: RawDevSetupItem[];
  devSetupReadme: string;
}

export type SkillSyncStrategy = 'mirror-original' | 'broadcast-selected';
export type SkillLinkMode = 'junction-auto' | 'copy-only';
export type SoftwareInstallMode = 'devsetup-gui' | 'winget-cli' | 'skills-only';
