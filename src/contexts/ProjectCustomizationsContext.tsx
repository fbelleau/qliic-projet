import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PROJECTS } from '../data/projects';
import {
  downloadProjectDataBundle,
  fetchGitHubProjectBundle,
  MontageStep,
  parseProjectDataBundle,
  ProjectCustomization,
  ProjectDataBundle,
  sanitizeMontageSteps,
  sanitizeProjectCustomization,
  sanitizeWiringTable,
  saveProjectBundleToWorkspace,
  WiringTableData,
} from '../lib/projectBundle';

export type { MontageStep, ProjectCustomization, ProjectDataBundle, WiringTableData };

type CustomizationsMap = Record<string, ProjectCustomization>;
type StepsMap = Record<string, MontageStep[]>;
type WiringTableMap = Record<string, WiringTableData>;
type BundlesMap = Record<string, ProjectDataBundle>;

const PROJECT_STORAGE_KEY = 'qliic-project-customizations-v1';
const stepsStorageKeyFor = (projectId: string) => `microblocks_montage_steps_v2_${projectId}`;
const wiringStorageKeyFor = (projectId: string) => `microblocks_wiring_table_v1_${projectId}`;

interface SaveResult {
  ok: boolean;
  error?: 'quota' | 'storage' | 'invalid';
}

interface ExportResult {
  fileName: string;
  savedToWorkspace: boolean;
  workspacePath?: string;
}

interface ProjectCustomizationsContextValue {
  customizations: CustomizationsMap;
  getCustomization: (projectId: string) => ProjectCustomization | undefined;
  saveCustomization: (projectId: string, data: ProjectCustomization) => SaveResult;
  resetCustomization: (projectId: string) => void;
  getSteps: (projectId: string) => MontageStep[] | undefined;
  hasCustomSteps: (projectId: string) => boolean;
  saveSteps: (projectId: string, steps: MontageStep[]) => SaveResult;
  resetSteps: (projectId: string) => void;
  getWiringTable: (projectId: string) => WiringTableData | undefined;
  hasCustomWiringTable: (projectId: string) => boolean;
  saveWiringTable: (projectId: string, table: WiringTableData) => SaveResult;
  resetWiringTable: (projectId: string) => void;
  exportProjectJson: (projectId: string) => Promise<ExportResult>;
  importProjectJson: (projectId: string, rawData: unknown) => SaveResult;
}

const ProjectCustomizationsContext = createContext<ProjectCustomizationsContextValue>({
  customizations: {},
  getCustomization: () => undefined,
  saveCustomization: () => ({ ok: true }),
  resetCustomization: () => {},
  getSteps: () => undefined,
  hasCustomSteps: () => false,
  saveSteps: () => ({ ok: true }),
  resetSteps: () => {},
  getWiringTable: () => undefined,
  hasCustomWiringTable: () => false,
  saveWiringTable: () => ({ ok: true }),
  resetWiringTable: () => {},
  exportProjectJson: async (projectId) => ({
    fileName: `${projectId}.json`,
    savedToWorkspace: false,
  }),
  importProjectJson: () => ({ ok: true }),
});

function loadInitialCustomizations(): CustomizationsMap {
  try {
    const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const cleaned: CustomizationsMap = {};
      Object.entries(parsed as Record<string, unknown>).forEach(([key, val]) => {
        const sanitized = sanitizeProjectCustomization(val);
        if (sanitized) cleaned[key] = sanitized;
      });
      if (cleaned['qliic-base'] && !cleaned['qliic-led']) {
        cleaned['qliic-led'] = cleaned['qliic-base'];
      }
      return cleaned;
    }
  } catch {
    // Ignore malformed storage data
  }
  return {};
}

function loadInitialStepsMap(): StepsMap {
  const result: StepsMap = {};
  for (const proj of PROJECTS) {
    try {
      const raw =
        window.localStorage.getItem(stepsStorageKeyFor(proj.id)) ??
        (proj.id === 'qliic-led'
          ? window.localStorage.getItem(stepsStorageKeyFor('qliic-base'))
          : null);
      if (!raw) continue;
      const sanitized = sanitizeMontageSteps(JSON.parse(raw));
      if (sanitized) result[proj.id] = sanitized;
    } catch {
      // Ignore malformed storage data
    }
  }
  return result;
}

