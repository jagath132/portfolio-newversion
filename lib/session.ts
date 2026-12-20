import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpError, type Request } from './http.js';

const cookie = 'portfolio_session';
const lifetime = 60 * 60 * 4;

function localDevelopment(req: Request) {
  const loopback = (address?: string) => address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
  return process.env.PORTFOLIO_LOCAL_ADMIN === '1'
    && process.argv.includes('--dev')
    && (process.env.HOST === undefined || process.env.HOST === '127.0.0.1' || process.env.HOST === '::1')
    && !process.env.VERCEL && process.env.TRUST_PROXY !== '1'
    && !req.headers.forwarded && !req.headers['x-forwarded-for'] && !req.headers['x-forwarded-host']
    && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(req.headers.host ?? '')
    && loopback(req.socket.localAddress) && loopback(req.socket.remoteAddress);
}

function config(req: Request) {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSCODE;
  const secret = process.env.ADMIN_SESSION_SECRET;
  const minimumLength = localDevelopment(req) ? 4 : 8;
  if (!username.trim()) {
    throw new HttpError(503, 'Admin sign-in is unavailable. Set ADMIN_USERNAME on the server.');
  }
  if (!password || password.length < minimumLength) {
    throw new HttpError(503, `Admin sign-in is unavailable. Set ADMIN_PASSCODE to at least ${minimumLength} characters.`);
  }
  if (!secret || secret.length < 32) {
    throw new HttpError(503, 'Admin sign-in is unavailable. Set ADMIN_SESSION_SECRET to at least 32 characters.');
  }
  if (password === secret) {
    throw new HttpError(503, 'Admin sign-in is unavailable. ADMIN_PASSCODE and ADMIN_SESSION_SECRET must be different.');
  }
  return { username, password, secret };
}

function match(a: string, b: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

function sign(req: Request, value: string) {
  const { secret, password } = config(req);
  return createHmac('sha256', secret).update(password).update('\n').update(value).digest('base64url');
}

export function isAuthorized(req: Request) {
  const token = req.headers.cookie?.split(';').map(entry => entry.trim()).find(entry => entry.startsWith(cookie + '='))?.slice(cookie.length + 1);
  if (!token || !/^\d{10,12}\.[\w-]{24}\.[\w-]{43}$/.test(token)) return false;
  const [expires, nonce, signature] = token.split('.');
  return Number(expires) > Math.floor(Date.now() / 1000) && match(signature, sign(req, expires + '.' + nonce));
}

export function requireAdmin(req: Request) {
  if (!isAuthorized(req)) throw new HttpError(401, 'Sign in again to continue.');
}

export function createSession(req: Request, username: string, password: string) {
  const credentials = config(req);
  if (!match(username.trim(), credentials.username) || !match(password, credentials.password)) {
    throw new HttpError(401, 'The username or password is incorrect.');
  }
  const payload = Math.floor(Date.now() / 1000 + lifetime) + '.' + randomBytes(18).toString('base64url');
  return payload + '.' + sign(req, payload);
}

export function sessionCookie(req: Request, value = '') {
  const secure = process.env.VERCEL
    || (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-proto'] === 'https')
    || Boolean((req.socket as NodeJS.Socket & { encrypted?: boolean }).encrypted);
  return cookie + '=' + value + '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=' + (value ? lifetime : 0)
    + (secure ? '; Secure' : '');
}
