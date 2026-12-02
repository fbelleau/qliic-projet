import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Pencil } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useProjectCustomizations } from '../contexts/ProjectCustomizationsContext';
import { getProjectText, PROJECTS, ProjectMeta } from '../data/projects';
import { LanguageToggle } from './LanguageToggle';
import { MontageStepsSection } from './MontageStepsSection';
import { ProjectCustomMediaSection } from './ProjectCustomMediaSection';
import { ProjectEditModal } from './ProjectEditModal';
import { ProjectJsonControls } from './ProjectJsonControls';
import { SafeHtmlContent } from './SafeHtmlContent';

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
  const { lang, t } = useLanguage();
  const { getCustomization } = useProjectCustomizations();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const numLabel = String(project.index).padStart(2, '0');
  const projectText = getProjectText(project, lang);
  const custom = getCustomization(project.id);
  const defaultTitle = projectText.title;
  const defaultDescription = projectText.summary;
  const displayTitle = custom?.title || project.name;
  const displayDescription = custom?.description;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t('Projets QliiC pour MicroBlocks', 'QliiC Projects for MicroBlocks')}
          </button>

          <nav
            aria-label={t('Navigation projet', 'Project navigation')}
            className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onBack}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Tous les projets', 'All projects')}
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
            <span className="text-slate-900 font-mono whitespace-nowrap shrink-0">
              {project.name}
            </span>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t('Modifier', 'Edit')}</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('Retour aux projets', 'Back to projects')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[960px] w-full mx-auto px-6 py-14 space-y-8 flex-1">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
            <span>
              {t('Projet', 'Project')} {numLabel} / 12
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('Statut : À venir', 'Status: Planned')}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t('Fichier prévu :', 'Planned file:')} {project.ubpFileName}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                {displayTitle}
              </h1>
              {displayDescription ? (
                <SafeHtmlContent
                  html={displayDescription}
                  className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed max-w-2xl"
                />
              ) : (
                <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed max-w-2xl">
                  {t(
                    'Cet emplacement est prêt pour accueillir le programme MicroBlocks ',
                    'This slot is reserved for the MicroBlocks program '
                  )}
                  <span className="font-mono text-slate-800">{project.name}</span>
                  {t(' (blocs visuels, fichier Smalltalk ', ' (visual blocks, Smalltalk ')}
                  <span className="font-mono text-slate-800">.ubp</span>
                  {t(
                    ', bibliothèques embarquées et simulateur). Décrivez simplement le cahier des charges de ',
                    ' file, embedded libraries, and simulator). Simply describe the requirements for '
                  )}
                  <span className="font-mono text-slate-800">{project.name}</span>
                  {t(' dans la conversation pour le générer ici.', ' in the chat to generate it here.')}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t('Modifier le projet', 'Edit project')}</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <ProjectJsonControls projectId={project.id} />
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('Retour à la sélection', 'Back to selection')}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectProject('noel')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Ouvrir noel', 'Open noel')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onSelectProject('qliic-base')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Ouvrir qliic-base', 'Open qliic-base')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onSelectProject('dht-oled')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Ouvrir dht-oled', 'Open dht-oled')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Imported Project & MicroBlocks Images */}
        <ProjectCustomMediaSection
          projectName={project.name}
          projectImage={custom?.projectImage}
          microblocksImage={custom?.microblocksImage}
          onEdit={() => setIsEditOpen(true)}
        />

        {/* 4-Step Montage Section */}
        <MontageStepsSection projectId={project.id} projectName={project.name} />

        {/* Quick Project Index */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            {t('Accès rapide aux 12 projets', 'Quick access to all 12 projects')}
          </h2>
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

      <ProjectEditModal
        isOpen={isEditOpen}
        projectId={project.id}
        projectName={project.name}
        defaultTitle={defaultTitle}
        defaultDescription={defaultDescription}
        defaultProjectImage={project.wiringImage}
        onClose={() => setIsEditOpen(false)}
      />
    </div>
  );
};