function loadInitialWiringTablesMap(): WiringTableMap {
  const result: WiringTableMap = {};
  for (const proj of PROJECTS) {
    try {
      const raw =
        window.localStorage.getItem(wiringStorageKeyFor(proj.id)) ??
        (proj.id === 'qliic-led'
          ? window.localStorage.getItem(wiringStorageKeyFor('qliic-base'))
          : null);
      if (!raw) continue;
      const sanitized = sanitizeWiringTable(JSON.parse(raw));
      if (sanitized) result[proj.id] = sanitized;
    } catch {
      // Ignore malformed storage data
    }
  }
  return result;
}

function isQuotaError(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

export async function processImportedImageFile(
  file: File,
  options: { maxWidth: number; quality: number; preferPng?: boolean }
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_TYPE');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('READ_FAILED'));
      }
    };
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(file);
  });

  // Load into an HTMLImageElement to downscale very large images for localStorage safety
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('DECODE_FAILED'));
    image.src = rawDataUrl;
  });

  const scale = img.naturalWidth > options.maxWidth ? options.maxWidth / img.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  // If image is already compact (< 350 KB) and doesn't need resizing, preserve original
  if (scale === 1 && rawDataUrl.length < 480_000) {
    return rawDataUrl;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  if (options.preferPng) {
    const webp = canvas.toDataURL('image/webp', options.quality);
    if (webp.startsWith('data:image/webp') && webp.length < 900_000) {
      return webp;
    }
    const png = canvas.toDataURL('image/png');
    if (png.length < 900_000) {
      return png;
    }
  }

  const jpeg = canvas.toDataURL('image/jpeg', options.quality);
  return jpeg;
}

