import { useCallback, useEffect, useMemo, useState } from 'react';
import { LanguageProvider } from './contexts/LanguageContext';
import { ProjectCustomizationsProvider } from './contexts/ProjectCustomizationsContext';
import { PROJECTS } from './data/projects';
import { ProjectSelectorPage } from './components/ProjectSelectorPage';
import { DhtOledWorkspace } from './components/DhtOledWorkspace';
import { NoelWorkspace } from './components/NoelWorkspace';
import { QliicBaseWorkspace } from './components/QliicBaseWorkspace';
import { PlannedProjectView } from './components/PlannedProjectView';

const VALID_PROJECT_IDS = new Set(PROJECTS.map((project) => project.id));

function parseProjectIdFromHash(hash: string): string | null | undefined {
  if (!hash || hash === '#' || hash === '#/') {
    return null;
  }
  if (!hash.startsWith('#/')) {
    // In-page anchor link (e.g. #blocs-visuels) — keep current project active.
    return undefined;
  }
  const rawCandidate = decodeURIComponent(hash.slice(2)).trim();
  const candidate = rawCandidate === 'qliic-base' ? 'qliic-led' : rawCandidate;
  return VALID_PROJECT_IDS.has(candidate) ? candidate : null;
}

function AppContent() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => {
    const parsed = parseProjectIdFromHash(window.location.hash);
    return parsed ?? null;
  });

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseProjectIdFromHash(window.location.hash);
      if (parsed !== undefined) {
        setSelectedProjectId(parsed);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectProject = useCallback((projectId: string) => {
    if (!VALID_PROJECT_IDS.has(projectId)) return;
    setSelectedProjectId(projectId);
    const targetHash = `#/${projectId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBackToProjects = useCallback(() => {
    setSelectedProjectId(null);
    if (window.location.hash && window.location.hash !== '#/') {
      window.location.hash = '#/';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const selectedProject = useMemo(
    () => PROJECTS.find((project) => project.id === selectedProjectId) ?? null,
    [selectedProjectId]
  );

  if (!selectedProject) {
    return <ProjectSelectorPage onSelectProject={handleSelectProject} />;
  }

  if (selectedProject.id === 'dht-oled') {
    return <DhtOledWorkspace onBackToProjects={handleBackToProjects} />;
  }

  if (selectedProject.id === 'noel') {
    return <NoelWorkspace onBackToProjects={handleBackToProjects} />;
  }

  if (selectedProject.id === 'qliic-led') {
    return <QliicBaseWorkspace onBackToProjects={handleBackToProjects} />;
  }

  return (
    <PlannedProjectView
      project={selectedProject}
      onBack={handleBackToProjects}
      onSelectProject={handleSelectProject}
    />
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ProjectCustomizationsProvider>
        <AppContent />
      </ProjectCustomizationsProvider>
    </LanguageProvider>
  );
}
