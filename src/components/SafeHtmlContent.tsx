import React from 'react';

const BLOCKED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'textarea',
  'button',
  'select',
  'option',
  'svg',
  'math',
  'meta',
  'link',
  'base',
  'template',
  'noscript',
]);

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'code',
  'ul',
  'ol',
  'li',
  'a',
  'h3',
  'h4',
  'blockquote',
  'span',
  'div',
]);

function sanitizeHref(rawHref: string | null): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

function renderDomNode(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (BLOCKED_TAGS.has(tag)) {
    return null;
  }

  const children = Array.from(el.childNodes).map((child, idx) =>
    renderDomNode(child, `${key}-${idx}`)
  );

  if (!ALLOWED_TAGS.has(tag)) {
    return <React.Fragment key={key}>{children}</React.Fragment>;
  }

  switch (tag) {
    case 'br':
      return <br key={key} />;
    case 'p':
      return (
        <p key={key} className="mb-1.5 last:mb-0">
          {children}
        </p>
      );
    case 'div':
      return (
        <div key={key} className="mb-1 last:mb-0">
          {children}
        </div>
      );
    case 'strong':
    case 'b':
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {children}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    case 'u':
      return (
        <u key={key} className="underline underline-offset-2">
          {children}
        </u>
      );
    case 's':
      return (
        <s key={key} className="line-through">
          {children}
        </s>
      );
    case 'code':
      return (
        <code
          key={key}
          className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[0.92em] text-slate-800"
        >
          {children}
        </code>
      );
    case 'ul':
      return (
        <ul key={key} className="list-disc pl-5 my-1.5 space-y-0.5">
          {children}
        </ul>
      );
    case 'ol':
      return (
        <ol key={key} className="list-decimal pl-5 my-1.5 space-y-0.5">
          {children}
        </ol>
      );
    case 'li':
      return <li key={key}>{children}</li>;
    case 'h3':
      return (
        <h3 key={key} className="font-bold text-slate-900 mt-2 mb-1">
          {children}
        </h3>
      );
    case 'h4':
      return (
        <h4 key={key} className="font-semibold text-slate-900 mt-1.5 mb-0.5">
          {children}
        </h4>
      );
    case 'blockquote':
      return (
        <blockquote
          key={key}
          className="border-l-2 border-blue-400 pl-3 my-1.5 text-slate-600 italic"
        >
          {children}
        </blockquote>
      );
    case 'a': {
      const safeUrl = sanitizeHref(el.getAttribute('href'));
      if (!safeUrl) {
        return <span key={key}>{children}</span>;
      }
      return (
        <a
          key={key}
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-700 underline underline-offset-2 hover:text-blue-800"
        >
          {children}
        </a>
      );
    }
    case 'span':
    default:
      return <span key={key}>{children}</span>;
  }
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  BLOCKED_TAGS.forEach((tag) => {
    doc.body.querySelectorAll(tag).forEach((el) => el.remove());
  });
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

interface SafeHtmlContentProps {
  html: string;
  className?: string;
}

export const SafeHtmlContent: React.FC<SafeHtmlContentProps> = ({ html, className = '' }) => {
  if (!html) return null;

  const hasBlockTags = /<(p|div|ul|ol|li|h3|h4|blockquote|br)\b/i.test(html);

  if (typeof DOMParser === 'undefined') {
    return <div className={className}>{stripHtmlToText(html)}</div>;
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const nodes = Array.from(doc.body.childNodes).map((child, idx) =>
    renderDomNode(child, `safe-${idx}`)
  );

  return (
    <div className={`${className} ${hasBlockTags ? '' : 'whitespace-pre-line'}`.trim()}>
      {nodes}
    </div>
  );
};
