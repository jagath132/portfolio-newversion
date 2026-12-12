import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { EducationSection } from './components/EducationSection';
import { SkillsSection } from './components/SkillsSection';
import { ExperienceSection } from './components/ExperienceSection';
import { ProjectsSection } from './components/ProjectsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { usePortfolio } from './context/PortfolioContext';
import { pageMetadata, themeStyle } from './data/sitePresentation';
import type { SectionId } from './data/siteSettings';

const sections: Record<SectionId, () => React.JSX.Element> = {
  about: AboutSection,
  education: EducationSection,
  skills: SkillsSection,
  experience: ExperienceSection,
  projects: ProjectsSection,
  contact: ContactSection,
};

export default function App() {
  const portfolio = usePortfolio();
  const { loading, personalInfo, site } = portfolio;
  const variables = themeStyle(site);
  useEffect(() => {
    if (loading || !site.theme.reveal || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('reveal-in');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.portfolio [data-reveal]').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [loading, site]);

  useEffect(() => {
    if (loading) return;
    const metadata = pageMetadata(portfolio, window.location.pathname);
    document.title = metadata.title;
    const meta = (key: string, content: string) => {
      const attribute = key.startsWith('og:') ? 'property' : 'name';
      const element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`) ?? document.createElement('meta');
      element.setAttribute(attribute, key);
      element.content = content;
      if (!element.isConnected) document.head.append(element);
    };
    meta('description', metadata.description);
    meta('og:title', metadata.title);
    meta('og:description', metadata.description);
    meta('og:type', metadata.type);
    meta('og:image', new URL(metadata.image, window.location.origin).href);
    meta('twitter:card', 'summary_large_image');
    meta('theme-color', metadata.themeColor);
    const favicon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.createElement('link');
    favicon.rel = 'icon';
    favicon.removeAttribute('type');
    favicon.href = metadata.favicon;
    if (!favicon.isConnected) document.head.append(favicon);
  }, [loading, personalInfo, portfolio.projectsData, site]);

  if (loading) {
    return <div className="portfolio portfolio-loading" style={variables} role="status"><Loader2 size={28} className="animate-spin" aria-hidden="true" /> Loading portfolio…</div>;
  }

  return (
    <div className="portfolio" id="top" style={variables} data-reveal-enabled={site.theme.reveal}>
      <a className="portfolio-skip" href="#main-content">Skip to content</a>
      {site.header.visible && <Navbar />}
      <main id="main-content" tabIndex={-1}>
        {site.hero.visible ? <Hero /> : <h1 className="sr-only">{personalInfo.name}</h1>}
        {site.sectionOrder.filter(id => site.sections[id].visible).map(id => {
          const Section = sections[id];
          return <Section key={id} />;
        })}
      </main>
      {site.footer.visible && <Footer />}
    </div>
  );
}
