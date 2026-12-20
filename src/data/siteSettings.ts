import type { PortfolioData } from '../types.js';

export const sectionIds = ['about', 'education', 'skills', 'experience', 'projects', 'contact'] as const;
export type SectionId = (typeof sectionIds)[number];
export const portfolioPublishChannel = 'portfolio-published';

export interface SectionSettings {
  visible: boolean;
  inNavigation: boolean;
  navigationLabel: string;
  eyebrow: string;
  title: string;
  accent: string;
}

export interface MediaSettings {
  mode: 'animated' | 'poster' | 'off';
  poster: string;
  video: string;
  fallbackVideo: string;
  webgl: boolean;
  opacity: number;
}

export interface SiteSettings {
  sectionOrder: SectionId[];
  sections: Record<SectionId, SectionSettings>;
  header: { visible: boolean; mark: boolean; logo: string; contactLabel: string; contactHref: string };
  hero: {
    visible: boolean;
    introduction: string;
    eyebrow: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    aboutLabel: string;
    resumeLabel: string;
    showHighlights: boolean;
    showOutline: boolean;
    showOrbit: boolean;
    orbitSkills: string[];
    media: MediaSettings;
  };
  about: { cards: { id: string; title: string; description: string; iconName: string }[]; showHighlights: boolean };
  skills: { searchLabel: string; allLabel: string; emptyText: string; showLevels: boolean; useSkillColors: boolean };
  experience: { expandLabel: string; collapseLabel: string };
  projects: { buttonLabel: string };
  contact: {
    intro: string;
    mode: 'form' | 'link' | 'off';
    link: string;
    buttonLabel: string;
    closeLabel: string;
    formTitle: string;
    nameLabel: string;
    emailLabel: string;
    subjectLabel: string;
    messageLabel: string;
    submitLabel: string;
    subjectOptions: { value: string; label: string }[];
    successTitle: string;
    successMessage: string;
    closeAfter: number;
    media: MediaSettings;
  };
  footer: {
    visible: boolean;
    showBio: boolean;
    bio: string;
    portfolioLabel: string;
    connectLabel: string;
    resumeLabel: string;
    backLabel: string;
    links: { id: string; label: string; href: string }[];
  };
  theme: {
    background: string;
    panel: string;
    raisedPanel: string;
    text: string;
    muted: string;
    silver: string;
    accent: string;
    accentHover: string;
    blue: string;
    heroText: string;
    font: 'inter-tight' | 'system';
    italicFont: 'newsreader' | 'georgia';
    width: number;
    radius: number;
    spacing: number;
    reveal: boolean;
  };
  seo: { title: string; description: string; image: string; favicon: string };
}

const section = (navigationLabel: string, title: string, accent: string, eyebrow = ''): SectionSettings =>
  ({ visible: true, inNavigation: true, navigationLabel, title, accent, eyebrow });

const rings: MediaSettings = {
  mode: 'animated',
  poster: '/media/metal-rings.jpg',
  video: 'https://www.draftly.space/preset-sites/linkworks/media/metal-rings.mp4',
  fallbackVideo: '/media/metal-rings.mp4',
  webgl: true,
  opacity: 100,
};