export const ProjectCustomizationsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [githubBundles, setGithubBundles] = useState<BundlesMap>({});
  const [localCustomizations, setLocalCustomizations] = useState<CustomizationsMap>(
    loadInitialCustomizations
  );
  const [localSteps, setLocalSteps] = useState<StepsMap>(loadInitialStepsMap);
  const [localWiringTables, setLocalWiringTables] = useState<WiringTableMap>(
    loadInitialWiringTablesMap
  );

  // Automatically load per-project JSON files committed in public/projects/<projectId>.json
  useEffect(() => {
    let cancelled = false;

    const loadAllBundles = async () => {
      const entries = await Promise.all(
        PROJECTS.map(async (proj) => {
          const bundle = await fetchGitHubProjectBundle(proj.id);
          return [proj.id, bundle] as const;
        })
      );

      if (cancelled) return;
      const loaded: BundlesMap = {};
      for (const [id, bundle] of entries) {
        if (bundle && (bundle.project || bundle.wiringTable || bundle.steps)) {
          loaded[id] = bundle;
        }
      }
      setGithubBundles(loaded);
    };

    void loadAllBundles();
    return () => {
      cancelled = true;
    };
  }, []);

  const getCustomization = useCallback(
    (projectId: string): ProjectCustomization | undefined => {
      const remote = githubBundles[projectId]?.project;
      const local = localCustomizations[projectId];
      if (!remote && !local) return undefined;
      if (!remote) return local;
      if (!local) return remote;
      return {
        ...remote,
        ...local,
      };
    },
    [githubBundles, localCustomizations]
  );

  const saveCustomization = useCallback(
    (projectId: string, data: ProjectCustomization): SaveResult => {
      const cleaned = sanitizeProjectCustomization(data);
      const nextMap: CustomizationsMap = { ...localCustomizations };

      if (cleaned) {
        cleaned.updatedAt = new Date().toISOString();
        nextMap[projectId] = cleaned;
      } else {
        delete nextMap[projectId];
      }

      try {
        window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(nextMap));
        setLocalCustomizations(nextMap);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: isQuotaError(err) ? 'quota' : 'storage' };
      }
    },
    [localCustomizations]
  );

  const resetCustomization = useCallback(
    (projectId: string) => {
      const nextMap: CustomizationsMap = { ...localCustomizations };
      delete nextMap[projectId];
      try {
        window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(nextMap));
      } catch {
        // Ignore storage errors on reset
      }
      setLocalCustomizations(nextMap);
    },
    [localCustomizations]
  );

  const getSteps = useCallback(
    (projectId: string): MontageStep[] | undefined => {
      return localSteps[projectId] ?? githubBundles[projectId]?.steps;
    },
    [githubBundles, localSteps]
  );

  const hasCustomSteps = useCallback(
    (projectId: string): boolean => Boolean(localSteps[projectId]),
    [localSteps]
  );

  const saveSteps = useCallback((projectId: string, steps: MontageStep[]): SaveResult => {
    try {
      window.localStorage.setItem(stepsStorageKeyFor(projectId), JSON.stringify(steps));
      setLocalSteps((prev) => ({ ...prev, [projectId]: steps }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: isQuotaError(err) ? 'quota' : 'storage' };
    }
  }, []);

  const resetSteps = useCallback((projectId: string) => {
    try {
      window.localStorage.removeItem(stepsStorageKeyFor(projectId));
    } catch {
      // Ignore storage errors
    }
    setLocalSteps((prev) => {
      const next = { ...prev };
      delete next[projectId];
      return next;
    });
  }, []);

  const getWiringTable = useCallback(
    (projectId: string): WiringTableData | undefined => {
      return localWiringTables[projectId] ?? githubBundles[projectId]?.wiringTable;
    },
    [githubBundles, localWiringTables]
  );

  const hasCustomWiringTable = useCallback(
    (projectId: string): boolean => Boolean(localWiringTables[projectId]),
    [localWiringTables]
  );

  const saveWiringTable = useCallback((projectId: string, table: WiringTableData): SaveResult => {
    try {
      window.localStorage.setItem(wiringStorageKeyFor(projectId), JSON.stringify(table));
      setLocalWiringTables((prev) => ({ ...prev, [projectId]: table }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: isQuotaError(err) ? 'quota' : 'storage' };
    }
  }, []);

  const resetWiringTable = useCallback((projectId: string) => {
    try {
      window.localStorage.removeItem(wiringStorageKeyFor(projectId));
    } catch {
      // Ignore storage errors
    }
    setLocalWiringTables((prev) => {
      const next = { ...prev };
      delete next[projectId];
      return next;
    });
  }, []);

  const exportProjectJson = useCallback(
    async (projectId: string): Promise<ExportResult> => {
      const bundle: ProjectDataBundle = {
        version: 1,
        projectId,
        exportedAt: new Date().toISOString(),
        project: getCustomization(projectId),
        wiringTable: getWiringTable(projectId),
        steps: getSteps(projectId),
      };

      const fileName = downloadProjectDataBundle(bundle);
      const workspaceRes = await saveProjectBundleToWorkspace(bundle);
      if (workspaceRes.savedToWorkspace) {
        setGithubBundles((prev) => ({ ...prev, [projectId]: bundle }));
      }
      return {
        fileName,
        savedToWorkspace: workspaceRes.savedToWorkspace,
        workspacePath: workspaceRes.workspacePath,
      };
    },
    [getCustomization, getSteps, getWiringTable]
  );

  const importProjectJson = useCallback(
    (projectId: string, rawData: unknown): SaveResult => {
      const parsed = parseProjectDataBundle(rawData, projectId);
      if (!parsed) {
        return { ok: false, error: 'invalid' };
      }

      if (parsed.project) {
        const res = saveCustomization(projectId, parsed.project);
        if (!res.ok) return res;
      } else {
        resetCustomization(projectId);
      }

      if (parsed.wiringTable) {
        const res = saveWiringTable(projectId, parsed.wiringTable);
        if (!res.ok) return res;
      } else {
        resetWiringTable(projectId);
      }

      if (parsed.steps) {
        const res = saveSteps(projectId, parsed.steps);
        if (!res.ok) return res;
      } else {
        resetSteps(projectId);
      }

      return { ok: true };
    },
    [
      resetCustomization,
      resetSteps,
      resetWiringTable,
      saveCustomization,
      saveSteps,
      saveWiringTable,
    ]
  );

  const effectiveCustomizations: CustomizationsMap = {};
  for (const proj of PROJECTS) {
    const merged = getCustomization(proj.id);
    if (merged) effectiveCustomizations[proj.id] = merged;
  }

  return (
    <ProjectCustomizationsContext.Provider
      value={{
        customizations: effectiveCustomizations,
        getCustomization,
        saveCustomization,
        resetCustomization,
        getSteps,
        hasCustomSteps,
        saveSteps,
        resetSteps,
        getWiringTable,
        hasCustomWiringTable,
        saveWiringTable,
        resetWiringTable,
        exportProjectJson,
        importProjectJson,
      }}
    >
      {children}
    </ProjectCustomizationsContext.Provider>
  );
};

export function useProjectCustomizations() {
  return useContext(ProjectCustomizationsContext);
}
