import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { buildMicroBlocksUrl } from '../lib/microblocksUrl';
import { GeneratedQliicUbp, QliicBlockId, QliicModuleKey } from '../types/qliicBase';

interface QliicBaseSmalltalkViewerProps {
  ubp: GeneratedQliicUbp;
  selectedBlockId: QliicBlockId;
  activeBlockId?: QliicBlockId | null;
  onDownload: () => void;
}

const KEYWORDS = new Set([
  'module',
  'author',
  'version',
  'depends',
  'choices',
  'comment',
  'description',
  'variables',
  'script',
  'spec',
  'to',
  'whenStarted',
  'analogReadOp',
  'analogWriteOp',
  'digitalReadOp',
  'digitalWriteOp',
  'forever',
  'if',
  'else',
  'for',
  'repeat',
  'repeatUntil',
  'local',
  'return',
  'waitMillis',
  'true',
  'false',
  'not',
  'and',
  'or',
]);

function renderHighlightedLine(line: string): React.ReactNode {
  const tokenRegex = /('(?:''|[^'])*'|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <span key={`p-${keyIdx++}`} className="text-slate-400">
          {line.slice(lastIndex, match.index)}
        </span>
      );
    }

    const token = match[0];
    if (token.startsWith("'")) {
      const isPrimitive = token.startsWith("'[") && token.endsWith("]'");
      parts.push(
        <span
          key={`t-${keyIdx++}`}
          className={isPrimitive ? 'text-sky-300 font-medium' : 'text-emerald-300'}
        >
          {token}
        </span>
      );
    } else if (/^\d+$/.test(token)) {
      parts.push(
        <span key={`t-${keyIdx++}`} className="text-amber-300">
          {token}
        </span>
      );
    } else if (KEYWORDS.has(token)) {
      parts.push(
        <span key={`t-${keyIdx++}`} className="text-violet-300 font-semibold">
          {token}
        </span>
      );
    } else {
      parts.push(
        <span key={`t-${keyIdx++}`} className="text-slate-100">
          {token}
        </span>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(
      <span key={`tail-${keyIdx++}`} className="text-slate-400">
        {line.slice(lastIndex)}
      </span>
    );
  }

  return parts.length > 0 ? parts : '\u00A0';
}

export const QliicBaseSmalltalkViewer: React.FC<QliicBaseSmalltalkViewerProps> = ({
  ubp,
  selectedBlockId,
  activeBlockId = null,
  onDownload,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<QliicModuleKey>('all');
  const [copied, setCopied] = useState(false);
  const microBlocksUrl = useMemo(
    () => buildMicroBlocksUrl(ubp.scriptsSource),
    [ubp.scriptsSource]
  );

  const displayedView = useMemo(() => {
    if (activeTab === 'all') {
      return {
        startLine: 1,
        lines: ubp.fullSource.split('\n'),
        copyText: ubp.fullSource,
      };
    }
    const section = ubp.sections[activeTab];
    return {
      startLine: section.startLine,
      lines: section.content.split('\n'),
      copyText: section.content,
    };
  }, [activeTab, ubp]);

  const selectedRange = ubp.blockMappings[selectedBlockId];
  const activeRange = activeBlockId ? ubp.blockMappings[activeBlockId] : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedView.copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = displayedView.copyText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const tabs: Array<{ id: QliicModuleKey; label: string }> = [
    { id: 'all', label: `${t('Complet', 'Full')} (${ubp.totalLines} L)` },
    { id: 'main', label: 'main' },
    { id: 'oled', label: 'OLED Graphics' },
  ];

  return (
    <section
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Fichier Smalltalk', 'Smalltalk File')} ({ubp.fileName})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              'Format GP / Smalltalk MicroBlocks prêt à importer · Librairie officielle OLED Graphics v1.24 incluse (main, OLED Graphics)',
              'Import-ready MicroBlocks GP / Smalltalk format · Official OLED Graphics v1.24 library included (main, OLED Graphics)'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={microBlocksUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t('Ouvrir dans MicroBlocks', 'Open in MicroBlocks')}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('Copié', 'Copied')}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{t('Copier', 'Copy')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('Télécharger .ubp', 'Download .ubp')}</span>
          </button>
        </div>
      </div>

      {/* Module tabs */}
      <div className="px-5 py-2 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={t('Modules Smalltalk qliic-led', 'qliic-led Smalltalk modules')}
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Code viewport */}
      <div className="bg-[#0F172A] text-slate-100 overflow-x-auto flex-1 max-h-[540px] overflow-y-auto">
        <pre className="py-4 text-[12px] leading-6 font-mono">
          {displayedView.lines.map((line, index) => {
            const lineNum = displayedView.startLine + index;
            const isExecuting =
              activeRange !== null &&
              lineNum >= activeRange.startLine &&
              lineNum <= activeRange.endLine;
            const isSelected =
              lineNum >= selectedRange.startLine && lineNum <= selectedRange.endLine;

            return (
              <div
                key={lineNum}
                className={`flex px-4 transition-colors duration-150 ${
                  isExecuting
                    ? 'bg-amber-400/20'
                    : isSelected
                    ? 'bg-sky-500/20'
                    : 'hover:bg-white/[0.03]'
                }`}
              >
                <span
                  className={`select-none w-10 pr-3 text-right tabular-nums shrink-0 ${
                    isExecuting
                      ? 'text-amber-300 font-semibold'
                      : isSelected
                      ? 'text-sky-300 font-semibold'
                      : 'text-slate-500'
                  }`}
                >
                  {lineNum}
                </span>
                <code className="whitespace-pre flex-1">{renderHighlightedLine(line)}</code>
              </div>
            );
          })}
        </pre>
      </div>
    </section>
  );
};
