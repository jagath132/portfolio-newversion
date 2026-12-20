import { body, clientAddress, endpoint, HttpError, json, sameOrigin } from '../lib/http.js';
import { isRateLimited, readPortfolio } from '../lib/storage.js';
import { siteSettings } from '../src/data/siteSettings.js';
import { validEmail } from '../src/data/schema.js';
import { createHash } from 'node:crypto';

function trimmed(value: unknown) { return typeof value === 'string' ? value.trim() : ''; }

export default endpoint(['POST'], async (req, res) => {
  sameOrigin(req);
  const input = await body(req, 24_000);
  if (typeof input.website === 'string' && input.website.trim()) throw new HttpError(400, 'The message could not be submitted.');
  const name = trimmed(input.name);
  const email = trimmed(input.email);
  const message = trimmed(input.message);
  const subject = trimmed(input.subject) || 'General inquiry';
  if (!name || name.length > 100 || /[\r\n]/.test(name) || email.length > 254 || !validEmail.test(email)
    || !message || message.length > 5000 || subject.length > 120 || /[\r\n]/.test(subject)) {
    throw new HttpError(422, 'Enter a name, a valid email, and a message of up to 5,000 characters.');
  }
  const { data } = await readPortfolio();
  const site = siteSettings(data);
  if (!site.sections.contact.visible || site.contact.mode !== 'form') {
    throw new HttpError(403, 'The contact form is closed.');
  }
  const resend = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY;
  if (resend ? !from || !to : !accessKey) throw new HttpError(503, 'Message delivery is temporarily unavailable.');
  if (await isRateLimited('contact', clientAddress(req), 5, 10 * 60)) {
    throw new HttpError(429, 'Too many messages. Please try again in 10 minutes.');
  }

  try {
    const title = 'Portfolio inquiry: ' + subject;
    const payload = resend
      ? { from, to: [to], reply_to: email, subject: title, text: name + ' <' + email + '>\n\n' + message }
      : { access_key: accessKey, name, email, replyto: email, subject: title, message };
    const content = JSON.stringify(payload);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (resend) {
      headers.Authorization = 'Bearer ' + resend;
      headers['Idempotency-Key'] = 'portfolio/' + createHash('sha256').update(content).digest('hex');
    }
    const response = await fetch(resend ? 'https://api.resend.com/emails' : 'https://api.web3forms.com/submit', {
      method: 'POST', headers, body: content,
      signal: AbortSignal.timeout(8000),
    });
    const result = await response.json();
    if (response.ok && (resend ? typeof result.id === 'string' : result.success === true)) {
      json(res, 200, { success: true });
      return;
    }
  } catch {
    // The visitor can retry and their form contents stay intact.
  }
  throw new HttpError(502, 'The message could not be sent. Your draft is still here. Please try again.');
});
