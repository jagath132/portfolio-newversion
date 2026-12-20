import type { PortfolioData, PortfolioSnapshot } from '../types.js';
import { iconNames } from './iconNames.js';
import { sectionIds } from './siteSettings.js';

type Rule = (value: unknown, path: string) => string | undefined;

function string(max: number, pattern?: RegExp, required = false): Rule {
  return (value, path) =>
    typeof value !== 'string' || value.length > max || (required && !value.trim()) ||
    (value !== '' && pattern && !pattern.test(value))
      ? `${path} has an invalid value.` : undefined;
}

function optional(rule: Rule): Rule {
  return (value, path) => value === undefined ? undefined : rule(value, path);
}

function object(fields: Record<string, Rule>): Rule {
  return (value, path) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return `${path} must be an object.`;
    }
    const record = value as Record<string, unknown>;
    for (const [key, rule] of Object.entries(fields)) {
      const issue = rule(record[key], `${path}.${key}`);
      if (issue) return issue;
    }
  };
}

function list(rule: Rule, uniqueById = false): Rule {
  return (value, path) => {
    if (!Array.isArray(value) || value.length > 80) return `${path} must contain at most 80 items.`;
    const ids = new Set<string>();
    for (const [index, item] of value.entries()) {
      const issue = rule(item, `${path}[${index}]`);
      if (issue) return issue;
      if (uniqueById) {
        if (ids.has(item.id)) return `${path} contains a duplicate ID.`;
        ids.add(item.id);
      }
    }
  };
}

export const validEmail = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
export const validSlug = /^[a-z0-9][a-z0-9-]{0,79}$/;
const short = string(240);
const long = string(8000);
const title = string(240, undefined, true);
const id = string(80, validSlug, true);
const metric = object({ label: short, value: short });
const icon: Rule = (value, path) => typeof value === 'string' && iconNames.some(name => name === value)
  ? undefined : `${path} must be selected from the icon list.`;

