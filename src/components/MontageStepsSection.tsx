import React, { useEffect, useState } from 'react';
import { Check, ImagePlus, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Language, useLanguage } from '../contexts/LanguageContext';
import { processImportedImageFile } from '../contexts/ProjectCustomizationsContext';
import { BasicHtmlEditor } from './BasicHtmlEditor';
import { SafeHtmlContent } from './SafeHtmlContent';

export interface MontageStep {
  id: string;
  title: string;
  description: string;
  blocksImage?: string;
}

interface MontageStepsSectionProps {
  projectId: string;
  projectName: string;
  initialSteps?: MontageStep[];
}

function createStepId(index: number): string {
  return `step-${index}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createDefaultSteps(lang: Language): MontageStep[] {
  if (lang === 'en') {
    return [
      {
        id: 'default-1',
        title: 'Step 1 — Initialization',
        description: 'Instructions, wiring, and MicroBlocks setup for this first step.',
      },
      {
        id: 'default-2',
        title: 'Step 2 — Inputs & logic',
        description: 'Instructions and MicroBlocks blocks to assemble for this second step.',
      },
      {
        id: 'default-3',
        title: 'Step 3 — Testing & validation',
        description: 'Final assembly checks and validation for this third step.',
      },
    ];
  }
  return [
    {
      id: 'default-1',
      title: 'Étape 1 — Initialisation',
      description: 'Instructions, raccordements et préparation des blocs MicroBlocks pour cette étape.',
    },
    {
      id: 'default-2',
      title: 'Étape 2 — Entrées et logique',
      description: 'Instructions et blocs MicroBlocks à assembler pour cette deuxième étape.',
    },
    {
      id: 'default-3',
      title: 'Étape 3 — Tests et validation',
      description: 'Vérification finale du montage et validation du programme pour cette étape.',
    },
  ];
}

function storageKeyFor(projectId: string): string {
  return `microblocks_montage_steps_v2_${projectId}`;
}

function loadSavedSteps(projectId: string): MontageStep[] | null {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((item) => item && typeof item === 'object')
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `saved-${idx + 1}`,
          title: typeof item.title === 'string' ? item.title : '',
          description: typeof item.description === 'string' ? item.description : '',
          blocksImage: typeof item.blocksImage === 'string' ? item.blocksImage : undefined,
        }));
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
  const [customSteps, setCustomSteps] = useState<MontageStep[] | null>(() =>
    loadSavedSteps(projectId)
  );
  const [editingAll, setEditingAll] = useState<boolean>(false);
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [uploadingStepId, setUploadingStepId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setCustomSteps(loadSavedSteps(projectId));
    setEditingAll(false);
    setEditingStepId(null);
    setErrorMsg(null);
  }, [projectId]);

  const steps = customSteps ?? initialSteps ?? createDefaultSteps(lang);

  const persistSteps = (next: MontageStep[]) => {
    setCustomSteps(next);
    setErrorMsg(null);
    try {
      window.localStorage.setItem(storageKeyFor(projectId), JSON.stringify(next));
    } catch {
      setErrorMsg(
        t(
          'Espace de stockage local saturé : utilisez des images plus légères pour sauvegarder toutes les étapes.',
          'Local browser storage is full: use smaller images to save all steps.'
        )
      );
    }
  };

  const handleUpdateField = (
    stepId: string,
    field: 'title' | 'description',
    value: string
  ) => {
    const next = steps.map((step) =>
      step.id === stepId ? { ...step, [field]: value } : step
    );
    persistSteps(next);
  };

  const handleAddStep = () => {
    const nextIndex = steps.length + 1;
    const newId = createStepId(nextIndex);
    const newStep: MontageStep = {
      id: newId,
      title: t(`Étape ${nextIndex} — Nouvelle étape`, `Step ${nextIndex} — New step`),
      description: t(
        'Ajoutez ici le texte explicatif pour cette étape.',
        'Add the instructions and explanation for this step here.'
      ),
    };
    persistSteps([...steps, newStep]);
    if (!editingAll) {
      setEditingStepId(newId);
    }
  };

  const handleRemoveStep = (stepId: string) => {
    if (steps.length <= 1) return;
    const next = steps.filter((step) => step.id !== stepId);
    if (editingStepId === stepId) {
      setEditingStepId(null);
    }
    persistSteps(next);
  };

  const handleBlocksImageImport = async (stepId: string, file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setUploadingStepId(stepId);
    try {
      const dataUrl = await processImportedImageFile(file, {
        maxWidth: 1400,
        quality: 0.9,
        preferPng: true,
      });
      const next = steps.map((step) =>
        step.id === stepId ? { ...step, blocksImage: dataUrl } : step
      );
      persistSteps(next);
    } catch {
      setErrorMsg(
        t(
          'Impossible d’importer cette image. Vérifiez que le fichier est bien une image (PNG, JPG, WebP).',
          'Unable to import this image. Make sure the file is a valid image (PNG, JPG, WebP).'
        )
      );
    } finally {
      setUploadingStepId(null);
    }
  };

  const handleRemoveBlocksImage = (stepId: string) => {
    const next = steps.map((step) =>
      step.id === stepId ? { ...step, blocksImage: undefined } : step
    );
    persistSteps(next);
  };

  const handleReset = () => {
    setCustomSteps(null);
    setEditingAll(false);
    setEditingStepId(null);
    setErrorMsg(null);
    try {
      window.localStorage.removeItem(storageKeyFor(projectId));
    } catch {
      // Ignore storage removal errors
    }
  };

  const totalFormatted = String(steps.length).padStart(2, '0');

  return (
    <section
      id="montage-etapes"
      className="scroll-mt-20 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t(
              `Étapes du projet — ${steps.length} ${steps.length > 1 ? 'étapes' : 'étape'}`,
              `Project Steps — ${steps.length} ${steps.length > 1 ? 'Steps' : 'Step'}`
            )}{' '}
            ({projectName})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              'Chaque étape contient un titre, un texte explicatif et une image des blocs MicroBlocks.',
              'Each step includes a title, explanatory text, and a MicroBlocks blocks image.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {customSteps && (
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
            onClick={() => {
              setEditingAll((prev) => !prev);
              setEditingStepId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              editingAll
                ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {editingAll ? (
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
          <button
            type="button"
            onClick={handleAddStep}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('Ajouter une étape', 'Add step')}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
        >
          {errorMsg}
        </div>
      )}

      <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {steps.map((step, idx) => {
          const stepNumber = idx + 1;
          const numLabel = String(stepNumber).padStart(2, '0');
          const isStepEditing = editingAll || editingStepId === step.id;
          const isUploading = uploadingStepId === step.id;
          const fileInputId = `step-blocks-image-${projectId}-${step.id}`;

          return (
            <li
              key={step.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                {/* Step Card Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                  <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
                    {t('Étape', 'Step')} {numLabel} / {totalFormatted}
                  </span>

                  <div className="flex items-center gap-1">
                    {!editingAll && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingStepId((prev) => (prev === step.id ? null : step.id))
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                          isStepEditing
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                        title={
                          isStepEditing
                            ? t('Terminer la modification', 'Finish editing')
                            : t('Modifier cette étape', 'Edit this step')
                        }
                      >
                        {isStepEditing ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>{t('OK', 'Done')}</span>
                          </>
                        ) : (
                          <>
                            <Pencil className="w-3 h-3" />
                            <span>{t('Modifier', 'Edit')}</span>
                          </>
                        )}
                      </button>
                    )}

                    {steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(step.id)}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        aria-label={t(
                          `Supprimer l'étape ${stepNumber}`,
                          `Delete step ${stepNumber}`
                        )}
                        title={t('Supprimer cette étape', 'Delete this step')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Section 1: Titre */}
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {t('Titre', 'Title')}
                  </div>
                  {isStepEditing ? (
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => handleUpdateField(step.id, 'title', e.target.value)}
                      placeholder={t(`Étape ${stepNumber}`, `Step ${stepNumber}`)}
                      className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  ) : (
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {step.title || t(`Étape ${stepNumber}`, `Step ${stepNumber}`)}
                    </h3>
                  )}
                </div>

                {/* Section 2: Texte (Basic HTML Editor) */}
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {t('Texte', 'Text')}
                  </div>
                  {isStepEditing ? (
                    <BasicHtmlEditor
                      compact
                      rows={4}
                      value={step.description}
                      onChange={(nextHtml) => handleUpdateField(step.id, 'description', nextHtml)}
                      placeholder={t(
                        'Texte explicatif de cette étape (HTML de base pris en charge)...',
                        'Explanatory text for this step (basic HTML supported)...'
                      )}
                    />
                  ) : (
                    <SafeHtmlContent
                      html={step.description}
                      className="text-xs text-slate-600 leading-relaxed"
                    />
                  )}
                </div>
              </div>

              {/* Section 3: Image des blocs */}
              <div className="space-y-2 pt-3 border-t border-slate-200/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {t('Image des blocs', 'Blocks image')}
                  </span>
                  {step.blocksImage && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBlocksImage(step.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-600 transition-colors"
                    >
                      <X className="w-3 h-3" />
                      <span>{t('Retirer', 'Remove')}</span>
                    </button>
                  )}
                </div>

                {step.blocksImage && (
                  <div className="rounded-lg border border-slate-200 bg-white p-2 overflow-hidden">
                    <img
                      src={step.blocksImage}
                      alt={t(
                        `Blocs MicroBlocks — ${step.title}`,
                        `MicroBlocks blocks — ${step.title}`
                      )}
                      className="w-full max-h-48 object-contain mx-auto rounded"
                    />
                  </div>
                )}

                <input
                  id={fileInputId}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleBlocksImageImport(step.id, file);
                    e.target.value = '';
                  }}
                />
                <label
                  htmlFor={fileInputId}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-dashed border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50/50 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isUploading
                      ? t('Importation...', 'Importing...')
                      : step.blocksImage
                      ? t('Changer l’image des blocs', 'Replace blocks image')
                      : t('Importer une image des blocs', 'Import blocks image')}
                  </span>
                </label>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
