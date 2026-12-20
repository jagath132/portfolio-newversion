import type { SiteSettings } from './data/siteSettings.js';

export interface EducationItem {
  id: string;
  degree: string;
  field: string;
  duration: string;
  institution: string;
  description: string;
  achievements: string[];
}

export interface SkillItem {
  name: string;
  iconName: string;
  level: number; // 1-100
  color: string;
}

export interface SkillCategory {
  id: string;
  category: string;
  skills: SkillItem[];
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  location?: string;
  summary: string;
  bulletPoints: string[];
  techStack: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  tags: string[];
  image: string;
  imageAlt?: string;
  featured?: boolean;
  contribution?: string;
  metricNote?: string;
  description: string;
  fullDetails: {
    overview: string;
    keyFeatures: string[];
    metrics: { label: string; value: string }[];
    architecture: string;
  };
  demoUrl?: string;
  githubUrl?: string;
}

export interface PortfolioData {
  personalInfo: {
    name: string;
    title: string;
    shortBio: string;
    fullAbout: string;
    highlights: { label: string; value: string }[];
    socials: Record<'github' | 'linkedin' | 'twitter' | 'email' | 'telegram', string>;
    resumeUrl?: string;
    availability?: string;
  };
  educationData: EducationItem[];
  skillsCategories: SkillCategory[];
  experienceData: ExperienceItem[];
  projectsData: ProjectItem[];
  site?: SiteSettings;
}

export interface PortfolioSnapshot {
  data: PortfolioData;
  revision: string;
}
