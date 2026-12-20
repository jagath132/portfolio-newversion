import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import contact from '../api/contact';
import portfolio from '../api/portfolio';
import session from '../api/session';
import image from '../api/image';
import { readPortfolio } from '../lib/storage';
import { isPortfolio, publicLink } from '../src/data/schema';
import { portfolioSeed } from '../src/data/portfolioData';
import { defaultSiteSettings, siteSettings } from '../src/data/siteSettings';

test('seed validates and the URL validator rejects placeholders', () => {
  assert.equal(isPortfolio(portfolioSeed), true);
  assert.equal(publicLink('#'), undefined);
  assert.equal(publicLink('/jagath-r-resume.pdf', true), '/jagath-r-resume.pdf');
  assert.equal(siteSettings(portfolioSeed).contact.media.mode, 'animated');
});

test('API persists revisions and reports real delivery outcomes', async () => {
  const dataPath = await mkdtemp(join(tmpdir(), 'portfolio-api-test-'));
  Object.assign(process.env, {
    ADMIN_PASSCODE: 'local-test-passcode',
    ADMIN_SESSION_SECRET: 'independent-testing-secret-at-least-32-characters',
    PORTFOLIO_STATE_DIR: dataPath,
    RESEND_API_KEY: 'local-test-provider',
    CONTACT_FROM_EMAIL: 'sender@example.com',
    CONTACT_TO_EMAIL: 'owner@example.com',
  });
  delete process.env.VERCEL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  const server = createServer((req, res) => {
    const route = new URL(req.url ?? '/', 'http://localhost').pathname;
    const handler = { '/api/portfolio': portfolio, '/api/contact': contact, '/api/session': session, '/api/image': image }[route];
    if (handler) void handler(req, res);
    else res.writeHead(404).end();
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const originalFetch = globalThis.fetch;
  let delivery: 'rejected' | 'disconnected' | 'accepted' = 'rejected';
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options?.method, 'POST');
    calls++;
    if (delivery === 'disconnected') throw new Error('Mock provider outage');
    if (delivery === 'rejected') return Response.json({ message: 'Mock rejection' }, { status: 503 });
    return Response.json({ id: 'mock-email-id' });
  };
  const get = (path: string, cookie?: string) => originalFetch(base + path, { headers: cookie ? { Cookie: cookie } : undefined });
  const post = (path: string, body: unknown, cookie?: string) => originalFetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });

  try {
    const published = await get('/api/portfolio');
    const current = await published.json();
    assert.equal(published.headers.get('x-portfolio-revision'), published.headers.get('etag')?.slice(1, -1));
    assert.equal(current.personalInfo.name, portfolioSeed.personalInfo.name);
    const revision = published.headers.get('ETag')!.slice(1, -1);
    const data = { ...current, personalInfo: { ...current.personalInfo, title: 'Updated title' }, site: structuredClone(defaultSiteSettings) };
    data.site.theme.accent = '#A64F27';
    const login = await post('/api/session', { passcode: process.env.ADMIN_PASSCODE });
    assert.equal(login.status, 200);
    const cookieHeader = login.headers.get('set-cookie')!;
    assert.match(cookieHeader, /HttpOnly/);
    assert.match(cookieHeader, /SameSite=Strict/);
    const cookie = cookieHeader.split(';')[0];
    const saved = await post('/api/portfolio', { data, revision }, cookie);
    assert.equal(saved.status, 200);
    assert.equal((await readPortfolio()).data.personalInfo.title, 'Updated title');

    process.env.VERCEL = '1';
    process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    const incompleteRedis = await post('/api/portfolio', { data, revision }, cookie);
    assert.equal(incompleteRedis.status, 503);
    assert.match((await incompleteRedis.json()).error, /UPSTASH_REDIS_REST_URL.*UPSTASH_REDIS_REST_TOKEN/);
    delete process.env.VERCEL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    const refreshed = await get('/api/portfolio');
    const edited = await refreshed.json();
    assert.equal(edited.personalInfo.title, 'Updated title');
    assert.equal(edited.site.theme.accent, '#A64F27');
    assert.equal((await post('/api/portfolio', { data, revision }, cookie)).status, 409);

    const invalid = await post('/api/portfolio', { data: {}, revision: refreshed.headers.get('ETag')!.slice(1, -1) }, cookie);
    assert.equal(invalid.status, 422);
    const unsafeDestination = structuredClone(data);
    unsafeDestination.site.hero.primaryHref = 'javascript:alert(1)';
    const validRevision = refreshed.headers.get('ETag')!.slice(1, -1);
    assert.equal((await post('/api/portfolio', { data: unsafeDestination, revision: validRevision }, cookie)).status, 422);

    const message = { name: 'Local Review', email: 'visitor@example.com', message: 'Test inquiry', subject: 'Hiring' };
    const rejected = await post('/api/contact', message);
    assert.equal(rejected.status, 502);
    assert.match((await rejected.json()).error, /try again/i);
    delivery = 'disconnected';
    assert.equal((await post('/api/contact', message)).status, 502);
    delivery = 'accepted';
    const sent = await post('/api/contact', message);
    assert.equal(sent.status, 200);
    assert.deepEqual(await sent.json(), { success: true });
    assert.equal(calls, 3);
    data.site.contact.mode = 'off';
    assert.equal((await post('/api/portfolio', { data, revision: validRevision }, cookie)).status, 200);
    assert.equal((await post('/api/contact', message)).status, 403);
    assert.equal(calls, 3);

    const names = ['ADMIN_PASSCODE', 'PORTFOLIO_LOCAL_ADMIN', 'HOST', 'TRUST_PROXY'] as const;
    const oldConfig = names.map(key => [key, process.env[key]] as const);
    Object.assign(process.env, { ADMIN_PASSCODE: 'demo2026', PORTFOLIO_LOCAL_ADMIN: '1', HOST: '127.0.0.1', TRUST_PROXY: '0' });
    const originalArgv = process.argv;
    try {
      process.argv = originalArgv.filter(arg => arg !== '--dev');
      assert.equal((await post('/api/session', { passcode: 'demo2026' })).status, 200);
      process.argv = [...process.argv, '--dev'];
      const localLogin = await post('/api/session', { passcode: 'demo2026' });
      assert.equal(localLogin.status, 200);
      const localCookie = localLogin.headers.get('set-cookie')!.split(';')[0];
      assert.deepEqual(await (await get('/api/session', localCookie)).json(), { authorized: true });
      const proxied = await originalFetch(base + '/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '192.0.2.1' },
        body: JSON.stringify({ passcode: 'demo2026' }),
      });
      assert.equal(proxied.status, 200);
    } finally {
      process.argv = originalArgv;
      for (const [key, value] of oldConfig) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  } finally {
    globalThis.fetch = originalFetch;
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
    await rm(dataPath, { recursive: true, force: true });
  }
});

