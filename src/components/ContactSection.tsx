import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { Rings } from './Rings';
import { usePortfolio } from '../context/PortfolioContext';
import { visibleHref } from '../data/siteSettings';
import { SectionHeading } from './PortfolioSection';

const initialForm = { name: '', email: '', subject: '', message: '' };
const deliveryError = 'We could not confirm delivery. Your draft is still here. Please try again.';

async function submitContact(form: typeof initialForm, website: FormDataEntryValue | null) {
  const name = form.name.trim();
  const email = form.email.trim();
  const message = form.message.trim();
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ name, email, message, subject: form.subject, website: website ?? '' }),
    signal: AbortSignal.timeout(18000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) return typeof result?.error === 'string' ? result.error : deliveryError;
  if (result?.success === true) return null;
  if (result?.provider !== 'web3forms' || !result.accessKey || !result.subject) return deliveryError;

  const payload = new FormData();
  payload.set('access_key', result.accessKey);
  payload.set('name', name);
  payload.set('email', email);
  payload.set('replyto', email);
  payload.set('subject', result.subject);
  payload.set('message', message);
  const delivery = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: payload,
    signal: AbortSignal.timeout(15000),
  });
  if (delivery.status === 429) return 'Too many messages. Your draft is still here. Please try again later.';
  const receipt = await delivery.json().catch(() => null);
  return delivery.ok && receipt?.success === true ? null : deliveryError;
}

export function ContactSection() {
  const { site } = usePortfolio();
  const settings = site.contact;
  const heading = site.sections.contact;
  const contactLink = visibleHref(settings.link, site);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const connect = useRef<HTMLButtonElement>(null);
  const name = useRef<HTMLInputElement>(null);
  const subject = settings.subjectOptions.some(option => option.value === formData.subject)
    ? formData.subject : settings.subjectOptions[0]?.value ?? 'General inquiry';

  useEffect(() => {
    if (showForm && !submittedMessage) name.current?.focus();
  }, [showForm, submittedMessage]);

  useEffect(() => {
    if (submittedMessage === null || settings.closeAfter === 0) return;
    const timer = window.setTimeout(() => {
      setShowForm(false);
      setSubmittedMessage(null);
      connect.current?.focus({ preventScroll: true });
    }, settings.closeAfter);
    return () => window.clearTimeout(timer);
  }, [submittedMessage, settings.closeAfter]);

  function closeForm() {
    setShowForm(false);
    connect.current?.focus({ preventScroll: true });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const website = new FormData(event.currentTarget).get('botcheck');
    setSubmitting(true);
    setSubmittedMessage(null);
    setErrorMessage(null);

    try {
      const error = await submitContact({ ...formData, subject }, website);
      if (error !== null) {
        setErrorMessage(error);
        return;
      }
      setSubmittedMessage(settings.successMessage.replace(/\{(name|subject)\}/g, (_, token: string) =>
        token === 'name' ? formData.name : subject));
      setFormData(initialForm);
    } catch {
      setErrorMessage(deliveryError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="portfolio-contact" id="contact" aria-labelledby="contact-title" tabIndex={-1}>
      <Rings media={settings.media} lazy />
      <div className="portfolio-wrap contact-content">
        <header data-reveal>
          {heading.eyebrow && <p className="portfolio-mono contact-eyebrow">{heading.eyebrow}</p>}
          <h2 id="contact-title"><SectionHeading settings={heading} /></h2>
          {settings.intro && <p>{settings.intro}</p>}
          {settings.mode === 'form' && <button className="portfolio-button is-primary" type="button" ref={connect}
            aria-expanded={showForm}
            aria-controls="portfolio-contact-form" onClick={() => showForm ? closeForm() : setShowForm(true)}>
            {showForm ? settings.closeLabel : settings.buttonLabel} <span className="arrow-disc"><ArrowRight size={14} aria-hidden="true" /></span>
          </button>}
          {settings.mode === 'link' && contactLink && <a className="portfolio-button is-primary" href={contactLink}>
            {settings.buttonLabel} <span className="arrow-disc"><ArrowRight size={14} aria-hidden="true" /></span>
          </a>}
        </header>
        {settings.mode === 'form' && <div id="portfolio-contact-form" className="portfolio-card contact-panel" hidden={!showForm}
          onKeyDown={event => { if (event.key === 'Escape') closeForm(); }}>
          <div className="contact-panel-head">
            <h3>{settings.formTitle}</h3>
            <button type="button" className="portfolio-icon-button" aria-label="Close form" onClick={closeForm}><X size={19} /></button>
          </div>
          {submittedMessage !== null ? (
            <div className="contact-success" role="status">
              <CheckCircle2 size={30} aria-hidden="true" />
              <div><strong>{settings.successTitle}</strong>{submittedMessage && <p>{submittedMessage}</p>}</div>
            </div>
          ) : (
            <form className="portfolio-form" onSubmit={handleSubmit} aria-busy={submitting}>
              <input type="checkbox" name="botcheck" hidden tabIndex={-1} autoComplete="off" />
              {errorMessage && <p role="alert" className="contact-error">{errorMessage}</p>}
              <div className="contact-pair">
                <label htmlFor="contact-name"><span className="portfolio-mono">{settings.nameLabel}</span>
                  <input ref={name} id="contact-name" value={formData.name} required autoComplete="name" maxLength={100}
                    onChange={event => setFormData({ ...formData, name: event.target.value })} />
                </label>
                <label htmlFor="contact-email"><span className="portfolio-mono">{settings.emailLabel}</span>
                  <input id="contact-email" type="email" value={formData.email} required autoComplete="email" maxLength={254}
                    onChange={event => setFormData({ ...formData, email: event.target.value })} />
                </label>
              </div>
              {settings.subjectOptions.length > 0 && <label htmlFor="contact-subject"><span className="portfolio-mono">{settings.subjectLabel}</span>
                <select id="contact-subject" value={subject} onChange={event => setFormData({ ...formData, subject: event.target.value })}>
                  {settings.subjectOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>}
              <label htmlFor="contact-message"><span className="portfolio-mono">{settings.messageLabel}</span>
                <textarea id="contact-message" value={formData.message} required maxLength={5000} rows={5}
                  onChange={event => setFormData({ ...formData, message: event.target.value })} />
              </label>
              <button type="submit" className="portfolio-button is-primary" disabled={submitting}>
                {submitting ? 'Sending message…' : settings.submitLabel} <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          )}
        </div>}
      </div>
    </section>
  );
}
