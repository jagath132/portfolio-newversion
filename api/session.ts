import { body, clientAddress, endpoint, HttpError, json, sameOrigin } from '../lib/http.js';
import { createSession, isAuthorized, sessionCookie } from '../lib/session.js';
import { isRateLimited } from '../lib/storage.js';

export default endpoint(['GET', 'POST', 'DELETE'], async (req, res) => {
  if (req.method === 'GET') {
    json(res, 200, { authorized: isAuthorized(req) });
    return;
  }
  sameOrigin(req);
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', sessionCookie(req));
    json(res, 200, { authorized: false });
    return;
  }
  const { passcode } = await body(req, 2048);
  if (typeof passcode !== 'string' || passcode.length > 512) throw new HttpError(400, 'Enter a valid passcode.');
  if (await isRateLimited('login', clientAddress(req), 8, 15 * 60)) {
    throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.');
  }
  res.setHeader('Set-Cookie', sessionCookie(req, createSession(req, passcode)));
  json(res, 200, { authorized: true });
});
