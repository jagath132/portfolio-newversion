import { body, clientAddress, endpoint, HttpError, json, sameOrigin } from '../lib/http.js';
import { isRateLimited, readPortfolio } from '../lib/storage.js';
import { siteSettings } from '../src/data/siteSettings.js';
import { validEmail } from '../src/data/schema.js';
import { createHash } from 'node:crypto';

function trimmed(value: unknown) { return typeof value === 'string' ? value.trim() : ''; }

const web3FormsId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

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
  const resend = trimmed(process.env.RESEND_API_KEY);
  const from = trimmed(process.env.CONTACT_FROM_EMAIL);
  const to = trimmed(process.env.CONTACT_TO_EMAIL);
  const accessKey = trimmed(process.env.WEB3FORMS_ACCESS_KEY);
  if (resend ? !from || !to : !web3FormsId.test(accessKey)) {
    throw new HttpError(503, 'Message delivery is temporarily unavailable.');
  }
  if (await isRateLimited('contact', clientAddress(req), 5, 10 * 60)) {
    throw new HttpError(429, 'Too many messages. Please try again in 10 minutes.');
  }

  const title = 'Portfolio inquiry: ' + subject;
  if (!resend) {
    // Web3Forms expects a browser submission. Its public form ID is not a delivery receipt.
    json(res, 200, { provider: 'web3forms', accessKey, subject: title });
    return;
  }

  try {
    const content = JSON.stringify({
      from, to: [to], reply_to: email, subject: title, text: name + ' <' + email + '>\n\n' + message,
    });
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: 'Bearer ' + resend,
        'Idempotency-Key': 'portfolio/' + createHash('sha256').update(content).digest('hex'),
      },
      body: content,
      signal: AbortSignal.timeout(8000),
    });
    const result = await response.json().catch(() => null);
    if (response.ok && typeof result?.id === 'string' && result.id) {
      json(res, 200, { success: true });
      return;
    }
    console.error('Resend did not confirm the contact message', response.status);
  } catch (error) {
    console.error('Resend request failed', error instanceof Error ? error.name : 'UnknownError');
  }
  throw new HttpError(502, 'The message could not be sent. Your draft is still here. Please try again.');
});
