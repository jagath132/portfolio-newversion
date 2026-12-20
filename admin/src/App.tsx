import React, { useState, useEffect } from 'react';
import {
  Lock,
  Save,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  LogOut,
  BookOpen,
  Award,
  Zap,
  FolderGit2,
  ChevronDown,
  ChevronUp,
  Loader2,
  FolderPlus,
  MapPin,
  User,
  Share2,
  PlusCircle,
  ArrowUp,
  Sparkles,
  ShieldCheck,
  Globe,
  Sliders,
  CheckCircle2,
  X,
  Search,
  Copy,
  ExternalLink,
  HelpCircle,
  Command,
  LayoutGrid,
  Eye,
  EyeOff,
  ArrowRight
} from 'lucide-react';
import type { EducationItem, PortfolioData, SkillCategory, ExperienceItem, ProjectItem } from '../../src/types';
import { iconNames as POPULAR_SKILL_ICONS } from '../../src/data/iconNames';
import { skillIcon } from '../../src/data/skillIcons';
import { isPortfolio, isSnapshot, portfolioIssue } from '../../src/data/schema';
import { portfolioPublishChannel, siteSettings } from '../../src/data/siteSettings';
import { AssetField } from './AssetField';
import { SiteSettingsEditor, TextField, type SettingsTab, type UpdateSettings } from './SiteSettingsEditor';

const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  personalInfo: {
    name: '',
    title: '',
    shortBio: '',
    fullAbout: '',
    highlights: [],
    socials: { github: '', linkedin: '', twitter: '', email: '', telegram: '' }
  },
  educationData: [],
  skillsCategories: [],
  experienceData: [],
  projectsData: []
};

const publishedSite = new URL(import.meta.env.VITE_PUBLIC_SITE_URL || '/', window.location.origin);

async function loadPublishedPortfolio(signal: AbortSignal) {
  const response = await fetch('/api/portfolio', { signal });
  const data: unknown = await response.json();
  const etagRevision = response.headers.get('ETag')?.match(/^"([\da-f]{64})"$/)?.[1];
  const headerRevision = response.headers.get('X-Portfolio-Revision')?.match(/^[\da-f]{64}$/)?.[0];
  const revision = etagRevision || headerRevision;
  if (!response.ok) throw new Error(requestError(data, 'Failed to load portfolio data.'));
  if (!revision) throw new Error('Failed to read the portfolio revision.');
  if (!isPortfolio(data)) throw new Error('The published portfolio data is invalid.');
  return { data, revision };
}

function requestError(result: unknown, fallback: string) {
  return result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
    ? result.error : fallback;
}

