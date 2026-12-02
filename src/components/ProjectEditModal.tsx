import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  processImportedImageFile,
  ProjectCustomization,
  useProjectCustomizations,
} from '../contexts/ProjectCustomizationsContext';
import { BasicHtmlEditor } from './BasicHtmlEditor';

interface ProjectEditModalProps {
  isOpen: boolean;
  projectId: string;
  projectName: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultProjectImage?: string;
  onClose: () => void;
}

export const ProjectEditModal: React.FC<ProjectEditModalProps> = ({
  isOpen,
  projectId,
  projectName,
  defaultTitle,
  defaultDescription,
  defaultProjectImage,
  onClose,
}) => {
  const { t } = useLanguage();
  const { getCustomization, saveCustomization, resetCustomization } = useProjectCustomizations();
  const current = getCustomization(projectId);

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [projectImage, setProjectImage] = useState<string | undefined>(undefined);
  const [microblocksImage, setMicroblocksImage] = useState<string | undefined>(undefined);
  const [isProcessingImage, setIsProcessingImage] = useState<'project' | 'microblocks' | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const projectInputRef = useRef<HTMLInputElement | null>(null);
  const microblocksInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const latest = getCustomization(projectId);
    setTitle(latest?.title ?? defaultTitle);
    setDescription(latest?.description ?? defaultDescription);
    setProjectImage(latest?.projectImage);
    setMicroblocksImage(latest?.microblocksImage);
    setErrorMsg(null);
  }, [isOpen, projectId, defaultTitle, defaultDescription, getCustomization]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileImport = async (
    file: File | undefined,
    target: 'project' | 'microblocks'
  ) => {
    if (!file) return;
    setErrorMsg(null);
    setIsProcessingImage(target);
    try {
      const dataUrl = await processImportedImageFile(file, {
        maxWidth: target === 'microblocks' ? 1600 : 1280,
        quality: target === 'microblocks' ? 0.92 : 0.85,
        preferPng: target === 'microblocks',
      });
      if (target === 'project') {
        setProjectImage(dataUrl);
      } else {
        setMicroblocksImage(dataUrl);
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_TYPE') {
        setErrorMsg(
          t(
            'Veuillez sélectionner un fichier image valide (PNG, JPG, WebP, etc.).',
            'Please select a valid image file (PNG, JPG, WebP, etc.).'
          )
        );
      } else {
        setErrorMsg(
          t(
            'Impossible de lire cette image. Essayez un autre fichier.',
            'Could not read this image. Please try another file.'
          )
        );
      }
    } finally {
      setIsProcessingImage(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const payload: ProjectCustomization = {
      title: title.trim() === defaultTitle.trim() ? undefined : title.trim(),
      description:
        description.trim() === defaultDescription.trim() ? undefined : description.trim(),
      projectImage,
      microblocksImage,
    };

    const result = saveCustomization(projectId, payload);
    if (!result.ok) {
      setErrorMsg(
        result.error === 'quota'
          ? t(
              'Espace de stockage du navigateur saturé. Essayez des images plus légères.',
              'Browser storage quota exceeded. Please try smaller images.'
            )
          : t(
              'Erreur lors de l’enregistrement dans le navigateur.',
              'Could not save changes to browser storage.'
            )
      );
      return;
    }

    onClose();
  };

  const handleReset = () => {
    resetCustomization(projectId);
    onClose();
  };

  const hasExistingCustomization = Boolean(current);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-edit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="project-edit-modal-title"
              className="text-lg font-bold text-slate-900 tracking-tight"
            >
              {t(`Modifier le projet ${projectName}`, `Edit project ${projectName}`)}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t(
                'Personnalisez le titre, la description, la photo du projet et la capture MicroBlocks.',
                'Customize the title, description, project photo, and MicroBlocks programming screenshot.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Fermer', 'Close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {errorMsg && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {errorMsg}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label
              htmlFor="edit-project-title"
              className="block text-xs font-semibold text-slate-700"
            >
              {t('Titre du projet', 'Project title')}
            </label>
            <input
              id="edit-project-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={defaultTitle}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          {/* Description (Basic HTML Editor) */}
          <div className="space-y-1.5">
            <label
              htmlFor="edit-project-description"
              className="block text-xs font-semibold text-slate-700"
            >
              {t('Description du projet (HTML)', 'Project description (HTML)')}
            </label>
            <BasicHtmlEditor
              id="edit-project-description"
              rows={4}
              value={description}
              onChange={setDescription}
              placeholder={defaultDescription}
            />
          </div>

          {/* Two Image Import Zones */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Project Image */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-900">
                  {t('Image du projet', 'Project image')}
                </div>
                <p className="text-[11px] text-slate-500">
                  {t(
                    'Photo du montage, du boîtier ou du circuit.',
                    'Photo of the circuit, enclosure, or build.'
                  )}
                </p>
              </div>

              <div className="aspect-video rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                {projectImage || defaultProjectImage ? (
                  <img
                    src={projectImage ?? defaultProjectImage}
                    alt={t('Aperçu de l’image du projet', 'Project image preview')}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-3 py-4 text-slate-400">
                    <ImagePlus className="w-6 h-6 mx-auto mb-1" />
                    <span className="text-[11px]">
                      {t('Aucune image importée', 'No image imported')}
                    </span>
                  </div>
                )}
              </div>

              <input
                ref={projectInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleFileImport(file, 'project');
                  e.target.value = '';
                }}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isProcessingImage !== null}
                  onClick={() => projectInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isProcessingImage === 'project'
                      ? t('Importation…', 'Importing…')
                      : t('Importer une image', 'Import image')}
                  </span>
                </button>

                {projectImage && (
                  <button
                    type="button"
                    onClick={() => setProjectImage(undefined)}
                    title={t('Retirer l’image importée', 'Remove imported image')}
                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* MicroBlocks Programming Image */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-900">
                  {t('Image programmation MicroBlocks', 'MicroBlocks programming image')}
                </div>
                <p className="text-[11px] text-slate-500">
                  {t(
                    'Capture d’écran des blocs dans MicroBlocks.',
                    'Screenshot of the blocks in MicroBlocks.'
                  )}
                </p>
              </div>

              <div className="aspect-video rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                {microblocksImage ? (
                  <img
                    src={microblocksImage}
                    alt={t(
                      'Aperçu de la programmation MicroBlocks',
                      'MicroBlocks programming preview'
                    )}
                    className="w-full h-full object-contain bg-slate-50"
                  />
                ) : (
                  <div className="text-center px-3 py-4 text-slate-400">
                    <ImagePlus className="w-6 h-6 mx-auto mb-1" />
                    <span className="text-[11px]">
                      {t('Aucune capture importée', 'No screenshot imported')}
                    </span>
                  </div>
                )}
              </div>

              <input
                ref={microblocksInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleFileImport(file, 'microblocks');
                  e.target.value = '';
                }}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isProcessingImage !== null}
                  onClick={() => microblocksInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isProcessingImage === 'microblocks'
                      ? t('Importation…', 'Importing…')
                      : t('Importer une capture', 'Import screenshot')}
                  </span>
                </button>

                {microblocksImage && (
                  <button
                    type="button"
                    onClick={() => setMicroblocksImage(undefined)}
                    title={t('Retirer la capture', 'Remove screenshot')}
                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              {hasExistingCustomization && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('Réinitialiser', 'Reset defaults')}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                {t('Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={isProcessingImage !== null}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-50"
              >
                {t('Enregistrer', 'Save changes')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
