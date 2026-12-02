import React, { useEffect } from 'react';
import { ArrowLeft, Cpu } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { LanguageToggle } from './LanguageToggle';

interface SimulatorPageLayoutProps {
  projectName: string;
  title: string;
  subtitle?: string;
  onBackToProject: () => void;
  children: React.ReactNode;
}

export const SimulatorPageLayout: React.FC<SimulatorPageLayoutProps> = ({
  projectName,
  title,
  subtitle,
  onBackToProject,
  children,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onBackToProject();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBackToProject]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToProject}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/80 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('Retour au projet', 'Back to project')}</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 min-w-0">
            <Cpu className="w-4 h-4 text-blue-700 shrink-0" />
            <span className="font-semibold text-slate-900 truncate">{projectName}</span>
            <span aria-hidden="true">·</span>
            <span className="hidden sm:inline font-sans font-medium text-blue-700 whitespace-nowrap">
              {t('Simulateur', 'Simulator')}
            </span>
          </div>

          <div className="shrink-0">
            <LanguageToggle />
          </div>
        </div>
      </header>

      {/* Main Dedicated Simulator Content */}
      <main className="max-w-5xl w-full mx-auto px-6 py-8 space-y-6 flex-1">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">{subtitle}</p>
          )}
        </div>

        <div className="space-y-6">{children}</div>

        <div className="pt-4 border-t border-slate-200 flex justify-start">
          <button
            type="button"
            onClick={onBackToProject}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('Retour au projet', 'Back to project')}</span>
          </button>
        </div>
      </main>
    </div>
  );
};
