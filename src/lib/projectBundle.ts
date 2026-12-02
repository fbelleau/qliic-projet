export interface ProjectCustomization {
  title?: string;
  description?: string;
  projectImage?: string;
  microblocksImage?: string;
  updatedAt?: string;
}

export interface WiringTableRow {
  id: string;
  col1: string;
  col2: string;
  col3: string;
}

export interface WiringTableData {
  headers: [string, string, string];
  rows: WiringTableRow[];
}

export interface MontageStep {
  id: string;
  title: string;
  description: string;
  blocksImage?: string;
}

export interface ProjectDataBundle {
  version: 1;
  projectId: string;
  exportedAt?: string;
  project?: ProjectCustomization;
  wiringTable?: WiringTableData;
  steps?: MontageStep[];
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizeImageSrc(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    // Allow clean relative asset paths without protocol or traversal
    if (/^[a-zA-Z0-9._/-]+$/.test(trimmed) && !trimmed.includes('..') && !trimmed.startsWith('//')) {
      return trimmed;
    }
  }
  return undefined;
}

export function sanitizeProjectCustomization(raw: unknown): ProjectCustomization | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const cleaned: ProjectCustomization = {};

  if (typeof obj.title === 'string' && obj.title.trim()) {
    cleaned.title = obj.title.trim();
  }
  if (typeof obj.description === 'string' && obj.description.trim()) {
    cleaned.description = obj.description.trim();
  }
  const projectImage = sanitizeImageSrc(obj.projectImage);
  if (projectImage) {
    cleaned.projectImage = projectImage;
  }
  const microblocksImage = sanitizeImageSrc(obj.microblocksImage);
  if (microblocksImage) {
    cleaned.microblocksImage = microblocksImage;
  }
  if (typeof obj.updatedAt === 'string' && obj.updatedAt.trim()) {
    cleaned.updatedAt = obj.updatedAt.trim();
  }

  if (
    !cleaned.title &&
    !cleaned.description &&
    !cleaned.projectImage &&
    !cleaned.microblocksImage
  ) {
    return undefined;
  }

  return cleaned;
}

export function sanitizeWiringTable(raw: unknown): WiringTableData | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.headers) || obj.headers.length !== 3) return undefined;
  if (!Array.isArray(obj.rows) || obj.rows.length === 0) return undefined;

  const headers: [string, string, string] = [
    String(obj.headers[0] ?? ''),
    String(obj.headers[1] ?? ''),
    String(obj.headers[2] ?? ''),
  ];

  const rows: WiringTableRow[] = obj.rows
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `row-${idx + 1}`,
      col1: String(item.col1 ?? ''),
      col2: String(item.col2 ?? ''),
      col3: String(item.col3 ?? ''),
    }));

  if (rows.length === 0) return undefined;
  return { headers, rows };
}

export function sanitizeMontageSteps(raw: unknown): MontageStep[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const steps: MontageStep[] = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `step-${idx + 1}`,
      title: typeof item.title === 'string' ? item.title : '',
      description: typeof item.description === 'string' ? item.description : '',
      blocksImage: sanitizeImageSrc(item.blocksImage),
    }));

  return steps.length > 0 ? steps : undefined;
}

export function parseProjectDataBundle(
  raw: unknown,
  fallbackProjectId: string
): ProjectDataBundle | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const projectId =
    typeof obj.projectId === 'string' && obj.projectId.trim()
      ? obj.projectId.trim()
      : fallbackProjectId;

  const project = sanitizeProjectCustomization(obj.project);
  const wiringTable = sanitizeWiringTable(obj.wiringTable);
  const steps = sanitizeMontageSteps(obj.steps);

  return {
    version: 1,
    projectId,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
    project,
    wiringTable,
    steps,
  };
}

export async function fetchGitHubProjectBundle(
  projectId: string
): Promise<ProjectDataBundle | null> {
  const baseUrl = import.meta.env.BASE_URL || './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const url = `${normalizedBase}projets/${encodeURIComponent(projectId)}.json`;

  try {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
      // Guard against SPA fallback returning index.html
      const text = await response.text();
      if (!text.trim().startsWith('{')) return null;
      return parseProjectDataBundle(JSON.parse(text), projectId);
    }
    const data: unknown = await response.json();
    return parseProjectDataBundle(data, projectId);
  } catch {
    return null;
  }
}

export async function saveProjectBundleToWorkspace(
  bundle: ProjectDataBundle
): Promise<{ savedToWorkspace: boolean; workspacePath?: string }> {
  try {
    const response = await fetch(`/api/projets/${encodeURIComponent(bundle.projectId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'QliiC-Export',
      },
      body: JSON.stringify(bundle),
    });
    if (!response.ok) {
      return { savedToWorkspace: false };
    }
    const data = (await response.json()) as { ok?: boolean; path?: string };
    return {
      savedToWorkspace: Boolean(data.ok),
      workspacePath: data.path,
    };
  } catch {
    // Expected when hosted statically on GitHub Pages (no write API)
    return { savedToWorkspace: false };
  }
}

export function downloadProjectDataBundle(bundle: ProjectDataBundle): string {
  const fileName = `${bundle.projectId}.json`;
  const jsonText = JSON.stringify(
    {
      version: 1,
      projectId: bundle.projectId,
      exportedAt: new Date().toISOString(),
      ...(bundle.project ? { project: bundle.project } : {}),
      ...(bundle.wiringTable ? { wiringTable: bundle.wiringTable } : {}),
      ...(bundle.steps ? { steps: bundle.steps } : {}),
    },
    null,
    2
  );

  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return fileName;
}

export function saveAndDownloadUbpScript(
  projectId: string,
  fileName: string,
  source: string
): void {
  const blob = new Blob([source], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  void fetch(`/api/scripts/${encodeURIComponent(projectId)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'QliiC-Export',
    },
    body: JSON.stringify({ source }),
  }).catch(() => {
    // Ignore on static hosting (GitHub Pages)
  });
}
