import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { PortfolioData } from '../../src/types';
import { defaultSiteSettings, siteSettings, type MediaSettings, type SectionId, type SiteSettings } from '../../src/data/siteSettings';
import { iconNames } from '../../src/data/iconNames';
import { AssetField } from './AssetField';

export const settingsTabs = ['site-layout', 'appearance', 'contact-settings', 'seo'] as const;
export type SettingsTab = (typeof settingsTabs)[number];
export type UpdateSettings = (update: (settings: SiteSettings) => SiteSettings) => void;

const inputStyle = 'w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';
const smallButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40 disabled:hover:border-slate-300';
const grid = 'grid min-w-0 gap-4 sm:grid-cols-2';
const labels: Record<SectionId, string> = { about: 'About', education: 'Education', skills: 'Skills', experience: 'Experience', projects: 'Projects', contact: 'Contact' };

export function TextField({ label, value, onChange, max = 240, lines, note }: {
  label: string; value: string; onChange: (value: string) => void; max?: number; lines?: number; note?: string;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-slate-800">
      <span>{label}</span>
      {lines ? <textarea className={inputStyle} rows={lines} value={value} maxLength={max} onChange={event => onChange(event.target.value)} />
        : <input className={inputStyle} type="text" value={value} maxLength={max} onChange={event => onChange(event.target.value)} />}
      {note && <span className="text-xs font-normal text-slate-600">{note}</span>}
    </label>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
      <input className="size-4 accent-indigo-600" type="checkbox" checked={value} onChange={event => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function Choice<T extends string>({ label, value, choices, onChange }: {
  label: string; value: T; choices: readonly (readonly [T, string])[]; onChange: (value: T) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-slate-800">
      <span>{label}</span>
      <select className={inputStyle} value={value} onChange={event => onChange(event.target.value as T)}>
        {choices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function NumberField({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (value: number) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-slate-800">
      <span>{label}</span>
      <input className={inputStyle} type="number" min={min} max={max} value={value}
        onChange={event => onChange(Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : min)} />
    </label>
  );
}

function Group({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-2xl border border-slate-200 bg-white" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-900 outline-offset-2 focus-visible:outline focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown size={17} aria-hidden="true" className="text-slate-500 group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t border-slate-200 p-4">{children}</div>
    </details>
  );
}

function Action({ label, onClick, remove = false }: { label: string; onClick: () => void; remove?: boolean }) {
  const Icon = remove ? Trash2 : Plus;
  return <button type="button" className={smallButton} onClick={onClick}><Icon size={14} aria-hidden="true" />{label}</button>;
}

function MediaFields({ label, media, onChange }: { label: string; media: MediaSettings; onChange: (update: (media: MediaSettings) => MediaSettings) => void }) {
  return (
    <div className={grid}>
      <Choice label={`${label} rings mode`} value={media.mode}
        choices={[[ 'animated', 'Animated video' ], [ 'poster', 'Still image' ], [ 'off', 'Hidden' ]]}
        onChange={mode => onChange(current => ({ ...current, mode }))} />
      <NumberField label={`${label} opacity (%)`} value={media.opacity} min={0} max={100} onChange={opacity => onChange(current => ({ ...current, opacity }))} />
      <AssetField label={`${label} poster URL`} value={media.poster} onChange={poster => onChange(current => ({ ...current, poster }))} />
      <TextField label={`${label} video URL`} value={media.video} max={2048} onChange={video => onChange(current => ({ ...current, video }))}
        note="Enter a direct MP4 URL or a path served by this site." />
      <TextField label={`${label} fallback video URL`} value={media.fallbackVideo} max={2048}
        onChange={fallbackVideo => onChange(current => ({ ...current, fallbackVideo }))} />
      <Toggle label={`Use WebGL for ${label.toLowerCase()} rings`} value={media.webgl} onChange={webgl => onChange(current => ({ ...current, webgl }))}
      />
    </div>
  );
}

const headings: Record<SettingsTab, [string, string]> = {
  'site-layout': ['Page layout and copy', 'Reorder sections and edit the text visitors see.'],
  appearance: ['Design and 3D effects', 'Edit the palette, typography, spacing, and both rings animations.'],
  'contact-settings': ['Contact form', 'Choose how visitors contact you and edit the form labels and confirmation.'],
  seo: ['Search and social previews', 'Control the page title, description, share image, and browser icon.'],
};

export function SiteSettingsEditor({ tab, data, update }: { tab: SettingsTab; data: PortfolioData; update: UpdateSettings }) {
  const site = siteSettings(data);
  const [headline, summary] = headings[tab];
  const set = <GroupKey extends keyof SiteSettings, Key extends keyof SiteSettings[GroupKey]>(
    group: GroupKey, key: Key, value: SiteSettings[GroupKey][Key],
  ) => update(settings => ({ ...settings, [group]: { ...settings[group], [key]: value } }));
  const updateSection = <Key extends keyof SiteSettings['sections'][SectionId]>(id: SectionId, key: Key, value: SiteSettings['sections'][SectionId][Key]) =>
    update(settings => ({ ...settings, sections: { ...settings.sections, [id]: { ...settings.sections[id], [key]: value } } }));

  const moveSection = (id: SectionId, offset: number) => update(settings => {
    const order = [...settings.sectionOrder];
    const index = order.indexOf(id);
    const destination = index + offset;
    if (destination < 0 || destination >= order.length) return settings;
    [order[index], order[destination]] = [order[destination], order[index]];
    return { ...settings, sectionOrder: order };
  });

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900">{headline}</h2>
        <p className="mt-1 text-sm text-slate-600">{summary}</p>
      </div>

      {tab === 'site-layout' && <>
        <Group title="Section order and headings" open>
          <ol className="space-y-3">
            {site.sectionOrder.map((id, index) => {
              const pane = site.sections[id];
              const text = labels[id];
              return (
                <li key={id} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-sm">{text}</strong>
                    <div className="flex gap-2">
                      <button type="button" className={smallButton} aria-label={`Move ${text} up`} disabled={index === 0} onClick={() => moveSection(id, -1)}><ArrowUp size={15} /></button>
                      <button type="button" className={smallButton} aria-label={`Move ${text} down`} disabled={index === site.sectionOrder.length - 1} onClick={() => moveSection(id, 1)}><ArrowDown size={15} /></button>
                    </div>
                  </div>
                  <div className={grid}>
                    <Toggle label={`Show ${text} section`} value={pane.visible} onChange={value => updateSection(id, 'visible', value)} />
                    <Toggle label={`Show ${text} in navigation`} value={pane.inNavigation} onChange={value => updateSection(id, 'inNavigation', value)} />
                    <TextField label={`${text} navigation label`} value={pane.navigationLabel} onChange={value => updateSection(id, 'navigationLabel', value)} />
                    <TextField label={`${text} eyebrow`} value={pane.eyebrow} onChange={value => updateSection(id, 'eyebrow', value)} />
                    <TextField label={`${text} heading`} value={pane.title} onChange={value => updateSection(id, 'title', value)} />
                    <TextField label={`${text} heading accent`} value={pane.accent} onChange={value => updateSection(id, 'accent', value)} />
                  </div>
                </li>
              );
            })}
          </ol>
        </Group>
        <Group title="Header and hero">
          <div className={grid}>
            <Toggle label="Show navigation header" value={site.header.visible} onChange={value => set('header', 'visible', value)} />
            <Toggle label="Show brand mark" value={site.header.mark} onChange={value => set('header', 'mark', value)} />
            <AssetField label="Custom logo URL" value={site.header.logo} onChange={value => set('header', 'logo', value)} />
            <TextField label="Header button text" value={site.header.contactLabel} onChange={value => set('header', 'contactLabel', value)} />
            <TextField label="Header button destination" value={site.header.contactHref} max={2048} onChange={value => set('header', 'contactHref', value)} />
            <Toggle label="Show hero" value={site.hero.visible} onChange={value => set('hero', 'visible', value)} />
            <TextField label="Name introduction" value={site.hero.introduction} onChange={value => set('hero', 'introduction', value)} />
            <TextField label="Hero eyebrow" value={site.hero.eyebrow} onChange={value => set('hero', 'eyebrow', value)} note="Leave blank to use your professional title." />
            <TextField label="Hero primary button text" value={site.hero.primaryLabel} onChange={value => set('hero', 'primaryLabel', value)} />
            <TextField label="Hero primary button destination" value={site.hero.primaryHref} max={2048} onChange={value => set('hero', 'primaryHref', value)} />
            <TextField label="Hero secondary button text" value={site.hero.secondaryLabel} onChange={value => set('hero', 'secondaryLabel', value)} />
            <TextField label="Hero secondary button destination" value={site.hero.secondaryHref} max={2048} onChange={value => set('hero', 'secondaryHref', value)} />
            <TextField label="Hero About link text" value={site.hero.aboutLabel} onChange={value => set('hero', 'aboutLabel', value)} />
            <TextField label="Hero résumé link text" value={site.hero.resumeLabel} onChange={value => set('hero', 'resumeLabel', value)} />
            <Toggle label="Show hero highlights" value={site.hero.showHighlights} onChange={value => set('hero', 'showHighlights', value)} />
            <Toggle label="Show outlined name" value={site.hero.showOutline} onChange={value => set('hero', 'showOutline', value)} />
            <Toggle label="Show skill orbit" value={site.hero.showOrbit} onChange={value => set('hero', 'showOrbit', value)} />
            <TextField label="Orbit skills" value={site.hero.orbitSkills.join(',')} max={1200}
              onChange={value => set('hero', 'orbitSkills', value.split(','))}
              note="Comma-separated skill names. The orbit shows up to ten; clear the field for automatic selection." />
          </div>
        </Group>
        <Group title="About cards">
          <Toggle label="Show About highlights" value={site.about.showHighlights} onChange={value => set('about', 'showHighlights', value)} />
          {site.about.cards.map((card, index) => {
            const change = (patch: Partial<typeof card>) => update(settings => ({
              ...settings, about: { ...settings.about, cards: settings.about.cards.map(item => item.id === card.id ? { ...item, ...patch } : item) },
            }));
            return <div className={`${grid} rounded-xl border border-slate-200 p-3`} key={card.id}>
              <TextField label={`Card ${index + 1} title`} value={card.title} onChange={title => change({ title })} />
              <Choice label={`Card ${index + 1} icon`} value={card.iconName} choices={iconNames.map(name => [name, name] as const)} onChange={iconName => change({ iconName })} />
              <TextField label={`Card ${index + 1} description`} value={card.description} max={8000} lines={2} onChange={description => change({ description })} />
              <div className="self-end"><Action label={`Remove card ${index + 1}`} remove onClick={() => set('about', 'cards', site.about.cards.filter(item => item.id !== card.id))} /></div>
            </div>;
          })}
          <Action label="Add About card" onClick={() => set('about', 'cards', [...site.about.cards, { id: crypto.randomUUID(), title: '', description: '', iconName: 'Database' }])} />
        </Group>
        <Group title="Skills, experience, and project controls">
          <div className={grid}>
            <TextField label="Skills search label" value={site.skills.searchLabel} onChange={value => set('skills', 'searchLabel', value)} />
            <TextField label="All skills button text" value={site.skills.allLabel} onChange={value => set('skills', 'allLabel', value)} />
            <TextField label="Empty skills search text" value={site.skills.emptyText} onChange={value => set('skills', 'emptyText', value)} />
            <Toggle label="Show skill levels" value={site.skills.showLevels} onChange={value => set('skills', 'showLevels', value)} />
            <Toggle label="Use individual skill colors" value={site.skills.useSkillColors} onChange={value => set('skills', 'useSkillColors', value)} />
            <TextField label="Experience expand button text" value={site.experience.expandLabel} onChange={value => set('experience', 'expandLabel', value)} />
            <TextField label="Experience collapse button text" value={site.experience.collapseLabel} onChange={value => set('experience', 'collapseLabel', value)} />
            <TextField label="Case study button text" value={site.projects.buttonLabel} onChange={value => set('projects', 'buttonLabel', value)} />
          </div>
        </Group>
        <Group title="Footer">
          <div className={grid}>
            <Toggle label="Show footer" value={site.footer.visible} onChange={value => set('footer', 'visible', value)} />
            <Toggle label="Show footer bio" value={site.footer.showBio} onChange={value => set('footer', 'showBio', value)} />
            <TextField label="Footer bio override" value={site.footer.bio} max={8000} lines={2} onChange={value => set('footer', 'bio', value)} note="Leave blank to use the short bio." />
            <TextField label="Footer navigation title" value={site.footer.portfolioLabel} onChange={value => set('footer', 'portfolioLabel', value)} />
            <TextField label="Footer social links title" value={site.footer.connectLabel} onChange={value => set('footer', 'connectLabel', value)} />
            <TextField label="Footer résumé link text" value={site.footer.resumeLabel} onChange={value => set('footer', 'resumeLabel', value)} />
            <TextField label="Back-to-top link text" value={site.footer.backLabel} onChange={value => set('footer', 'backLabel', value)} />
          </div>
          {site.footer.links.map((link, index) => (
            <div className={`${grid} rounded-xl border border-slate-200 p-3`} key={link.id}>
              <TextField label={`Footer link ${index + 1} text`} value={link.label}
                onChange={label => set('footer', 'links', site.footer.links.map(item => item.id === link.id ? { ...item, label } : item))} />
              <TextField label={`Footer link ${index + 1} destination`} value={link.href} max={2048}
                onChange={href => set('footer', 'links', site.footer.links.map(item => item.id === link.id ? { ...item, href } : item))} />
              <div><Action label={`Remove footer link ${index + 1}`} remove onClick={() => set('footer', 'links', site.footer.links.filter(item => item.id !== link.id))} /></div>
            </div>
          ))}
          <Action label="Add footer link" onClick={() => set('footer', 'links', [...site.footer.links, { id: crypto.randomUUID(), label: '', href: '' }])} />
        </Group>
      </>}

      {tab === 'appearance' && <>
        <Group title="Color palette" open>
          <div className={grid}>
            {([
              ['background', 'Page background'], ['panel', 'Panel background'], ['raisedPanel', 'Raised panel'], ['text', 'Main text'],
              ['muted', 'Muted text'], ['silver', 'Secondary text'], ['accent', 'Accent color'],
              ['accentHover', 'Bright accent'], ['blue', 'Orbit blue'], ['heroText', 'Hero text'],
            ] as const).map(([key, label]) => (
              <div key={key} className="flex items-end gap-2">
                <input className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                  type="color" aria-label={`${label} picker`} value={/^#[0-9a-f]{6}$/i.test(site.theme[key]) ? site.theme[key] : defaultSiteSettings.theme[key]}
                  onChange={event => set('theme', key, event.target.value)} />
                <TextField label={label} value={site.theme[key]} max={7} onChange={value => set('theme', key, value)} />
              </div>
            ))}
          </div>
          <button type="button" className={smallButton} onClick={() => update(settings => ({ ...settings, theme: { ...defaultSiteSettings.theme } }))}>Restore default theme</button>
        </Group>
        <Group title="Typography and spacing">
          <div className={grid}>
            <Choice label="Main font" value={site.theme.font} choices={[[ 'inter-tight', 'Inter Tight' ], [ 'system', 'System font' ]]} onChange={value => set('theme', 'font', value)} />
            <Choice label="Accent font" value={site.theme.italicFont} choices={[[ 'newsreader', 'Newsreader' ], [ 'georgia', 'Georgia' ]]} onChange={value => set('theme', 'italicFont', value)} />
            <NumberField label="Content width (px)" value={site.theme.width} min={800} max={1600} onChange={value => set('theme', 'width', value)} />
            <NumberField label="Card corner radius (px)" value={site.theme.radius} min={0} max={36} onChange={value => set('theme', 'radius', value)} />
            <NumberField label="Section spacing (%)" value={site.theme.spacing} min={50} max={150} onChange={value => set('theme', 'spacing', value)} />
            <Toggle label="Animate sections as they enter" value={site.theme.reveal} onChange={value => set('theme', 'reveal', value)} />
          </div>
        </Group>
        <Group title="Hero rings" open><MediaFields label="Hero" media={site.hero.media}
          onChange={change => update(settings => ({ ...settings, hero: { ...settings.hero, media: change(settings.hero.media) } }))} /></Group>
        <Group title="Contact rings" open><MediaFields label="Contact" media={site.contact.media}
          onChange={change => update(settings => ({ ...settings, contact: { ...settings.contact, media: change(settings.contact.media) } }))} /></Group>
      </>}

      {tab === 'contact-settings' && <>
        <Group title="Contact action" open>
          <div className={grid}>
            <Choice label="Contact action" value={site.contact.mode} choices={[[ 'form', 'Show message form' ], [ 'link', 'Open a link' ], [ 'off', 'Hide contact action' ]]}
              onChange={value => set('contact', 'mode', value)} />
            <TextField label="Contact action link" value={site.contact.link} max={2048} onChange={value => set('contact', 'link', value)}
              note="Used in link mode. Supports website and mailto links." />
            <TextField label="Contact introduction" value={site.contact.intro} max={8000} lines={3} onChange={value => set('contact', 'intro', value)} />
            <TextField label="Contact button text" value={site.contact.buttonLabel} onChange={value => set('contact', 'buttonLabel', value)} />
          </div>
        </Group>
        <Group title="Form labels and confirmation" open>
          <div className={grid}>
            {([
              ['formTitle', 'Form title'], ['closeLabel', 'Close form button text'], ['nameLabel', 'Name field label'],
              ['emailLabel', 'Email field label'], ['subjectLabel', 'Subject field label'], ['messageLabel', 'Message field label'],
              ['submitLabel', 'Submit button text'], ['successTitle', 'Confirmation heading'],
            ] as const).map(([key, label]) => <TextField key={key} label={label} value={site.contact[key]} onChange={value => set('contact', key, value)} />)}
            <TextField label="Confirmation message" value={site.contact.successMessage} max={8000} lines={3}
              onChange={value => set('contact', 'successMessage', value)} note="Use {name} and {subject} to insert the sender’s input." />
            <NumberField label="Close confirmation after (ms)" value={site.contact.closeAfter} min={0} max={30_000}
              onChange={value => set('contact', 'closeAfter', value)} />
          </div>
          <p className="text-xs text-slate-600">Use 0 to leave the confirmation open. Email delivery is configured on the server.</p>
        </Group>
        <Group title="Subject options" open>
          {site.contact.subjectOptions.map((option, index) => {
            const change = (patch: Partial<typeof option>) => set('contact', 'subjectOptions',
              site.contact.subjectOptions.map((item, current) => current === index ? { ...item, ...patch } : item));
            return <div className={`${grid} rounded-xl border border-slate-200 p-3`} key={index}>
              <TextField label={`Subject ${index + 1} label`} value={option.label} onChange={label => change({ label })} />
              <TextField label={`Subject ${index + 1} email value`} value={option.value} max={120} onChange={value => change({ value })} />
              <div><Action label={`Remove subject ${index + 1}`} remove onClick={() => set('contact', 'subjectOptions', site.contact.subjectOptions.filter((_, current) => current !== index))} /></div>
            </div>;
          })}
          <Action label="Add subject" onClick={() => set('contact', 'subjectOptions', [...site.contact.subjectOptions, { value: '', label: '' }])} />
        </Group>
      </>}

      {tab === 'seo' && <div className={grid}>
        <TextField label="Browser title" value={site.seo.title} onChange={value => set('seo', 'title', value)} note="Leave blank to use your name and professional title." />
        <TextField label="Page description" value={site.seo.description} max={320} lines={3} onChange={value => set('seo', 'description', value)} note="Leave blank to use your short bio." />
        <AssetField label="Social preview image URL" value={site.seo.image} onChange={value => set('seo', 'image', value)} />
        <AssetField label="Browser icon URL" value={site.seo.favicon} onChange={value => set('seo', 'favicon', value)} />
      </div>}
    </div>
  );
}
