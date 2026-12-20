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
  const credentials = await body(req, 2048);
  const username = typeof credentials.username === 'string' ? credentials.username : 'admin';
  const password = typeof credentials.password === 'string'
    ? credentials.password
    : typeof credentials.passcode === 'string'
      ? credentials.passcode
      : '';
  if (!username.trim() || password.length > 512) throw new HttpError(400, 'Enter a valid username and password.');
  if (await isRateLimited('login', clientAddress(req), 8, 15 * 60)) {
    throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.');
  }
  res.setHeader('Set-Cookie', sessionCookie(req, createSession(req, username, password)));
  json(res, 200, { authorized: true });
});
