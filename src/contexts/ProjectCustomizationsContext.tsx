import React, { createContext, useCallback, useContext, useState } from 'react';

export interface ProjectCustomization {
  title?: string;
  description?: string;
  projectImage?: string;
  microblocksImage?: string;
  updatedAt?: string;
}

type CustomizationsMap = Record<string, ProjectCustomization>;

const STORAGE_KEY = 'qliic-project-customizations-v1';

interface SaveResult {
  ok: boolean;
  error?: 'quota' | 'storage';
}

interface ProjectCustomizationsContextValue {
  customizations: CustomizationsMap;
  getCustomization: (projectId: string) => ProjectCustomization | undefined;
  saveCustomization: (projectId: string, data: ProjectCustomization) => SaveResult;
  resetCustomization: (projectId: string) => void;
}

const ProjectCustomizationsContext = createContext<ProjectCustomizationsContextValue>({
  customizations: {},
  getCustomization: () => undefined,
  saveCustomization: () => ({ ok: true }),
  resetCustomization: () => {},
});

function loadInitialCustomizations(): CustomizationsMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as CustomizationsMap;
    }
  } catch {
    // Ignore malformed storage data
  }
  return {};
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
  const [customizations, setCustomizations] = useState<CustomizationsMap>(
    loadInitialCustomizations
  );

  const getCustomization = useCallback(
    (projectId: string) => customizations[projectId],
    [customizations]
  );

  const saveCustomization = useCallback(
    (projectId: string, data: ProjectCustomization): SaveResult => {
      const cleaned: ProjectCustomization = {};
      const trimmedTitle = data.title?.trim();
      const trimmedDesc = data.description?.trim();
      if (trimmedTitle) cleaned.title = trimmedTitle;
      if (trimmedDesc) cleaned.description = trimmedDesc;
      if (data.projectImage) cleaned.projectImage = data.projectImage;
      if (data.microblocksImage) cleaned.microblocksImage = data.microblocksImage;

      const hasAnyValue = Boolean(
        cleaned.title || cleaned.description || cleaned.projectImage || cleaned.microblocksImage
      );

      const nextMap: CustomizationsMap = { ...customizations };
      if (hasAnyValue) {
        cleaned.updatedAt = new Date().toISOString();
        nextMap[projectId] = cleaned;
      } else {
        delete nextMap[projectId];
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextMap));
        setCustomizations(nextMap);
        return { ok: true };
      } catch (err) {
        const isQuota =
          err instanceof DOMException &&
          (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
        return { ok: false, error: isQuota ? 'quota' : 'storage' };
      }
    },
    [customizations]
  );

  const resetCustomization = useCallback(
    (projectId: string) => {
      const nextMap: CustomizationsMap = { ...customizations };
      delete nextMap[projectId];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextMap));
      } catch {
        // Ignore storage errors on reset
      }
      setCustomizations(nextMap);
    },
    [customizations]
  );

  return (
    <ProjectCustomizationsContext.Provider
      value={{ customizations, getCustomization, saveCustomization, resetCustomization }}
    >
      {children}
    </ProjectCustomizationsContext.Provider>
  );
};

export function useProjectCustomizations() {
  return useContext(ProjectCustomizationsContext);
}
