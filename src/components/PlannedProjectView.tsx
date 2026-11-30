import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PROJECTS, ProjectMeta } from '../data/projects';
import { MontageStepsSection } from './MontageStepsSection';

interface PlannedProjectViewProps {
  project: ProjectMeta;
  onBack: () => void;
  onSelectProject: (projectId: string) => void;
}

export const PlannedProjectView: React.FC<PlannedProjectViewProps> = ({
  project,
  onBack,
  onSelectProject,
}) => {
  const numLabel = String(project.index).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onBack}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            MicroBlocks Studio
          </button>

          <nav
            aria-label="Navigation projet"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onBack}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Tous les projets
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
            <span className="text-slate-900 font-mono whitespace-nowrap shrink-0">
              {project.name}
            </span>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour aux projets</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[960px] w-full mx-auto px-6 py-14 space-y-8 flex-1">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
            <span>Projet {numLabel} / 12</span>
            <span aria-hidden="true">·</span>
            <span>Statut : À venir</span>
            <span aria-hidden="true">·</span>
            <span>Fichier prévu : {project.ubpFileName}</span>
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-mono">
              {project.name}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed max-w-2xl">
              Cet emplacement est prêt pour accueillir le programme MicroBlocks{' '}
              <span className="font-mono text-slate-800">{project.name}</span> (blocs visuels, fichier Smalltalk{' '}
              <span className="font-mono text-slate-800">.ubp</span>, bibliothèques embarquées et simulateur). Décrivez simplement le cahier des charges de{' '}
              <span className="font-mono text-slate-800">{project.name}</span> dans la conversation pour le générer ici.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour à la sélection</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectProject('dht-oled')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Ouvrir dht-oled</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onSelectProject('noel')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Ouvrir noel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4-Step Montage Section */}
        <MontageStepsSection projectId={project.id} projectName={project.name} />

        {/* Quick Project Index */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Accès rapide aux 12 projets</h2>
          <div className="flex flex-wrap gap-2">
            {PROJECTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProject(item.id)}
                className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  item.id === project.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : item.status === 'ready'
                    ? 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
