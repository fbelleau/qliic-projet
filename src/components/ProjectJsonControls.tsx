import React, { useRef, useState } from 'react';
import { Check, Download, Upload } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useProjectCustomizations } from '../contexts/ProjectCustomizationsContext';

interface ProjectJsonControlsProps {
  projectId: string;
}

export const ProjectJsonControls: React.FC<ProjectJsonControlsProps> = ({ projectId }) => {
  const { t } = useLanguage();
  const { exportProjectJson, importProjectJson } = useProjectCustomizations();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const result = await exportProjectJson(projectId);
      if (result.savedToWorkspace) {
        const savedPath = result.workspacePath || `public/projets/${result.fileName}`;
        setFeedback({
          type: 'success',
          message: t(
            `Enregistré dans ${savedPath} et téléchargé. Ce fichier sera transféré lors de votre prochain envoi vers GitHub.`,
            `Saved to ${savedPath} and downloaded. This file will be included on your next push to GitHub.`
          ),
        });
      } else {
        setFeedback({
          type: 'success',
          message: t(
            `Fichier ${result.fileName} téléchargé. Placez-le dans public/projets/${result.fileName} sur GitHub pour publier vos modifications.`,
            `${result.fileName} downloaded. Place it in public/projets/${result.fileName} on GitHub to publish your changes.`
          ),
        });
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = importProjectJson(projectId, parsed);
      if (!result.ok) {
        setFeedback({
          type: 'error',
          message:
            result.error === 'quota'
              ? t(
                  'Espace de stockage du navigateur saturé pour enregistrer ce fichier JSON.',
                  'Browser storage quota exceeded while saving this JSON file.'
                )
              : t(
                  'Fichier JSON invalide. Sélectionnez un fichier exporté depuis un projet QliiC.',
                  'Invalid JSON file. Please select a file exported from a QliiC project.'
                ),
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: t(
          `Données importées dans ${projectId} depuis ${file.name}.`,
          `Data imported into ${projectId} from ${file.name}.`
        ),
      });
    } catch {
      setFeedback({
        type: 'error',
        message: t(
          'Impossible de lire ce fichier JSON. Vérifiez le format du fichier.',
          'Unable to read this JSON file. Check the file format.'
        ),
      });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            void handleImportFile(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          title={t(
            `Importer un fichier ${projectId}.json`,
            `Import a ${projectId}.json file`
          )}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{t('Importer JSON', 'Import JSON')}</span>
        </button>

        <button
          type="button"
          disabled={isExporting}
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          title={t(
            `Enregistrer dans public/projets/${projectId}.json et télécharger`,
            `Save to public/projets/${projectId}.json and download`
          )}
        >
          <Download className="w-3.5 h-3.5" />
          <span>
            {isExporting
              ? t('Exportation…', 'Exporting…')
              : t(`Exporter ${projectId}.json`, `Export ${projectId}.json`)}
          </span>
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`inline-flex items-start gap-2 px-3 py-2 text-xs rounded-lg border max-w-xl ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.type === 'success' && <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
};