export default function App() {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  
  const [data, setData] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [originalData, setOriginalData] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [revision, setRevision] = useState('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  
  const [activeTab, setActiveTab] = useState<'info' | 'skills' | 'education' | 'experience' | 'projects' | SettingsTab>('info');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const [showIconModal, setShowIconModal] = useState<boolean>(false);
  const [iconSearch, setIconSearch] = useState<string>('');
  const [copiedIcon, setCopiedIcon] = useState<string>('');
  const [targetSkillForIcon, setTargetSkillForIcon] = useState<{ catId: string; skIdx: number } | null>(null);

  const handleSelectIcon = (iconName: string) => {
    if (targetSkillForIcon) {
      handleUpdateSkill(targetSkillForIcon.catId, targetSkillForIcon.skIdx, 'iconName', iconName);
      setTargetSkillForIcon(null);
      setShowIconModal(false);
    } else {
      navigator.clipboard.writeText(iconName);
      setCopiedIcon(iconName);
      setTimeout(() => setCopiedIcon(''), 2500);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);

    async function restoreSession() {
      try {
        const response = await fetch('/api/session', { signal });
        const status = await response.json();
        if (!response.ok) throw new Error(requestError(status, 'Failed to restore the session.'));
        if (status.authorized !== true) return;
        const snapshot = await loadPublishedPortfolio(signal);
        if (controller.signal.aborted) return;
        setData(snapshot.data);
        setOriginalData(structuredClone(snapshot.data));
        setRevision(snapshot.revision);
        setIsAuthorized(true);
      } catch (error) {
        if (!controller.signal.aborted) setAuthError(error instanceof Error ? error.message : 'Connection failed.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    try { localStorage.removeItem('portfolio_admin_passcode'); } catch { /* Old credentials may not be accessible. */ }
    void restoreSession();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const timer = window.setTimeout(() => setSaveStatus('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [saveStatus]);

  const isDirty = JSON.stringify(data) !== JSON.stringify(originalData);
  const removedCategories = originalData.skillsCategories.filter(category =>
    !data.skillsCategories.some(draftCategory => draftCategory.id === category.id)
  );

  const verifyLogin = async (enteredUsername: string, enteredPassword: string) => {
    setLoading(true);
    setAuthError('');
    const signal = AbortSignal.timeout(15000);
    try {
      const response = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: enteredUsername, password: enteredPassword }),
        signal,
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(requestError(result, 'Invalid username or password.'));
      const snapshot = await loadPublishedPortfolio(signal);
      setData(snapshot.data);
      setOriginalData(structuredClone(snapshot.data));
      setRevision(snapshot.revision);
      setIsAuthorized(true);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Connection failed. Server might be offline.');
    } finally {
      setPassword('');
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() && password.trim()) {
      verifyLogin(username.trim(), password);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/session', { method: 'DELETE', signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error('Failed to sign out.');
      setIsAuthorized(false);
      setData(DEFAULT_PORTFOLIO_DATA);
      setOriginalData(DEFAULT_PORTFOLIO_DATA);
      setRevision('');
      setSaveStatus('idle');
    } catch {
      setErrorMessage('Failed to sign out. Please try again.');
      setSaveStatus('failed');
    }
  };

  const saveChanges = async () => {
    if (saveStatus === 'saving') return;
    const issue = portfolioIssue(data);
    if (issue) {
      setErrorMessage(issue);
      setSaveStatus('failed');
      return;
    }

    setSaveStatus('saving');
    setErrorMessage('');
    
    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, revision }),
        signal: AbortSignal.timeout(15000),
      });
      const result: unknown = await res.json();
      if (res.ok && isSnapshot(result)) {
        setOriginalData(result.data);
        setRevision(result.revision);
        setSaveStatus('saved');
        if (typeof BroadcastChannel === 'function') {
          const updates = new BroadcastChannel(portfolioPublishChannel);
          updates.postMessage(result.revision);
          updates.close();
        }
      } else {
        setErrorMessage(requestError(result, 'Failed to save changes.'));
        setSaveStatus('failed');
      }
    } catch (err) {
      setErrorMessage('Connection failed. Server might be offline.');
      setSaveStatus('failed');
    }
  };

  const updateSite: UpdateSettings = update => setData(previous => ({ ...previous, site: update(siteSettings(previous)) }));

  const updatePersonalInfo = (field: string, value: any) => {
    setData(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: value
      }
    }));
  };

  const updateSocials = (field: string, value: string) => {
    setData(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        socials: {
          ...prev.personalInfo.socials,
          [field]: value
        }
      }
    }));
  };

  const handleAddHighlight = () => {
    setData(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        highlights: [...prev.personalInfo.highlights, { label: '', value: '' }]
      }
    }));
  };

  const handleUpdateHighlight = (index: number, field: 'label' | 'value', value: string) => {
    const updatedHighlights = [...data.personalInfo.highlights];
    updatedHighlights[index] = { ...updatedHighlights[index], [field]: value };
    updatePersonalInfo('highlights', updatedHighlights);
  };

  const handleDeleteHighlight = (index: number) => {
    const updatedHighlights = data.personalInfo.highlights.filter((_, i) => i !== index);
    updatePersonalInfo('highlights', updatedHighlights);
  };

  const handleAddEducation = () => {
    const newItem: EducationItem = {
      id: Math.random().toString(36).substr(2, 9),
      degree: '',
      field: '',
      institution: '',
      duration: '',
      description: '',
      achievements: []
    };
    setData(prev => ({
      ...prev,
      educationData: [newItem, ...prev.educationData]
    }));
  };

  const handleUpdateEducation = (index: number, field: keyof EducationItem, value: any) => {
    const list = [...data.educationData];
    list[index] = { ...list[index], [field]: value } as EducationItem;
    setData(prev => ({ ...prev, educationData: list }));
  };

  const handleDeleteEducation = (id: string) => {
    setData(prev => ({
      ...prev,
      educationData: prev.educationData.filter(item => item.id !== id)
    }));
  };

  const handleAddEducationAchievement = (index: number) => {
    const list = [...data.educationData];
    list[index].achievements = [...list[index].achievements, ''];
    setData(prev => ({ ...prev, educationData: list }));
  };

  const handleUpdateEducationAchievement = (edIndex: number, achIndex: number, value: string) => {
    const list = [...data.educationData];
    list[edIndex].achievements[achIndex] = value;
    setData(prev => ({ ...prev, educationData: list }));
  };

  const handleDeleteEducationAchievement = (edIndex: number, achIndex: number) => {
    const list = [...data.educationData];
    list[edIndex].achievements = list[edIndex].achievements.filter((_, i) => i !== achIndex);
    setData(prev => ({ ...prev, educationData: list }));
  };

  const handleAddSkillCategory = () => {
    const newCat: SkillCategory = {
      id: Math.random().toString(36).substr(2, 9),
      category: 'NEW CATEGORY',
      skills: []
    };
    setData(prev => ({
      ...prev,
      skillsCategories: [...prev.skillsCategories, newCat]
    }));
    setExpandedCategories(prev => ({ ...prev, [newCat.id]: true }));
  };

  const handleUpdateSkillCategoryName = (catId: string, name: string) => {
    setData(prev => ({
      ...prev,
      skillsCategories: prev.skillsCategories.map(cat => 
        cat.id === catId ? { ...cat, category: name } : cat
      )
    }));
  };

  const handleDeleteSkillCategory = (catId: string) => {
    setData(prev => ({
      ...prev,
      skillsCategories: prev.skillsCategories.filter(cat => cat.id !== catId)
    }));
  };

  const handleAddSkill = (catId: string) => {
    setData(prev => ({
      ...prev,
      skillsCategories: prev.skillsCategories.map(cat => {
        if (cat.id === catId) {
          return {
            ...cat,
            skills: [...cat.skills, { name: '', iconName: 'FileCode2', level: 80, color: '#4F46E5' }]
          };
        }
        return cat;
      })
    }));
    setExpandedCategories(prev => ({ ...prev, [catId]: true }));
  };

  const handleUpdateSkill = (catId: string, skillIndex: number, field: string, value: any) => {
    setData(prev => ({
      ...prev,
      skillsCategories: prev.skillsCategories.map(cat => {
        if (cat.id === catId) {
          const updatedSkills = [...cat.skills];
          updatedSkills[skillIndex] = { ...updatedSkills[skillIndex], [field]: value };
          return { ...cat, skills: updatedSkills };
        }
        return cat;
      })
    }));
  };

  const handleDeleteSkill = (catId: string, skillIndex: number) => {
    setData(prev => ({
      ...prev,
      skillsCategories: prev.skillsCategories.map(cat => {
        if (cat.id === catId) {
          return {
            ...cat,
            skills: cat.skills.filter((_, i) => i !== skillIndex)
          };
        }
        return cat;
      })
    }));
  };

  const toggleCategory = (catId: string) => {
    setExpandedCategories(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleAddExperience = () => {
    const newItem: ExperienceItem = {
      id: Math.random().toString(36).substr(2, 9),
      period: '',
      role: '',
      company: '',
      summary: '',
      bulletPoints: [],
      techStack: []
    };
    setData(prev => ({
      ...prev,
      experienceData: [newItem, ...prev.experienceData]
    }));
  };

  const handleUpdateExperience = (index: number, field: keyof ExperienceItem, value: any) => {
    const list = [...data.experienceData];
    list[index] = { ...list[index], [field]: value } as ExperienceItem;
    setData(prev => ({ ...prev, experienceData: list }));
  };

  const handleDeleteExperience = (id: string) => {
    setData(prev => ({
      ...prev,
      experienceData: prev.experienceData.filter(item => item.id !== id)
    }));
  };

  const handleAddExperienceBullet = (index: number) => {
    const list = [...data.experienceData];
    list[index].bulletPoints = [...list[index].bulletPoints, ''];
    setData(prev => ({ ...prev, experienceData: list }));
  };

  const handleUpdateExperienceBullet = (expIndex: number, bulletIndex: number, value: string) => {
    const list = [...data.experienceData];
    list[expIndex].bulletPoints[bulletIndex] = value;
    setData(prev => ({ ...prev, experienceData: list }));
  };

  const handleDeleteExperienceBullet = (expIndex: number, bulletIndex: number) => {
    const list = [...data.experienceData];
    list[expIndex].bulletPoints = list[expIndex].bulletPoints.filter((_, i) => i !== bulletIndex);
    setData(prev => ({ ...prev, experienceData: list }));
  };

  const handleAddProject = () => {
    const newItem: ProjectItem = {
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      subtitle: '',
      tags: [],
      image: '/images/sales_dashboard_1785041898997.jpg',
      description: '',
      fullDetails: {
        overview: '',
        keyFeatures: [],
        metrics: [],
        architecture: ''
      },
      demoUrl: '#',
      githubUrl: '#'
    };
    setData(prev => ({
      ...prev,
      projectsData: [newItem, ...prev.projectsData]
    }));
  };

  const handleUpdateProject = (index: number, field: keyof ProjectItem, value: any) => {
    const list = [...data.projectsData];
    list[index] = { ...list[index], [field]: value } as ProjectItem;
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleUpdateProjectDetails = (index: number, field: string, value: any) => {
    const list = [...data.projectsData];
    list[index].fullDetails = {
      ...list[index].fullDetails,
      [field]: value
    };
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleDeleteProject = (id: string) => {
    setData(prev => ({
      ...prev,
      projectsData: prev.projectsData.filter(item => item.id !== id)
    }));
  };

  const handleAddProjectFeature = (index: number) => {
    const list = [...data.projectsData];
    list[index].fullDetails.keyFeatures = [...list[index].fullDetails.keyFeatures, ''];
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleUpdateProjectFeature = (projIndex: number, featIndex: number, value: string) => {
    const list = [...data.projectsData];
    list[projIndex].fullDetails.keyFeatures[featIndex] = value;
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleDeleteProjectFeature = (projIndex: number, featIndex: number) => {
    const list = [...data.projectsData];
    list[projIndex].fullDetails.keyFeatures = list[projIndex].fullDetails.keyFeatures.filter((_, i) => i !== featIndex);
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleAddProjectMetric = (index: number) => {
    const list = [...data.projectsData];
    list[index].fullDetails.metrics = [...list[index].fullDetails.metrics, { label: '', value: '' }];
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleUpdateProjectMetric = (projIndex: number, metricIndex: number, field: 'label' | 'value', value: string) => {
    const list = [...data.projectsData];
    list[projIndex].fullDetails.metrics[metricIndex] = {
      ...list[projIndex].fullDetails.metrics[metricIndex],
      [field]: value
    };
    setData(prev => ({ ...prev, projectsData: list }));
  };

  const handleDeleteProjectMetric = (projIndex: number, metricIndex: number) => {
    const list = [...data.projectsData];
    list[projIndex].fullDetails.metrics = list[projIndex].fullDetails.metrics.filter((_, i) => i !== metricIndex);
    setData(prev => ({ ...prev, projectsData: list }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07111f] flex flex-col items-center justify-center px-6 text-white font-sans">
        <div className="relative mb-6 flex items-center justify-center">
          <div className="absolute h-20 w-20 rounded-full border border-cyan-400/20"></div>
          <div className="h-14 w-14 rounded-2xl border border-white/10 bg-white/[0.06] flex items-center justify-center shadow-[0_20px_60px_rgba(34,211,238,0.12)]">
            <Loader2 className="w-6 h-6 text-cyan-300 animate-spin" />
          </div>
        </div>
        <p className="text-[11px] font-bold tracking-[0.28em] text-slate-300 uppercase">Opening your workspace</p>
      </div>
    );
  }

  // USERNAME AND PASSWORD AUTHENTICATION GATE
  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-[#eef2f6] text-slate-950 flex items-center justify-center p-3 sm:p-6 font-sans">
        <div className="relative w-full max-w-[1120px] min-h-[680px] overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.16)] sm:min-h-[720px] lg:grid lg:grid-cols-[1.08fr_0.92fr]">
          <section className="relative hidden overflow-hidden bg-[#07111f] px-12 py-10 text-white lg:flex lg:flex-col">
            <div className="absolute inset-0 opacity-90" style={{
              backgroundImage:
                'radial-gradient(circle at 18% 20%, rgba(34,211,238,0.18), transparent 24%), radial-gradient(circle at 82% 78%, rgba(99,102,241,0.16), transparent 28%), linear-gradient(135deg, #07111f 0%, #0b1728 100%)'
            }}></div>
            <div className="absolute -left-28 bottom-16 h-72 w-72 rounded-full border border-cyan-300/10"></div>
            <div className="absolute -left-16 bottom-28 h-72 w-72 rounded-full border border-cyan-300/[0.07]"></div>

            <div className="relative flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07]">
                <Command className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[0.16em]">PORTFOLIO</p>
                <p className="mt-0.5 text-[10px] font-semibold tracking-[0.24em] text-slate-400">ADMIN STUDIO</p>
              </div>
            </div>

            <div className="relative my-auto max-w-md py-16">
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.07] px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-cyan-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                SECURE WORKSPACE
              </div>
              <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-0.04em]">
                Shape your portfolio.
              </h1>
              <p className="mt-6 max-w-sm text-base leading-7 text-slate-300">
                Update projects, experience, and personal content from one focused workspace.
              </p>
            </div>

            <div className="relative flex items-center justify-between border-t border-white/[0.08] pt-6 text-[11px] font-medium text-slate-400">
              <span>PORTFOLIO CONTROL CENTER</span>
              <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span> System ready</span>
            </div>
          </section>

          <section className="relative flex min-h-[680px] items-center justify-center px-6 py-10 sm:min-h-[720px] sm:px-12 lg:px-14">
            <div className="absolute right-6 top-6 flex items-center gap-2 text-[10px] font-bold tracking-[0.16em] text-slate-400 sm:right-8 sm:top-8">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              PRIVATE ACCESS
            </div>

            <div className="w-full max-w-[390px]">
              <div className="mb-10 flex items-center gap-3 lg:hidden">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#07111f] text-cyan-300">
                  <Command className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-black tracking-[0.12em]">PORTFOLIO</p>
                  <p className="mt-0.5 text-[9px] font-bold tracking-[0.18em] text-slate-400">ADMIN STUDIO</p>
                </div>
              </div>

              <div className="mb-9">
                <p className="mb-3 text-xs font-bold tracking-[0.18em] text-cyan-700">WELCOME BACK</p>
                <h2 className="text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-[38px]">Sign in to continue</h2>
                <p className="mt-3 text-sm leading-6 text-slate-500">Enter your credentials to open the admin workspace.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label htmlFor="admin-username" className="mb-2.5 block text-xs font-bold text-slate-700">Username</label>
                  <div className="relative">
                    <input
                      id="admin-username"
                      type="text"
                      placeholder="Enter your username"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-4 px-4 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-cyan-700 focus:bg-white focus:ring-4 focus:ring-cyan-700/10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-password" className="mb-2.5 block text-xs font-bold text-slate-700">Password</label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-4 pl-4 pr-12 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-cyan-700 focus:bg-white focus:ring-4 focus:ring-cyan-700/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(value => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold leading-5 text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!username.trim() || !password.trim()}
                  className="group flex w-full items-center justify-between rounded-xl bg-[#07111f] px-5 py-4 text-sm font-bold text-white shadow-[0_14px_30px_rgba(7,17,31,0.16)] transition hover:-translate-y-0.5 hover:bg-[#0b1a2e] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                >
                  <span>UNLOCK DASHBOARD</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.08] transition group-hover:bg-cyan-300 group-hover:text-slate-950">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
              </form>

              <div className="mt-8 flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Encrypted session authentication
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // MAIN DASHBOARD LAYOUT (CLEAN LIGHT STUDIO GLASS THEME)
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col relative font-sans">
      {/* Subtle Pastel Ambient Lighting */}
      <div className="absolute top-0 left-1/4 w-[700px] h-[350px] bg-indigo-100/60 rounded-full blur-[160px] pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[350px] bg-sky-100/60 rounded-full blur-[160px] pointer-events-none"></div>

      {/* Floating White Header Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/90 px-4 py-3 shadow-sm sm:px-6 sm:py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <a href={publishedSite.href} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-500">
              View published site <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <div className="w-3 h-3 rounded-full bg-indigo-600 animate-ping shadow-[0_0_10px_#4f46e5]"></div>
            <h1 className="text-lg font-black tracking-widest bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-700 bg-clip-text text-transparent uppercase">
              {data.personalInfo.name || 'PORTFOLIO'} STUDIO
            </h1>
            {isDirty && (
              <span className="text-[10px] font-bold bg-amber-50 border border-amber-300 text-amber-800 px-2.5 py-0.5 rounded-md animate-pulse shadow-sm tracking-wider">
                UNSAVED CHANGES
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Status alerts */}
            {saveStatus === 'saving' && (
              <span className="flex items-center gap-1.5 text-xs text-indigo-700 font-bold bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl shadow-sm">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span>Saving...</span>
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-800 font-bold bg-emerald-50 border border-emerald-300 px-3 py-1.5 rounded-xl shadow-sm">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Saved successfully!</span>
              </span>
            )}
            {saveStatus === 'failed' && (
              <span className="flex items-center gap-1.5 text-xs text-rose-700 font-bold bg-rose-50 border border-rose-300 px-3 py-1.5 rounded-xl" title={errorMessage}>
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Save failed</span>
              </span>
            )}

            {/* Save Button */}
            <button
              onClick={saveChanges}
              disabled={!isDirty || saveStatus === 'saving'}
              className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                isDirty && saveStatus !== 'saving'
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 active:scale-95'
                  : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>SAVE CHANGES</span>
            </button>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all cursor-pointer shadow-sm"
              title="Sign Out"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
        {saveStatus === 'failed' && <p className="mx-auto mt-2 max-w-6xl text-sm text-rose-700" role="alert">{errorMessage}</p>}
      </header>

      <div className="max-w-6xl mx-auto w-full flex-1 flex flex-col md:flex-row gap-6 p-6 relative z-10">
        
        {/* Sidebar Nav Tabs */}
        <nav className="md:w-56 flex flex-row md:flex-col gap-2 shrink-0 overflow-x-auto md:overflow-visible pb-3 md:pb-0">
          {([
            { id: 'info', label: 'Personal Info', icon: User },
            { id: 'site-layout', label: 'Page layout', icon: LayoutGrid },
            { id: 'appearance', label: 'Design & 3D', icon: Sliders },
            { id: 'contact-settings', label: 'Contact form', icon: Share2 },
            { id: 'seo', label: 'SEO & sharing', icon: Globe },
            { id: 'skills', label: 'Skills categories', icon: Zap },
            { id: 'education', label: 'Education', icon: BookOpen },
            { id: 'experience', label: 'Experience', icon: Award },
            { id: 'projects', label: 'Projects builder', icon: FolderGit2 }
          ] as const).map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider text-left transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white border-2 border-indigo-600 text-indigo-700 font-black shadow-md shadow-indigo-500/10'
                    : 'bg-white/70 border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Editor Main Container */}
        <main className="min-w-0 flex-1 bg-white/90 border border-slate-200/90 rounded-3xl p-4 sm:p-6 md:p-8 backdrop-blur-xl shadow-xl shadow-slate-200/60 min-h-[500px]">
          {(activeTab === 'site-layout' || activeTab === 'appearance' || activeTab === 'contact-settings' || activeTab === 'seo') &&
            <SiteSettingsEditor key={activeTab} tab={activeTab} data={data} update={updateSite} />}
          
          {/* TAB 1: PERSONAL INFO */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-600" />
                  <span>Personal Information</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-1">Manage main headings, statements, and contact profiles.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Client Name</label>
                  <input
                    type="text"
                    value={data.personalInfo.name}
                    onChange={(e) => updatePersonalInfo('name', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none shadow-sm font-medium"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="professional-title" className="text-xs font-bold text-slate-700 uppercase tracking-wider">Professional Title</label>
                  <input
                    id="professional-title"
                    type="text"
                    value={data.personalInfo.title}
                    onChange={(e) => updatePersonalInfo('title', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none shadow-sm font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Short Bio (Footer & Hero)</label>
                <textarea
                  rows={2}
                  value={data.personalInfo.shortBio}
                  onChange={(e) => updatePersonalInfo('shortBio', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none resize-y shadow-sm font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Full About Biography</label>
                <textarea
                  rows={4}
                  value={data.personalInfo.fullAbout}
                  onChange={(e) => updatePersonalInfo('fullAbout', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none resize-y shadow-sm font-medium"
                />
              </div>

              {/* Social Channels */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField label="Availability" value={data.personalInfo.availability ?? ''} onChange={value => updatePersonalInfo('availability', value)} />
                <TextField label="Résumé URL" value={data.personalInfo.resumeUrl ?? ''} max={2048}
                  onChange={value => updatePersonalInfo('resumeUrl', value)} note="Enter a public PDF URL or /jagath-r-resume.pdf." />
              </div>
              <div className="border-t border-slate-200 pt-6 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-widest text-indigo-600 flex items-center gap-1.5">
                  <Share2 className="w-4 h-4" />
                  <span>Social Connections</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { key: 'github', label: 'GitHub URL' },
                    { key: 'linkedin', label: 'LinkedIn URL' },
                    { key: 'twitter', label: 'Twitter / X URL' },
                    { key: 'telegram', label: 'Telegram URL' },
                    { key: 'email', label: 'Email Link (mailto:)' }
                  ].map(social => (
                    <div key={social.key} className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">{social.label}</label>
                      <input
                        type="text"
                        value={(data.personalInfo.socials as any)[social.key] || ''}
                        onChange={(e) => updateSocials(social.key, e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Stat Highlights */}
              <div className="border-t border-slate-200 pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-indigo-600 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Profile Highlights</span>
                  </h4>
                  <button
                    onClick={handleAddHighlight}
                    className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>ADD HIGHLIGHT</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {data.personalInfo.highlights.map((highlight, idx) => (
                    <div key={idx} className="flex gap-3 items-center">
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Label (e.g. Data Accuracy)"
                          value={highlight.label}
                          onChange={(e) => handleUpdateHighlight(idx, 'label', e.target.value)}
                          className="bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                        <input
                          type="text"
                          placeholder="Value (e.g. 99.8%)"
                          value={highlight.value}
                          onChange={(e) => handleUpdateHighlight(idx, 'value', e.target.value)}
                          className="bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <button
                        onClick={() => handleDeleteHighlight(idx)}
                        className="p-2.5 rounded-xl border border-rose-200 text-rose-600 hover:text-white hover:bg-rose-600 transition-all cursor-pointer shadow-sm"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  ))}
                  {data.personalInfo.highlights.length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-2">No highlights defined. Click "Add Highlight" above.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SKILLS CATEGORIES */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-5 h-5 text-indigo-600" />
                    <span>Skills Matrix</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Create skill categories and assign specific skill cards.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setTargetSkillForIcon(null);
                      setShowIconModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>BROWSE ICONS</span>
                  </button>
                  <button
                    onClick={handleAddSkillCategory}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>NEW CATEGORY</span>
                  </button>
                </div>
              </div>

              {removedCategories.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
                  Use <strong>Save Changes</strong> to remove {removedCategories.map(category => category.category).join(', ')} from the portfolio at {publishedSite.host}.
                </div>
              )}

              <div className="space-y-4">
                {data.skillsCategories.map((category) => {
                  const isExpanded = Boolean(expandedCategories[category.id]);
                  return (
                    <div key={category.id} className="border border-slate-200 bg-slate-50/70 rounded-2xl overflow-hidden transition-all shadow-sm">
                      
                      {/* Accordion Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-5">
                        <div className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-0">
                          <input
                            type="text"
                            value={category.category}
                            onChange={(e) => handleUpdateSkillCategoryName(category.id, e.target.value)}
                            className="w-full min-w-0 flex-1 max-w-xl bg-transparent border-b-2 border-transparent focus:border-indigo-600 text-sm sm:text-base font-black text-slate-900 uppercase focus:outline-none py-1 px-2 tracking-wider"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAddSkill(category.id)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                            title="Add skill tile"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>ADD SKILL</span>
                          </button>
                          <button
                            onClick={() => handleDeleteSkillCategory(category.id)}
                            className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:text-white hover:bg-rose-600 transition-all cursor-pointer shadow-sm"
                            title="Delete category"
                            aria-label={`Delete ${category.category} category`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleCategory(category.id)}
                            className="p-2 text-slate-500 hover:text-slate-900 transition-all cursor-pointer"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Accordion Body */}
                      {isExpanded && (
                        <div className="p-5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {category.skills.map((skill, skIdx) => (
                              <div key={skIdx} className="flex flex-col gap-3 p-4 bg-white border border-slate-200 rounded-xl relative group shadow-sm">
                                <button
                                  onClick={() => handleDeleteSkill(category.id, skIdx)}
                                  className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                                  title="Remove skill"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>

                                <div className="space-y-1.5">
                                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Skill Name</label>
                                  <input
                                    type="text"
                                    value={skill.name}
                                    placeholder="e.g. Python"
                                    onChange={(e) => handleUpdateSkill(category.id, skIdx, 'name', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                                  />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1.5">
                                    <div className="flex justify-between items-center">
                                      <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Lucide Icon</label>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTargetSkillForIcon({ catId: category.id, skIdx });
                                          setShowIconModal(true);
                                        }}
                                        className="text-[10px] text-indigo-600 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                                      >
                                        <Sparkles className="w-3 h-3" />
                                        <span>Pick</span>
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={skill.iconName}
                                      placeholder="e.g. FileCode2"
                                      onChange={(e) => handleUpdateSkill(category.id, skIdx, 'iconName', e.target.value)}
                                      className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Brand Color (HEX)</label>
                                    <div className="flex gap-2">
                                      <input
                                        type="color"
                                        value={skill.color}
                                        onChange={(e) => handleUpdateSkill(category.id, skIdx, 'color', e.target.value)}
                                        className="w-7 h-7 rounded border border-slate-300 bg-transparent cursor-pointer p-0 shrink-0"
                                      />
                                      <input
                                        type="text"
                                        value={skill.color}
                                        placeholder="#4F46E5"
                                        onChange={(e) => handleUpdateSkill(category.id, skIdx, 'color', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-lg px-2 py-1 text-[11px] text-slate-900 focus:outline-none font-mono shadow-sm"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          {category.skills.length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center py-4">No skills in this category. Click "Add Skill" above.</p>
                          )}
                        </div>
                      )}

                    </div>
                  );
                })}
                {data.skillsCategories.length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-8">No skill categories available. Click "New Category" above.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: EDUCATION */}
          {activeTab === 'education' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-indigo-600" />
                    <span>Education Milestones</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Manage academic history and degree profiles.</p>
                </div>
                <button
                  onClick={handleAddEducation}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>ADD EDUCATION</span>
                </button>
              </div>

              <div className="space-y-8">
                {data.educationData.map((item, idx) => (
                  <div key={item.id} className="p-6 bg-slate-50/70 border border-slate-200 rounded-2xl relative group shadow-sm space-y-4">
                    <button
                      onClick={() => handleDeleteEducation(item.id)}
                      className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer shadow-sm"
                      title="Delete education milestone"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Degree / Qualification</label>
                        <input
                          type="text"
                          value={item.degree}
                          onChange={(e) => handleUpdateEducation(idx, 'degree', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Field of Study</label>
                        <input
                          type="text"
                          value={item.field}
                          onChange={(e) => handleUpdateEducation(idx, 'field', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Institution Name</label>
                        <input
                          type="text"
                          value={item.institution}
                          onChange={(e) => handleUpdateEducation(idx, 'institution', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Duration Period (e.g. 2023 - 2025)</label>
                        <input
                          type="text"
                          value={item.duration}
                          onChange={(e) => handleUpdateEducation(idx, 'duration', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Description Overview</label>
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) => handleUpdateEducation(idx, 'description', e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none resize-y shadow-sm"
                      />
                    </div>

                    {/* Achievements List */}
                    <div className="border-t border-slate-200 pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Key Achievements</label>
                        <button
                          onClick={() => handleAddEducationAchievement(idx)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                        >
                          <Plus className="w-3 h-3" />
                          <span>ADD ACHIEVEMENT</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {item.achievements.map((ach, achIdx) => (
                          <div key={achIdx} className="flex gap-2">
                            <input
                              type="text"
                              value={ach}
                              placeholder="Describe course grade, award, or research..."
                              onChange={(e) => handleUpdateEducationAchievement(idx, achIdx, e.target.value)}
                              className="flex-1 bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                            />
                            <button
                              onClick={() => handleDeleteEducationAchievement(idx, achIdx)}
                              className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:text-white hover:bg-rose-600 transition-all cursor-pointer shadow-sm"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {item.achievements.length === 0 && (
                          <p className="text-[11px] text-slate-400 italic py-1">No achievements linked. Click "Add Achievement" above.</p>
                        )}
                      </div>
                    </div>

                  </div>
                ))}
                {data.educationData.length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-12">No education milestones available. Click "Add Education" above.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-600" />
                    <span>Experience Timeline</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Manage jobs, internships, roles, and tech stacks.</p>
                </div>
                <button
                  onClick={handleAddExperience}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>ADD EXPERIENCE</span>
                </button>
              </div>

              <div className="space-y-8">
                {data.experienceData.map((item, idx) => (
                  <div key={item.id} className="p-6 bg-slate-50/70 border border-slate-200 rounded-2xl relative group shadow-sm space-y-4">
                    <button
                      onClick={() => handleDeleteExperience(item.id)}
                      className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer shadow-sm"
                      title="Delete experience item"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Company Name</label>
                        <input
                          type="text"
                          value={item.company}
                          onChange={(e) => handleUpdateExperience(idx, 'company', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Role / Title</label>
                        <input
                          type="text"
                          value={item.role}
                          onChange={(e) => handleUpdateExperience(idx, 'role', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Duration Period (e.g. AUG 2025 - PRESENT)</label>
                        <input
                          type="text"
                          value={item.period}
                          onChange={(e) => handleUpdateExperience(idx, 'period', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Location (Optional)</label>
                        <input
                          type="text"
                          value={item.location || ''}
                          placeholder="e.g. Remote, Chennai"
                          onChange={(e) => handleUpdateExperience(idx, 'location', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Tech Stack (comma-separated list)</label>
                      <input
                        type="text"
                        value={item.techStack.join(', ')}
                        placeholder="e.g. n8n, SQL, Python"
                        onChange={(e) => {
                          const stack = e.target.value.split(',').map(s => s.trim()).filter(s => s !== '');
                          handleUpdateExperience(idx, 'techStack', stack);
                        }}
                        className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none font-mono shadow-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Summary (Overview of experience)</label>
                      <textarea
                        rows={2}
                        value={item.summary}
                        onChange={(e) => handleUpdateExperience(idx, 'summary', e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none resize-y shadow-sm"
                      />
                    </div>

                    {/* Bullet Points List */}
                    <div className="border-t border-slate-200 pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Job Descriptions / Tasks</label>
                        <button
                          onClick={() => handleAddExperienceBullet(idx)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                        >
                          <Plus className="w-3 h-3" />
                          <span>ADD BULLET POINT</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {item.bulletPoints.map((bullet, bulIdx) => (
                          <div key={bulIdx} className="flex gap-2">
                            <input
                              type="text"
                              value={bullet}
                              placeholder="Describe a key task, metric, or success achievement..."
                              onChange={(e) => handleUpdateExperienceBullet(idx, bulIdx, e.target.value)}
                              className="flex-1 bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                            />
                            <button
                              onClick={() => handleDeleteExperienceBullet(idx, bulIdx)}
                              className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:text-white hover:bg-rose-600 transition-all cursor-pointer shadow-sm"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {item.bulletPoints.length === 0 && (
                          <p className="text-[11px] text-slate-400 italic py-1">No detail bullets added. Click "Add Bullet Point" above.</p>
                        )}
                      </div>
                    </div>

                  </div>
                ))}
                {data.experienceData.length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-12">No experience timeline items available. Click "Add Experience" above.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PROJECTS BUILDER */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <FolderGit2 className="w-5 h-5 text-indigo-600" />
                    <span>Projects Builder</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Manage showcased projects, dynamic stats, architectures, and images.</p>
                </div>
                <button
                  onClick={handleAddProject}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>ADD PROJECT</span>
                </button>
              </div>

              <div className="space-y-12">
                {data.projectsData.map((item, idx) => (
                  <div key={item.id} className="p-6 bg-slate-50/70 border border-slate-200 rounded-2xl relative group shadow-sm space-y-6">
                    <button
                      onClick={() => handleDeleteProject(item.id)}
                      className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer shadow-sm"
                      title="Delete project"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>

                    <div>
                      <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest border-b border-slate-200 pb-2">Basic Info</h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Project Title</label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => handleUpdateProject(idx, 'title', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Subtitle / Caption</label>
                        <input
                          type="text"
                          value={item.subtitle}
                          onChange={(e) => handleUpdateProject(idx, 'subtitle', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <AssetField label="Project image URL" value={item.image} onChange={image => setData(previous => ({
                        ...previous, projectsData: previous.projectsData.map(project => project.id === item.id ? { ...project, image } : project),
                      }))} />
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Tags / Stack (comma-separated)</label>
                        <input
                          type="text"
                          value={item.tags.join(', ')}
                          placeholder="e.g. Power BI, Excel, SQL"
                          onChange={(e) => {
                            const tags = e.target.value.split(',').map(s => s.trim()).filter(s => s !== '');
                            handleUpdateProject(idx, 'tags', tags);
                          }}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Live Demo Link (Use # if none)</label>
                        <input
                          type="text"
                          value={item.demoUrl || ''}
                          onChange={(e) => handleUpdateProject(idx, 'demoUrl', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">GitHub Repository Link (Use # if none)</label>
                        <input
                          type="text"
                          value={item.githubUrl || ''}
                          onChange={(e) => handleUpdateProject(idx, 'githubUrl', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Short Description (Grid card snippet)</label>
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) => handleUpdateProject(idx, 'description', e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none resize-y shadow-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <TextField label="Project image alt text" value={item.imageAlt ?? ''} onChange={value => handleUpdateProject(idx, 'imageAlt', value)} />
                      <TextField label="Project metric note" value={item.metricNote ?? ''} max={8000} onChange={value => handleUpdateProject(idx, 'metricNote', value)} />
                      <TextField label="Project contribution" value={item.contribution ?? ''} max={8000} lines={2} onChange={value => handleUpdateProject(idx, 'contribution', value)} />
                      <label className="flex items-center gap-2 self-start text-sm font-semibold text-slate-800">
                        <input type="checkbox" className="size-4 accent-indigo-600" checked={Boolean(item.featured)}
                          onChange={event => handleUpdateProject(idx, 'featured', event.target.checked)} />
                        Feature this project
                      </label>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest border-b border-slate-200 pb-2">Modal Details</h4>
                      
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Project Overview</label>
                        <textarea
                          rows={3}
                          value={item.fullDetails.overview}
                          onChange={(e) => handleUpdateProjectDetails(idx, 'overview', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none resize-y shadow-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Architecture / Pipeline Workflow</label>
                        <input
                          type="text"
                          value={item.fullDetails.architecture}
                          placeholder="e.g. Excel -> SQL Server -> Power BI"
                          onChange={(e) => handleUpdateProjectDetails(idx, 'architecture', e.target.value)}
                          className="w-full bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none shadow-sm"
                        />
                      </div>

                      {/* Modal Key Features */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Key Features Checklist</label>
                          <button
                            onClick={() => handleAddProjectFeature(idx)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                          >
                            <Plus className="w-3 h-3" />
                            <span>ADD FEATURE</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          {item.fullDetails.keyFeatures.map((feat, featIdx) => (
                            <div key={featIdx} className="flex gap-2">
                              <input
                                type="text"
                                value={feat}
                                placeholder="Describe a technical feature or design parameter..."
                                onChange={(e) => handleUpdateProjectFeature(idx, featIdx, e.target.value)}
                                className="flex-1 bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                              />
                              <button
                                onClick={() => handleDeleteProjectFeature(idx, featIdx)}
                                className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:text-white hover:bg-rose-600 transition-all cursor-pointer shadow-sm"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          {item.fullDetails.keyFeatures.length === 0 && (
                            <p className="text-[10px] text-slate-400 italic py-1">No feature checklist added. Click "Add Feature" above.</p>
                          )}
                        </div>
                      </div>

                      {/* Modal Metrics */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Project Metrics / KPIs</label>
                          <button
                            onClick={() => handleAddProjectMetric(idx)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer shadow-sm"
                          >
                            <Plus className="w-3 h-3" />
                            <span>ADD METRIC</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          {item.fullDetails.metrics.map((metric, metIdx) => (
                            <div key={metIdx} className="flex gap-2 items-center">
                              <div className="flex-1 grid grid-cols-2 gap-3">
                                <input
                                  type="text"
                                  placeholder="Metric Name (e.g. Data Points)"
                                  value={metric.label}
                                  onChange={(e) => handleUpdateProjectMetric(idx, metIdx, 'label', e.target.value)}
                                  className="bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                                />
                                <input
                                  type="text"
                                  placeholder="KPI Value (e.g. 150,000+)"
                                  value={metric.value}
                                  onChange={(e) => handleUpdateProjectMetric(idx, metIdx, 'value', e.target.value)}
                                  className="bg-white border border-slate-300 focus:border-indigo-600 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none shadow-sm"
                                />
                              </div>
                              <button
                                onClick={() => handleDeleteProjectMetric(idx, metIdx)}
                                className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:text-white hover:bg-rose-600 transition-all cursor-pointer shadow-sm"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          {item.fullDetails.metrics.length === 0 && (
                            <p className="text-[10px] text-slate-400 italic py-1">No metrics defined. Click "Add Metric" above.</p>
                          )}
                        </div>
                      </div>

                    </div>

                  </div>
                ))}
                {data.projectsData.length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-12">No projects configured. Click "Add Project" above.</p>
                )}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Icon Picker / Cheatsheet Modal */}
      {showIconModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <span>Lucide Icons Directory</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {targetSkillForIcon
                    ? 'Click any icon tile to assign it directly to this skill.'
                    : 'Click any icon tile to copy its exact name to your clipboard.'}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowIconModal(false);
                  setTargetSkillForIcon(null);
                }}
                className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Search & Filter */}
            <div className="p-6 pb-2 space-y-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-600" />
                <input
                  type="text"
                  placeholder="Search icon name (e.g. Database, Terminal, Code, Cpu)..."
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 focus:border-indigo-600 rounded-xl text-xs text-slate-900 focus:outline-none shadow-sm"
                />
              </div>

              {copiedIcon && (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 p-3 rounded-xl shadow-sm">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Copied icon name "{copiedIcon}" to clipboard!</span>
                </div>
              )}
            </div>

            {/* Modal Icon Grid */}
            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {POPULAR_SKILL_ICONS.filter(name => name.toLowerCase().includes(iconSearch.toLowerCase())).map((iconName) => {
                  const IconComp = skillIcon(iconName);
                  return (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => handleSelectIcon(iconName)}
                      className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-slate-200 hover:border-indigo-600 hover:bg-indigo-50/60 rounded-2xl transition-all cursor-pointer group shadow-sm"
                    >
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 mb-2 group-hover:scale-110 transition-transform">
                        <IconComp className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700 group-hover:text-indigo-600 truncate w-full text-center">
                        {iconName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer Link */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Looking for 1,000+ more icons?</span>
              <a
                href="https://lucide.dev/icons"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all font-bold"
              >
                <span>Full Lucide Library</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white/80 border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 font-semibold mt-10 backdrop-blur-md relative z-10">
        <span>Portfolio CRUD Studio • Clean Light Glass Theme • Secured Session</span>
      </footer>
    </div>
  );
}
