import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

export function renderSafeMarkdown(markdown: string | null | undefined): string {
  if (!markdown) return '';
  const trimmed = markdown.slice(0, 12000);
  const rawHtml = marked.parse(trimmed, { async: false, gfm: true, breaks: false }) as string;
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'p',
      'br',
      'hr',
      'ul',
      'ol',
      'li',
      'strong',
      'em',
      'code',
      'pre',
      'blockquote',
      'a',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    allowedAttributes: {
      a: ['href', 'rel', 'target'],
      code: ['class'],
    },
    allowedSchemes: ['https', 'http'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', {
        target: '_blank',
        rel: 'noopener noreferrer nofollow',
      }),
    },
  });
}
