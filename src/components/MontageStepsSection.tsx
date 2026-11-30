import React, { useEffect, useState } from 'react';
import { Check, Pencil, RotateCcw } from 'lucide-react';
import { Language, useLanguage } from '../contexts/LanguageContext';

export interface MontageStep {
  stepNumber: 1 | 2 | 3 | 4;
  title: string;
  description: string;
}

interface MontageStepsSectionProps {
  projectId: string;
  projectName: string;
  initialSteps?: [MontageStep, MontageStep, MontageStep, MontageStep];
}

function createDefaultSteps(lang: Language): [MontageStep, MontageStep, MontageStep, MontageStep] {
  if (lang === 'en') {
    return [
      {
        stepNumber: 1,
        title: 'Step 1 — To be defined',
        description: 'Assembly instructions and wiring details to be defined for this step.',
      },
      {
        stepNumber: 2,
        title: 'Step 2 — To be defined',
        description: 'Assembly instructions and wiring details to be defined for this step.',
      },
      {
        stepNumber: 3,
        title: 'Step 3 — To be defined',
        description: 'Assembly instructions and wiring details to be defined for this step.',
      },
      {
        stepNumber: 4,
        title: 'Step 4 — To be defined',
        description: 'Assembly instructions and wiring details to be defined for this step.',
      },
    ];
  }
  return [
    {
      stepNumber: 1,
      title: 'Étape 1 — À définir',
      description: 'Instructions et raccordements à définir pour cette étape du montage.',
    },
    {
      stepNumber: 2,
      title: 'Étape 2 — À définir',
      description: 'Instructions et raccordements à définir pour cette étape du montage.',
    },
    {
      stepNumber: 3,
      title: 'Étape 3 — À définir',
      description: 'Instructions et raccordements à définir pour cette étape du montage.',
    },
    {
      stepNumber: 4,
      title: 'Étape 4 — À définir',
      description: 'Instructions et raccordements à définir pour cette étape du montage.',
    },
  ];
}

function storageKeyFor(projectId: string): string {
  return `microblocks_montage_steps_${projectId}`;
}

function loadSavedSteps(
  projectId: string
): [MontageStep, MontageStep, MontageStep, MontageStep] | null {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 4) {
      return parsed as [MontageStep, MontageStep, MontageStep, MontageStep];
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export const MontageStepsSection: React.FC<MontageStepsSectionProps> = ({
  projectId,
  projectName,
  initialSteps,
}) => {
  const { lang, t } = useLanguage();
  const [customSteps, setCustomSteps] = useState<
    [MontageStep, MontageStep, MontageStep, MontageStep] | null
  >(() => loadSavedSteps(projectId));
  const [isEditing, setIsEditing] = useState<boolean>(false);

  useEffect(() => {
    setCustomSteps(loadSavedSteps(projectId));
    setIsEditing(false);
  }, [projectId]);

  const steps = customSteps ?? initialSteps ?? createDefaultSteps(lang);

  const persistSteps = (next: [MontageStep, MontageStep, MontageStep, MontageStep]) => {
    setCustomSteps(next);
    try {
      window.localStorage.setItem(storageKeyFor(projectId), JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleUpdateField = (
    index: number,
    field: 'title' | 'description',
    value: string
  ) => {
    const next = steps.map((step, i) =>
      i === index ? { ...step, [field]: value } : step
    ) as [MontageStep, MontageStep, MontageStep, MontageStep];
    persistSteps(next);
  };

  const handleReset = () => {
    setCustomSteps(null);
    try {
      window.localStorage.removeItem(storageKeyFor(projectId));
    } catch {
      // Ignore storage removal errors
    }
  };

  return (
    <section
      id="montage-etapes"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Montage — 4 étapes', 'Assembly — 4 Steps')} ({projectName})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              'Guide d’assemblage progressif en 4 étapes à définir pour ce projet.',
              'Step-by-step 4-stage assembly guide to be defined for this project.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isEditing && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Réinitialiser', 'Reset')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isEditing
                ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {isEditing ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t('Terminer', 'Done')}</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                <span>{t('Modifier les étapes', 'Edit steps')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((step, idx) => {
          const numLabel = String(step.stepNumber).padStart(2, '0');
          return (
            <li
              key={step.stepNumber}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                  <span className="font-semibold text-blue-700">
                    {t('Étape', 'Step')} {numLabel} / 04
                  </span>
                  <span>
                    {customSteps ? t('Personnalisée', 'Custom') : t('À définir', 'To be defined')}
                  </span>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <label className="block">
                      <span className="sr-only">
                        {t('Titre étape', 'Step title')} {step.stepNumber}
                      </span>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => handleUpdateField(idx, 'title', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </label>
                    <label className="block">
                      <span className="sr-only">
                        {t('Description étape', 'Step description')} {step.stepNumber}
                      </span>
                      <textarea
                        rows={3}
                        value={step.description}
                        onChange={(e) => handleUpdateField(idx, 'description', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs text-slate-700 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                      />
                    </label>
                  </div>
                ) : (
                  <>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{step.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.description}</p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