export const defaultSiteSettings: SiteSettings = {
  sectionOrder: [...sectionIds],
  sections: {
    about: section('About', 'Data and', 'automation.', 'About me'),
    education: section('Education', 'My', 'education.'),
    skills: section('Skills', 'Tools I', 'work with.', 'Technical skills'),
    experience: section('Experience', 'My', 'experience.'),
    projects: section('Projects', 'Selected', 'projects.', 'Case studies'),
    contact: section('Contact', "Let's", 'connect.'),
  },
  header: { visible: true, mark: true, logo: '', contactLabel: 'Contact me', contactHref: '#contact' },
  hero: {
    visible: true,
    introduction: "Hi, I'm",
    eyebrow: '',
    primaryLabel: 'View my work',
    primaryHref: '#projects',
    secondaryLabel: 'Contact me',
    secondaryHref: '#contact',
    aboutLabel: 'About me',
    resumeLabel: 'View résumé',
    showHighlights: true,
    showOutline: true,
    showOrbit: true,
    orbitSkills: ['Python', 'SQL', 'Power BI', 'Excel', 'n8n', 'Power Automate', 'Selenium', 'Git', 'Tableau', 'Zoho CRM'],
    media: rings,
  },
  about: {
    cards: [
      { id: 'sql', iconName: 'Database', title: 'SQL & Data Engineering', description: 'Query optimization, multi-source log aggregation, relational schemas' },
      { id: 'automation', iconName: 'Workflow', title: 'Process Automation', description: 'n8n workflows, Power Apps, REST webhooks, manual task reduction' },
      { id: 'analytics', iconName: 'BarChart3', title: 'BI & Analytics', description: 'Power BI dashboards, DAX measures, executive KPIs, trend reporting' },
      { id: 'testing', iconName: 'ShieldCheck', title: 'QA & Security Ops', description: 'Selenium automated test suites, SOC log analysis, incident triage' },
    ],
    showHighlights: true,
  },
  skills: { searchLabel: 'Search skills', allLabel: 'All skills', emptyText: 'No skills match your search.', showLevels: false, useSkillColors: false },
  experience: { expandLabel: 'View achievements', collapseLabel: 'Less details' },
  projects: { buttonLabel: 'View case study' },
  contact: {
    intro: 'Get in touch about process automation, Power BI dashboards, SQL engineering, or full-time roles.',
    mode: 'form',
    link: '',
    buttonLabel: 'Connect',
    closeLabel: 'Hide contact form',
    formTitle: 'Send a direct message',
    nameLabel: 'Your name',
    emailLabel: 'Your email',
    subjectLabel: 'Inquiry subject',
    messageLabel: 'Message details',
    submitLabel: 'Submit message',
    subjectOptions: [
      { value: 'Process Automation', label: 'Process Automation (n8n / Power Apps)' },
      { value: 'Data Analytics', label: 'Data Analytics & Power BI Dashboards' },
      { value: 'SQL Engineering', label: 'SQL Query Optimization / Database Management' },
      { value: 'Full-Time / Contract Role', label: 'Full-Time / Contract Hiring Role' },
      { value: 'General Inquiry', label: 'General Inquiry' },
    ],
    successTitle: 'Message delivered',
    successMessage: 'Thank you {name}! Your message regarding "{subject}" has been sent successfully.',
    closeAfter: 3500,
    media: { ...rings, opacity: 48 },
  },
  footer: {
    visible: true, showBio: true, bio: '', portfolioLabel: 'Portfolio',
    connectLabel: 'Connect', resumeLabel: 'Résumé', backLabel: 'Back to top', links: [],
  },
  theme: {
    background: '#08111F', panel: '#0C1A2E', raisedPanel: '#101F36', text: '#F4F7FA', muted: '#A9B6C6',
    silver: '#CBD3DC', accent: '#E58A3A', accentHover: '#FF9F4D', blue: '#3C78D8',
    heroText: '#F6EDDF', font: 'inter-tight', italicFont: 'newsreader',
    width: 1200, radius: 16, spacing: 100, reveal: true,
  },
  seo: { title: '', description: '', image: '/media/metal-rings.jpg', favicon: '/favicon.png' },
};

export function siteSettings(data: Pick<PortfolioData, 'site'>): SiteSettings {
  return data.site ?? defaultSiteSettings;
}

export function sectionLinks(settings: SiteSettings) {
  return settings.sectionOrder.filter(id => settings.sections[id].visible && settings.sections[id].inNavigation)
    .map(id => ({ id, label: settings.sections[id].navigationLabel }));
}

export function visibleHref(href: string, settings: SiteSettings): string | undefined {
  if (!href || href === '#') return;
  if (!href.startsWith('#') || href === '#top') return href;
  const id = sectionIds.find(id => href === '#' + id);
  return id && settings.sections[id].visible ? href : undefined;
}
