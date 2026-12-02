import React from 'react';
import { ChevronDown, ChevronUp, Code2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface CollapsibleUbpSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  fileName: string;
  totalLines: number;
  children: React.ReactNode;
}

export const CollapsibleUbpSection: React.FC<CollapsibleUbpSectionProps> = ({
  isOpen,
  onToggle,
  fileName,
  totalLines,
  children,
}) => {
  const { t } = useLanguage();

  return (
    <div id="code-smalltalk" className="scroll-mt-20 space-y-3">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <Code2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
              {t('Code .ubp', '.ubp Code')} ({fileName})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isOpen
                ? t(
                    `Code source Smalltalk MicroBlocks affiché (${totalLines} lignes).`,
                    `MicroBlocks Smalltalk source code visible (${totalLines} lines).`
                  )
                : t(
                    `Section masquée par défaut · ${totalLines} lignes Smalltalk MicroBlocks prêtes à consulter ou copier.`,
                    `Hidden by default · ${totalLines} lines of MicroBlocks Smalltalk ready to inspect or copy.`
                  )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            isOpen
              ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
          }`}
        >
          {isOpen ? (
            <>
              <ChevronUp className="w-4 h-4" />
              <span>{t('Masquer le code .ubp', 'Hide .ubp code')}</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              <span>{t('Ouvrir le code .ubp', 'Open .ubp code')}</span>
            </>
          )}
        </button>
      </div>

      {isOpen && children}
    </div>
  );
};
