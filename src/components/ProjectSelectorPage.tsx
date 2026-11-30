import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { PROJECTS, ProjectMeta } from '../data/projects';

interface ProjectSelectorPageProps {
  onSelectProject: (projectId: string) => void;
}

type FilterMode = 'all' | 'ready' | 'planned';

export const ProjectSelectorPage: React.FC<ProjectSelectorPageProps> = ({
  onSelectProject,
}) => {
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
      return (
        project.name.toLowerCase().includes(q) ||
        project.title.toLowerCase().includes(q) ||
        project.hardware.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            MicroBlocks Studio
          </span>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Tous les projets
            </button>
            <button
              type="button"
              onClick={() => setFilter('ready')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Disponibles
            </button>
            <button
              type="button"
              onClick={() => onSelectProject('dht-oled')}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              dht-oled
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
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onSelectProject('qliic-base')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Ouvrir qliic-base</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] w-full mx-auto px-6 py-10 space-y-8 flex-1">
        {/* Page Heading */}
        <section className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>Collection MicroBlocks</span>
            <span aria-hidden="true">·</span>
            <span>{PROJECTS.length} projets</span>
            <span aria-hidden="true">·</span>
            <span>
              {readyCount} {readyCount > 1 ? 'générés' : 'généré'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{plannedCount} en attente</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Sélection du projet MicroBlocks
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Choisissez un projet pour ouvrir sa représentation visuelle en blocs MicroBlocks, son fichier Smalltalk{' '}
            <span className="font-mono text-slate-800">.ubp</span> et son simulateur matériel.
          </p>
        </section>

        {/* Filter & Search Bar */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div
            role="tablist"
            aria-label="Filtrer les projets"
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            {(
              [
                { id: 'all', label: `Tous (${PROJECTS.length})` },
                { id: 'ready', label: `Disponibles (${readyCount})` },
                { id: 'planned', label: `À venir (${plannedCount})` },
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
              Rechercher un projet
            </label>
            <input
              id="project-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher (ex. dht-oled, noel, proj-4)…"
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </section>

        {/* 12-Project Grid */}
        {filteredProjects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">Aucun projet trouvé</p>
            <p className="text-xs text-slate-500">
              Modifiez votre recherche ou réinitialisez le filtre pour afficher les 12 projets.
            </p>
          </div>
        ) : (
          <section
            aria-label="Liste des 12 projets"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {filteredProjects.map((project: ProjectMeta) => {
              const isReady = project.status === 'ready';
              const numLabel = String(project.index).padStart(2, '0');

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
                    {project.wiringImage && (
                      <div className="aspect-video w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                        <img
                          src={project.wiringImage}
                          alt={project.wiringAlt ?? `Montage ESP32 ${project.name}`}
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
                          {isReady ? 'Disponible' : 'À venir'}
                        </span>
                      </div>

                      <h2 className="text-xl font-bold tracking-tight text-slate-900 font-mono group-hover:text-blue-700 transition-colors">
                        {project.name}
                      </h2>

                      <p className="text-xs font-semibold text-slate-700 mt-1">
                        {project.title}
                      </p>

                      <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                        {project.summary}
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
                      <span>{isReady ? 'Ouvrir' : 'Voir'}</span>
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
          <span>MicroBlocks Studio · Catalogue de 12 projets Smalltalk (.ubp)</span>
          <span className="font-mono tabular-nums">
            dht-oled · noel · qliic-base · proj-4 à proj-12
          </span>
        </div>
      </footer>
    </div>
  );
};
