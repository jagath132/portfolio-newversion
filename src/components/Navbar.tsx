import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { BrandMark } from './PortfolioSection';
import { sectionLinks, visibleHref } from '../data/siteSettings';

export function Navbar() {
  const { personalInfo, site } = usePortfolio();
  const { header } = site;
  const contact = header.contactLabel && visibleHref(header.contactHref, site);
  const links = sectionLinks(site).filter(({ id }) => id !== 'contact' || contact !== '#contact');
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  function openMenu() {
    menu.current?.showModal();
    setMenuOpen(true);
  }

  function closeMenu() {
    setMenuOpen(false);
    menu.current?.close();
  }

  function followLink(id: string) {
    closeMenu();
    document.getElementById(id)?.focus({ preventScroll: true });
  }

  return (
    <header className={scrolled ? 'portfolio-header is-scrolled' : 'portfolio-header'}>
      <div className="portfolio-wrap portfolio-nav">
        <a className="portfolio-brand" href="#top"><BrandMark />{personalInfo.name}</a>
        <nav className="desktop-nav" aria-label="Primary">
          {links.map(({ label, id }) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <div className="nav-actions">
          {contact && <a className="portfolio-button is-primary nav-contact" href={contact}>{header.contactLabel}</a>}
          {(links.length > 0 || contact) && <button className="portfolio-icon-button mobile-toggle" ref={toggle} type="button" onClick={openMenu}
            aria-label="Toggle Navigation Menu" aria-expanded={menuOpen} aria-controls="portfolio-menu">
            <Menu size={20} aria-hidden="true" />
          </button>}
        </div>
      </div>

      <dialog className="portfolio-menu" ref={menu} id="portfolio-menu" aria-label="Navigation"
        onClose={() => setMenuOpen(false)} onCancel={closeMenu}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeMenu();
        }}>
        <div className="menu-title">
          <span className="portfolio-brand"><BrandMark />{personalInfo.name}</span>
          <button type="button" className="portfolio-icon-button" aria-label="Close navigation" onClick={closeMenu}><X size={20} /></button>
        </div>
        <nav aria-label="Mobile">
          {links.map(({ label, id }) => <a key={id} href={`#${id}`} onClick={() => followLink(id)}>{label}</a>)}
          {contact && <a href={contact} onClick={() => contact.startsWith('#') ? followLink(contact.slice(1)) : closeMenu()}>{header.contactLabel}</a>}
        </nav>
      </dialog>
    </header>
  );
}
