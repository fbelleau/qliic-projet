import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useProjectCustomizations } from '../contexts/ProjectCustomizationsContext';
import { getProjectText, PROJECTS, ProjectMeta } from '../data/projects';
import { LanguageToggle } from './LanguageToggle';
import { stripHtmlToText } from './SafeHtmlContent';

interface ProjectSelectorPageProps {
  onSelectProject: (projectId: string) => void;
}

type FilterMode = 'all' | 'ready' | 'planned';

export const ProjectSelectorPage: React.FC<ProjectSelectorPageProps> = ({
  onSelectProject,
}) => {
  const { lang, t } = useLanguage();
  const { getCustomization } = useProjectCustomizations();
  const [filter, setFilter] = useState<FilterMode>('all');
  const [query, setQuery] = useState<string>('');

  const readyCount = useMemo(
    () => PROJECTS.filter((p) => p.status === 'ready').length,
    []
  );
  const plannedCount = PROJECTS.length - readyCount;

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((project) => {
      if (filter === 'ready' && project.status !== 'ready') return false;
      if (filter === 'planned' && project.status !== 'planned') return false;
      if (!q) return true;
      const text = getProjectText(project, lang);
      const custom = getCustomization(project.id);
      const displayTitle = custom?.title || text.title;
      const displaySummary = custom?.description || text.summary;
      return (
        project.name.toLowerCase().includes(q) ||
        displayTitle.toLowerCase().includes(q) ||
        displaySummary.toLowerCase().includes(q) ||
        text.hardware.toLowerCase().includes(q)
      );
    });
  }, [filter, getCustomization, lang, query]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <span
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t('Projets QliiC pour MicroBlocks', 'QliiC Projects for MicroBlocks')}
          </span>

          <nav
            aria-label={t('Navigation principale', 'Primary navigation')}
            className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Tous les projets', 'All projects')}
            </button>
            <button
              type="button"
              onClick={() => setFilter('ready')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Disponibles', 'Available')}
            </button>
            <button
              type="button"
              onClick={() => onSelectProject('noel')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              noel
            </button>
            <button
              type="button"
              onClick={() => onSelectProject('qliic-base')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              qliic-base
            </button>
            <button
              type="button"
              onClick={() => onSelectProject('dht-oled')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              dht-oled
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => onSelectProject('qliic-base')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Ouvrir qliic-base', 'Open qliic-base')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] w-full mx-auto px-6 py-10 space-y-8 flex-1">
        {/* Page Heading */}
        <section className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>{t('Collection QliiC · MicroBlocks', 'QliiC Collection · MicroBlocks')}</span>
            <span aria-hidden="true">·</span>
            <span>
              {PROJECTS.length} {t('projets', 'projects')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {readyCount} {t(readyCount > 1 ? 'générés' : 'généré', 'ready')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {plannedCount} {t('en attente', 'planned')}
            </span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            {t('Projets QliiC pour MicroBlocks', 'QliiC Projects for MicroBlocks')}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {t(
              'Choisissez un projet pour ouvrir sa représentation visuelle en blocs MicroBlocks, son fichier Smalltalk ',
              'Choose a project to open its visual MicroBlocks puzzle blocks, its Smalltalk '
            )}
            <span className="font-mono text-slate-800">.ubp</span>
            {t(' et son simulateur matériel.', ' source file, and its interactive hardware simulator.')}
          </p>
        </section>

        {/* Filter & Search Bar */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div
            role="tablist"
            aria-label={t('Filtrer les projets', 'Filter projects')}
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            {(
              [
                { id: 'all', label: `${t('Tous', 'All')} (${PROJECTS.length})` },
                { id: 'ready', label: `${t('Disponibles', 'Available')} (${readyCount})` },
                { id: 'planned', label: `${t('À venir', 'Planned')} (${plannedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="project-search" className="sr-only">
              {t('Rechercher un projet', 'Search a project')}
            </label>
            <input
              id="project-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                'Rechercher (ex. noel, qliic-base, dht-oled, proj-5)…',
                'Search (e.g. noel, qliic-base, dht-oled, proj-5)…'
              )}
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </section>

        {/* 12-Project Grid */}
        {filteredProjects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              {t('Aucun projet trouvé', 'No projects found')}
            </p>
            <p className="text-xs text-slate-500">
              {t(
                'Modifiez votre recherche ou réinitialisez le filtre pour afficher les 12 projets.',
                'Adjust your search or reset the filter to display all 12 projects.'
              )}
            </p>
          </div>
        ) : (
          <section
            aria-label={t('Liste des 12 projets', 'List of 12 projects')}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {filteredProjects.map((project: ProjectMeta) => {
              const isReady = project.status === 'ready';
              const numLabel = String(project.index).padStart(2, '0');
              const text = getProjectText(project, lang);
              const custom = getCustomization(project.id);
              const cardImage = custom?.projectImage || project.wiringImage;
              const cardTitle = custom?.title || text.title;
              const cardSummary = custom?.description
                ? stripHtmlToText(custom.description)
                : text.summary;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className={`group text-left rounded-xl border overflow-hidden flex flex-col justify-between transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                    isReady
                      ? 'bg-white border-blue-200 hover:border-blue-500 hover:shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="w-full">
                    {cardImage && (
                      <div className="aspect-video w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                        <img
                          src={cardImage}
                          alt={text.wiringAlt}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="p-5 pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums mb-3">
                        <span className="text-slate-400">{numLabel} / 12</span>
                        <span
                          className={
                            isReady ? 'font-semibold text-blue-700' : 'text-slate-500'
                          }
                        >
                          {isReady ? t('Disponible', 'Available') : t('À venir', 'Planned')}
                        </span>
                      </div>

                      <h2 className="text-xl font-bold tracking-tight text-slate-900 font-mono group-hover:text-blue-700 transition-colors">
                        {project.name}
                      </h2>

                      <p className="text-xs font-semibold text-slate-700 mt-1">{cardTitle}</p>

                      <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                        {cardSummary}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs w-full">
                    <span className="font-mono text-slate-500 truncate">
                      {project.ubpFileName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${
                        isReady
                          ? 'text-blue-700 group-hover:translate-x-0.5 transition-transform'
                          : 'text-slate-500 group-hover:text-slate-900'
                      }`}
                    >
                      <span>{isReady ? t('Ouvrir', 'Open') : t('Voir', 'View')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1380px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {t(
              'Projets QliiC pour MicroBlocks · Catalogue de 12 projets Smalltalk (.ubp)',
              'QliiC Projects for MicroBlocks · Catalog of 12 Smalltalk (.ubp) projects'
            )}
          </span>
          <span className="font-mono tabular-nums">
            {t(
              'proj-1 · noel · qliic-base · dht-oled · proj-5 à proj-12',
              'proj-1 · noel · qliic-base · dht-oled · proj-5 to proj-12'
            )}
          </span>
        </div>
      </footer>
    </div>
  );
};
