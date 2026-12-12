import { ArrowUp, Briefcase, FileText, FolderOpen, Github, GraduationCap, Link2, Linkedin, Mail, Send, Twitter, UserRound, Wrench } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { BrandMark } from './PortfolioSection';
import { sectionLinks, visibleHref, type SectionId } from '../data/siteSettings';
import { publicLink } from '../data/schema';

const sectionIcons = {
  about: UserRound,
  education: GraduationCap,
  skills: Wrench,
  experience: Briefcase,
  projects: FolderOpen,
  contact: Mail,
} satisfies Record<SectionId, typeof UserRound>;

export function Footer() {
  const { personalInfo, site } = usePortfolio();
  const { footer } = site;
  const resume = publicLink(personalInfo.resumeUrl, true);
  const links = sectionLinks(site);
  const socialLinks = ([
    ['GitHub', personalInfo.socials.github, Github],
    ['LinkedIn', personalInfo.socials.linkedin, Linkedin],
    ['Twitter', personalInfo.socials.twitter, Twitter],
    ['Telegram', personalInfo.socials.telegram, Send],
    ['Email', personalInfo.socials.email, Mail],
  ] as const).flatMap(([label, href, Icon]) => {
    const link = publicLink(href, false, true);
    return link ? [{ label, href: link, Icon }] : [];
  });

  return (
    <footer className="portfolio-footer">
      <div className="portfolio-wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="#top" className="portfolio-brand"><BrandMark />{personalInfo.name}</a>
            {footer.showBio && <p>{footer.bio || personalInfo.shortBio}</p>}
          </div>
          <nav aria-label="Portfolio links">
            {footer.portfolioLabel && <h2 className="portfolio-mono">{footer.portfolioLabel}</h2>}
            <ul>{links.map(({ label, id }) => {
              const Icon = sectionIcons[id];
              return <li key={id}><a href={`#${id}`}><Icon className="footer-link-icon" aria-hidden="true" />{label}</a></li>;
            })}</ul>
          </nav>
          <nav aria-label="Social links">
            {footer.connectLabel && <h2 className="portfolio-mono">{footer.connectLabel}</h2>}
            <ul>
              {socialLinks.map(({ label, href, Icon }) => <li key={label}>
                <a href={href} target={href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer">
                  <Icon className="footer-link-icon" aria-hidden="true" />{label}
                </a>
              </li>)}
              {resume && footer.resumeLabel && <li><a href={resume}><FileText className="footer-link-icon" aria-hidden="true" />{footer.resumeLabel}</a></li>}
              {footer.links.map(link => {
                const href = visibleHref(link.href, site);
                return href && <li key={link.id}><a href={href}><Link2 className="footer-link-icon" aria-hidden="true" />{link.label}</a></li>;
              })}
            </ul>
          </nav>
        </div>
        <div className="footer-line portfolio-mono">
          <span>{personalInfo.name}</span>
          {footer.backLabel && <a href="#top">{footer.backLabel} <ArrowUp size={15} aria-hidden="true" /></a>}
        </div>
      </div>
    </footer>
  );
}
