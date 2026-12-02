import React, { useRef, useState } from 'react';
import {
  Bold,
  Code,
  CornerDownLeft,
  Eye,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pencil,
  Underline,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { SafeHtmlContent } from './SafeHtmlContent';

interface BasicHtmlEditorProps {
  id?: string;
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  rows?: number;
  compact?: boolean;
}

export const BasicHtmlEditor: React.FC<BasicHtmlEditorProps> = ({
  id,
  value,
  onChange,
  placeholder,
  rows = 4,
  compact = false,
}) => {
  const { t } = useLanguage();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isLinkBarOpen, setIsLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState<string | null>(null);

  const applyWrap = (openTag: string, closeTag: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${openTag}${fallbackText}${closeTag}`);
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next = `${value.slice(0, start)}${openTag}${selected}${closeTag}${value.slice(end)}`;
    onChange(next);

    const nextSelectionStart = start + openTag.length;
    const nextSelectionEnd = nextSelectionStart + selected.length;
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextSelectionStart, nextSelectionEnd);
    });
  };

  const applyList = (tag: 'ul' | 'ol') => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end).trim();
    const items = selected
      ? selected
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [t('Élément 1', 'Item 1'), t('Élément 2', 'Item 2')];
    const listHtml = `<${tag}>\n${items.map((item) => `  <li>${item}</li>`).join('\n')}\n</${tag}>`;
    const next = `${value.slice(0, start)}${listHtml}${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el?.focus();
    });
  };

  const applyLineBreak = () => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const insert = '<br>\n';
    const next = `${value.slice(0, start)}${insert}${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const pos = start + insert.length;
        el.setSelectionRange(pos, pos);
      }
    });
  };

  const handleInsertLink = () => {
    const trimmed = linkUrl.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('INVALID_PROTOCOL');
      }
      const safeHref = parsed.href.replace(/"/g, '&quot;');
      setLinkError(null);
      setIsLinkBarOpen(false);
      setLinkUrl('https://');
      applyWrap(`<a href="${safeHref}">`, '</a>', t('lien', 'link'));
    } catch {
      setLinkError(
        t('Entrez une URL valide commençant par https:// ou http://', 'Enter a valid https:// or http:// URL')
      );
    }
  };

  const toolBtnClass =
    'p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors disabled:opacity-40';

  return (
    <div className="border border-slate-300 rounded-lg bg-white overflow-hidden focus-within:ring-2 focus-within:ring-blue-600 focus-within:border-blue-600">
      {/* Formatting Toolbar */}
      <div className="px-2 py-1.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            disabled={showPreview}
            onClick={() => applyWrap('<strong>', '</strong>', t('texte en gras', 'bold text'))}
            className={toolBtnClass}
            title={t('Gras (<strong>)', 'Bold (<strong>)')}
            aria-label={t('Gras', 'Bold')}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={showPreview}
            onClick={() => applyWrap('<em>', '</em>', t('texte en italique', 'italic text'))}
            className={toolBtnClass}
            title={t('Italique (<em>)', 'Italic (<em>)')}
            aria-label={t('Italique', 'Italic')}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={showPreview}
            onClick={() => applyWrap('<u>', '</u>', t('texte souligné', 'underlined text'))}
            className={toolBtnClass}
            title={t('Souligné (<u>)', 'Underline (<u>)')}
            aria-label={t('Souligné', 'Underline')}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={showPreview}
            onClick={() => applyWrap('<code>', '</code>', 'GPIO 13')}
            className={toolBtnClass}
            title={t('Code en ligne (<code>)', 'Inline code (<code>)')}
            aria-label={t('Code', 'Code')}
          >
            <Code className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-slate-200 mx-1" aria-hidden="true" />

          <button
            type="button"
            disabled={showPreview}
            onClick={() => applyList('ul')}
            className={toolBtnClass}
            title={t('Liste à puces (<ul>)', 'Bulleted list (<ul>)')}
            aria-label={t('Liste à puces', 'Bulleted list')}
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={showPreview}
            onClick={() => applyList('ol')}
            className={toolBtnClass}
            title={t('Liste numérotée (<ol>)', 'Numbered list (<ol>)')}
            aria-label={t('Liste numérotée', 'Numbered list')}
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={showPreview}
            onClick={applyLineBreak}
            className={toolBtnClass}
            title={t('Saut de ligne (<br>)', 'Line break (<br>)')}
            aria-label={t('Saut de ligne', 'Line break')}
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={showPreview}
            onClick={() => {
              setIsLinkBarOpen((prev) => !prev);
              setLinkError(null);
            }}
            className={`${toolBtnClass} ${isLinkBarOpen ? 'bg-blue-100 text-blue-700' : ''}`}
            title={t('Insérer un lien (<a>)', 'Insert link (<a>)')}
            aria-label={t('Insérer un lien', 'Insert link')}
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowPreview((prev) => !prev);
            setIsLinkBarOpen(false);
          }}
          className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
            showPreview
              ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {showPreview ? (
            <>
              <Pencil className="w-3 h-3" />
              <span>{t('HTML', 'HTML')}</span>
            </>
          ) : (
            <>
              <Eye className="w-3 h-3" />
              <span>{t('Aperçu', 'Preview')}</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Link Input Bar */}
      {isLinkBarOpen && !showPreview && (
        <div className="px-2.5 py-2 bg-blue-50/60 border-b border-blue-200 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://microblocks.fun"
              aria-label={t('URL du lien', 'Link URL')}
              className="flex-1 min-w-0 px-2 py-1 text-xs text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="button"
              onClick={handleInsertLink}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-700 rounded hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t('Insérer', 'Insert')}
            </button>
          </div>
          {linkError && <p className="text-[11px] text-red-700">{linkError}</p>}
        </div>
      )}

      {/* Editor Area or Safe HTML Preview */}
      {showPreview ? (
        <div
          className={`${
            compact ? 'px-2.5 py-2 text-xs min-h-[76px]' : 'px-3 py-2.5 text-sm min-h-[104px]'
          } text-slate-700 leading-relaxed bg-white`}
        >
          {value.trim() ? (
            <SafeHtmlContent html={value} />
          ) : (
            <span className="text-slate-400 italic">
              {t('Aucun contenu à afficher.', 'Nothing to preview.')}
            </span>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          id={id}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full block font-mono ${
            compact ? 'px-2.5 py-2 text-xs' : 'px-3 py-2.5 text-xs sm:text-sm'
          } text-slate-800 bg-white focus:outline-none resize-y leading-relaxed`}
        />
      )}
    </div>
  );
};
