import React from 'react';
import { Pencil } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ProjectCustomMediaSectionProps {
  projectName: string;
  projectImage?: string;
  microblocksImage?: string;
  onEdit: () => void;
}

export const ProjectCustomMediaSection: React.FC<ProjectCustomMediaSectionProps> = ({
  projectName,
  projectImage,
  microblocksImage,
  onEdit,
}) => {
  const { t } = useLanguage();

  if (!projectImage && !microblocksImage) {
    return null;
  }

  const hasBoth = Boolean(projectImage && microblocksImage);

  return (
    <section
      aria-label={t('Images importées du projet', 'Imported project images')}
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900 tracking-tight">
          {t(`Médias du projet ${projectName}`, `${projectName} Project Media`)}
        </h2>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <Pencil className="w-3 h-3" />
          <span>{t('Modifier', 'Edit')}</span>
        </button>
      </div>

      <div className={`grid grid-cols-1 ${hasBoth ? 'lg:grid-cols-2' : ''} gap-5`}>
        {projectImage && (
          <figure className="space-y-2">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video flex items-center justify-center">
              <img
                src={projectImage}
                alt={t(`Image du projet ${projectName}`, `${projectName} project image`)}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs font-medium text-slate-600">
              {t('Image du projet', 'Project image')}
            </figcaption>
          </figure>
        )}

        {microblocksImage && (
          <figure className="space-y-2">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video flex items-center justify-center">
              <img
                src={microblocksImage}
                alt={t(
                  `Programmation MicroBlocks — ${projectName}`,
                  `MicroBlocks programming — ${projectName}`
                )}
                className="w-full h-full object-contain"
              />
            </div>
            <figcaption className="text-xs font-medium text-slate-600">
              {t('Programmation MicroBlocks', 'MicroBlocks programming')}
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
};
