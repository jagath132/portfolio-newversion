import { pageMetadata } from '../src/data/sitePresentation';
import type { PortfolioData } from '../src/types';

const escape = (value: string) => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]!);

export function withPortfolioMetadata(html: string, data: PortfolioData, pathname: string, origin?: string) {
  const metadata = pageMetadata(data, pathname);
  const canonical = origin ? new URL(pathname, origin).href : undefined;
  const image = origin ? new URL(metadata.image, origin).href : metadata.image;
  const tags = [
    `<title>${escape(metadata.title)}</title>`,
    `<meta name="description" content="${escape(metadata.description)}" />`,
    `<meta name="theme-color" content="${escape(metadata.themeColor)}" />`,
    `<link rel="icon" href="${escape(metadata.favicon)}" />`,
    `<meta property="og:type" content="${metadata.type}" />`,
    `<meta property="og:title" content="${escape(metadata.title)}" />`,
    `<meta property="og:description" content="${escape(metadata.description)}" />`,
    `<meta property="og:image" content="${escape(image)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ];
  if (canonical) {
    tags.push(`<link rel="canonical" href="${escape(canonical)}" />`, `<meta property="og:url" content="${escape(canonical)}" />`);
  }
  return html.replace(/<!-- page-metadata -->[\s\S]*?<!-- \/page-metadata -->/,
    () => `<!-- page-metadata -->\n    ${tags.join('\n    ')}\n    <!-- /page-metadata -->`);
}