export function publicLink(value?: string, allowLocal = false, allowEmail = false): string | undefined {
  if (!value || value === '#' || /[\s\\\u0000-\u001f]/.test(value)) return;
  if (allowLocal && /^\/(?!\/)/.test(value)) return value;
  if (allowEmail && value.startsWith('mailto:') && validEmail.test(value.slice(7)) && !/[?#]/.test(value.slice(7))) {
    return value;
  }
  try {
    const url = new URL(value);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href;
  } catch {
    return;
  }
}

const link = (local = false, email = false): Rule => (value, path) =>
  typeof value === 'string' && value.length <= 2048 && (value === '' || value === '#' || publicLink(value, local, email))
    ? undefined : `${path} must be a valid URL.`;

const bool: Rule = (value, path) => typeof value === 'boolean' ? undefined : `${path} must be true or false.`;
const choose = (options: readonly string[]): Rule => (value, path) =>
  typeof value === 'string' && options.includes(value) ? undefined : `${path} must be selected from the list.`;
const integer = (min: number, max: number): Rule => (value, path) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? undefined : `${path} must be between ${min} and ${max}.`;
const color = string(7, /^#[\da-f]{6}$/i, true);
const siteLink: Rule = (value, path) =>
  typeof value === 'string' && (value === '#top' || sectionIds.some(id => value === '#' + id))
    ? undefined : link(true, true)(value, path);
const sectionOrder: Rule = (value, path) =>
  Array.isArray(value) && value.length === sectionIds.length && sectionIds.every(id => value.includes(id))
    ? undefined : `${path} must list each section once.`;
const pageSection = object({ visible: bool, inNavigation: bool, navigationLabel: title, eyebrow: short, title: short, accent: short });
const rings = object({
  mode: choose(['animated', 'poster', 'off']), poster: link(true), video: link(true),
  fallbackVideo: link(true), webgl: bool, opacity: integer(0, 100),
});
const subject = string(120, /^[^\r\n]+$/, true);
const subjects: Rule = (value, path) => {
  const issue = list(object({ value: subject, label: title }))(value, path);
  if (issue) return issue;
  const options = value as { value: string }[];
  if (new Set(options.map(option => option.value)).size !== options.length) return `${path} contains duplicate subjects.`;
};
const site = object({
  sectionOrder,
  sections: object(Object.fromEntries(sectionIds.map(id => [id, pageSection]))),
  header: object({ visible: bool, mark: bool, logo: link(true), contactLabel: short, contactHref: siteLink }),
  hero: object({
    visible: bool, introduction: short, eyebrow: short, primaryLabel: short, primaryHref: siteLink,
    secondaryLabel: short, secondaryHref: siteLink, aboutLabel: short, resumeLabel: short, showHighlights: bool,
    showOutline: bool, showOrbit: bool, orbitSkills: list(short), media: rings,
  }),
  about: object({ cards: list(object({ id, title, iconName: icon, description: long }), true), showHighlights: bool }),
  skills: object({ searchLabel: title, allLabel: title, emptyText: short, showLevels: bool, useSkillColors: bool }),
  experience: object({ expandLabel: title, collapseLabel: title }),
  projects: object({ buttonLabel: title }),
  contact: object({
    intro: long, mode: choose(['form', 'link', 'off']), link: siteLink, buttonLabel: title, closeLabel: title,
    formTitle: title, nameLabel: title, emailLabel: title, subjectLabel: title, messageLabel: title, submitLabel: title,
    subjectOptions: subjects, successTitle: title, successMessage: long, closeAfter: integer(0, 30_000), media: rings,
  }),
  footer: object({
    visible: bool, showBio: bool, bio: long, portfolioLabel: short, connectLabel: short, resumeLabel: short,
    backLabel: short, links: list(object({ id, label: title, href: siteLink }), true),
  }),
  theme: object({
    background: color, panel: color, raisedPanel: color, text: color, muted: color, silver: color, accent: color, accentHover: color,
    blue: color, heroText: color, font: choose(['inter-tight', 'system']), italicFont: choose(['newsreader', 'georgia']),
    width: integer(800, 1600), radius: integer(0, 36), spacing: integer(50, 150), reveal: bool,
  }),
  seo: object({ title: short, description: string(320), image: link(true), favicon: link(true) }),
});

const portfolio = object({
  site: optional(site),
  personalInfo: object({
    name: title, title, shortBio: long, fullAbout: long, highlights: list(metric),
    socials: object({ github: link(), linkedin: link(), twitter: link(), email: link(false, true), telegram: link() }),
    resumeUrl: optional(link(true)),
    availability: optional(short),
  }),
  educationData: list(object({ id, degree: title, field: short, duration: short, institution: short, description: long, achievements: list(long) }), true),
  skillsCategories: list(object({
    id, category: title,
    skills: list(object({
      name: title, iconName: icon, color: string(7, /^#[\da-f]{6}$/i, true),
      level: (value, path) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100
        ? undefined : `${path} must be between 1 and 100.`,
    })),
  }), true),
  experienceData: list(object({
    id, period: short, role: title, company: short, location: optional(short), summary: long,
    bulletPoints: list(long), techStack: list(short),
  }), true),
  projectsData: list(object({
    id, title, subtitle: short, tags: list(short), image: link(true), imageAlt: optional(short),
    featured: optional((value, path) => typeof value === 'boolean' ? undefined : `${path} must be true or false.`),
    contribution: optional(long), metricNote: optional(long), description: long,
    fullDetails: object({ overview: long, keyFeatures: list(long), metrics: list(metric), architecture: long }),
    demoUrl: optional(link()), githubUrl: optional(link()),
  }), true),
});

export function portfolioIssue(value: unknown) {
  return portfolio(value, 'Portfolio');
}

export function isPortfolio(value: unknown): value is PortfolioData {
  return !portfolioIssue(value);
}

export function isSnapshot(value: unknown): value is PortfolioSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const { data, revision } = value as Record<string, unknown>;
  return typeof revision === 'string' && /^[\da-f]{64}$/.test(revision) && isPortfolio(data);
}
