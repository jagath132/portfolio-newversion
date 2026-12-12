import type { CSSProperties } from 'react';
import type { PortfolioData } from '../types';
import { siteSettings, type SiteSettings } from './siteSettings';
import { publicLink } from './schema';

function luminance(hex: string) {
  const color = hex.slice(1).match(/../g)!.map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  return .2126 * color[0] + .7152 * color[1] + .0722 * color[2];
}

export function themeStyle(settings: SiteSettings): CSSProperties {
  const theme = settings.theme;
  const accentLight = luminance(theme.accent) > .18;
  const hoverLight = luminance(theme.accentHover) > .18;
  return {
    '--bg': theme.background,
    '--bg-2': theme.panel,
    '--bg-3': theme.raisedPanel,
    '--fg': theme.text,
    '--paper': theme.heroText,
    '--muted': theme.muted,
    '--silver': theme.silver,
    '--accent': theme.accent,
    '--accent-bright': theme.accentHover,
    '--blue': theme.blue,
    '--button-ink': accentLight ? '#08111F' : '#F4F7FA',
    '--button-hover-ink': hoverLight ? '#08111F' : '#F4F7FA',
    '--font-text': theme.font === 'inter-tight' ? "'Inter Tight', system-ui, sans-serif" : 'system-ui, sans-serif',
    '--font-serif': theme.italicFont === 'newsreader' ? "'Newsreader', Georgia, serif" : 'Georgia, serif',
    '--content-width': `${theme.width}px`,
    '--radius': `${theme.radius}px`,
    '--spacing-scale': theme.spacing / 100,
    '--header-height': settings.header.visible ? '69px' : '0px',
    colorScheme: luminance(theme.background) > .45 ? 'light' : 'dark',
  } as CSSProperties;
}

export function pageMetadata(data: PortfolioData, pathname = '/') {
  const settings = siteSettings(data);
  const slug = pathname.match(/^\/projects\/([a-z0-9-]+)\/?$/)?.[1];
  const project = settings.sections.projects.visible ? data.projectsData.find(item => item.id === slug) : undefined;
  const { seo, theme } = settings;
  const title = seo.title || [data.personalInfo.name, data.personalInfo.title.replace(/\s*\|\s*/g, ' · ')].filter(Boolean).join(' | ');
  return {
    title: project ? `${project.title} | ${data.personalInfo.name}` : title,
    description: project?.description || seo.description || data.personalInfo.shortBio,
    image: publicLink(project?.image, true) ?? (publicLink(seo.image, true) || '/media/metal-rings.jpg'),
    favicon: publicLink(seo.favicon, true) || '/favicon.png',
    type: project ? 'article' : 'website',
    themeColor: theme.background,
  };
}
