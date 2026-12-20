import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('production startup, original portfolio and editor, contact feedback and saving', async () => {
  const storage = await mkdtemp(join(tmpdir(), 'portfolio-e2e-'));
  const passcode = 'test-portfolio-admin';
  const child = spawn(process.execPath, ['dist/server.mjs'], {
    env: {
      ...process.env,
      PORT: '0', HOST: '127.0.0.1', PORTFOLIO_STATE_DIR: storage,
      UPSTASH_REDIS_REST_URL: '', UPSTASH_REDIS_REST_TOKEN: '', VERCEL: '',
      ADMIN_PASSCODE: passcode, ADMIN_SESSION_SECRET: 'e2e-test-session-secret-long-and-separate',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let browser;
  try {
    const origin = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server did not start')), 10000);
      child.once('exit', code => { clearTimeout(timeout); reject(new Error('Server exited with ' + code)); });
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.stdout.on('data', chunk => {
        const match = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) { clearTimeout(timeout); resolve(match[0]); }
      });
      child.stderr.on('data', chunk => process.stderr.write(chunk));
    });
    const health = await fetch(origin + '/api/health');
    assert.deepEqual(await health.json(), { status: 'ok' });
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const browserErrors = [];
    page.on('pageerror', error => browserErrors.push(error.message));
    await page.goto(origin);
    await page.getByRole('heading', { name: /HI, I'M JAGATH R\./i }).waitFor();
    await page.getByRole('button', { name: 'VIEW MY WORK' }).waitFor();
    assert.deepEqual(await page.locator('main > section[id]').evaluateAll(sections => sections.map(section => section.id)),
      ['about', 'education', 'skills', 'experience', 'projects', 'contact']);
    const menu = page.getByRole('button', { name: 'Toggle Navigation Menu' });
    await menu.press('Enter');
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');

    const firstProject = page.getByRole('button', { name: /View details for sales analysis dashboard/i });
    await firstProject.focus();
    await page.keyboard.press('Enter');
    const projectDialog = page.getByRole('dialog', { name: /sales analysis dashboard/i });
    await projectDialog.waitFor();
    await projectDialog.getByRole('button', { name: 'Key Metrics & Impact' }).click();
    await projectDialog.getByText('Revenue Analyzed').waitFor();
    assert.equal(new URL(page.url()).pathname, '/');
    await page.keyboard.press('Escape');
    await projectDialog.waitFor({ state: 'hidden' });

    await page.goto(origin + '/projects/sales-analysis');
    await projectDialog.waitFor();
    await projectDialog.getByRole('button', { name: 'Close Modal' }).click();
    await page.getByRole('heading', { name: 'Selected projects.', exact: true }).waitFor();

    await page.route('**/api/contact', route => route.fulfill({ status: 502, json: { error: 'Test delivery failure. Please try again.' } }));
    const contact = page.locator('#contact');
    await contact.getByRole('button', { name: /^connect\b/i }).click();
    await contact.getByLabel(/Your Name/i).fill('Local Test');
    await contact.getByLabel(/Your Email/i).fill('test@example.com');
    await contact.getByLabel(/Message Details/i).fill('Please preserve this draft.');
    await contact.getByRole('button', { name: 'SUBMIT MESSAGE' }).click();
    await page.getByRole('alert').filter({ hasText: /Test delivery failure/ }).waitFor();
    assert.equal(await contact.getByLabel(/Message Details/i).inputValue(), 'Please preserve this draft.');

    await page.goto(origin + '/admin');
    await page.getByLabel('Username').fill('admin');
    await page.getByLabel('Password', { exact: true }).fill(passcode);
    await page.getByRole('button', { name: 'UNLOCK DASHBOARD' }).click();
    const title = page.getByLabel('Professional Title');
    await title.fill('Published browser-test title');
    await page.getByRole('button', { name: 'SAVE CHANGES', exact: true }).click();
    await page.getByText('Saved successfully!').waitFor();
    await page.reload();
    await title.waitFor();
    assert.equal(await title.inputValue(), 'Published browser-test title');
    assert.equal(await page.evaluate(() => localStorage.getItem('portfolio_admin_passcode')), null);
    await page.getByRole('button', { name: 'Projects builder', exact: true }).click();
    await page.getByText('Project Title', { exact: true }).first().waitFor();

    const publicPage = await context.newPage();
    publicPage.on('pageerror', error => browserErrors.push(error.message));
    await publicPage.goto(origin);
    await publicPage.getByRole('heading', { name: 'My education.', exact: true }).waitFor();
    const zohoFilter = publicPage.getByRole('button', { name: 'ZOHO ECOSYSTEM', exact: true });
    await zohoFilter.waitFor();
    const skills = publicPage.locator('#skills');
    const allSkills = skills.getByRole('button', { name: 'All skills', exact: true });
    const skillSearch = skills.getByRole('searchbox');
    assert.equal(await skills.locator('.skill-card').count(), 16);
    await zohoFilter.click();
    await skillSearch.fill('CRM');
    assert.equal(await skills.locator('.skill-card').count(), 1);
    await allSkills.click();
    assert.equal(await skillSearch.inputValue(), '');
    assert.equal(await skills.locator('.skill-card').count(), 16);
    const footer = publicPage.getByRole('contentinfo');
    assert.equal(await footer.getByRole('link', { name: 'Skills', exact: true }).locator('svg.footer-link-icon[aria-hidden="true"]').count(), 1);
    assert.equal(await footer.getByRole('link', { name: 'GitHub', exact: true }).locator('svg.footer-link-icon[aria-hidden="true"]').count(), 1);
    await page.getByRole('button', { name: 'Skills categories', exact: true }).click();
    await page.getByRole('button', { name: 'Delete ZOHO ECOSYSTEM category', exact: true }).click();
    await page.getByRole('status').filter({ hasText: /remove ZOHO ECOSYSTEM/ }).waitFor();
    assert.equal(await zohoFilter.count(), 1);

    await page.getByRole('button', { name: 'Page layout', exact: true }).click();
    await page.getByRole('button', { name: 'Move Skills up' }).click();
    await page.getByRole('button', { name: 'Move Skills up' }).click();
    await page.getByRole('checkbox', { name: 'Show Education section' }).uncheck();
    await page.getByLabel('Skills heading', { exact: true }).fill('Skills for');
    await page.getByText('Header and hero', { exact: true }).click();
    await page.getByLabel('Hero primary button text').fill('Explore my work');
    await page.getByLabel('Upload custom logo url').setInputFiles(join(process.cwd(), 'public', 'favicon-32.png'));
    await page.getByText('Image uploaded. Save changes to publish it.').waitFor();
    const logoUrl = await page.getByLabel('Custom logo URL', { exact: true }).inputValue();

    await page.getByRole('button', { name: 'Design & 3D', exact: true }).click();
    await page.getByLabel('Accent color', { exact: true }).fill('#A64F27');
    await page.getByLabel('Hero rings mode').selectOption('poster');
    await page.getByLabel('Contact rings mode').selectOption('off');
    await page.getByRole('button', { name: 'Contact form', exact: true }).click();
    await page.getByLabel('Contact button text').fill('Send an inquiry');
    await page.getByLabel('Subject 1 label', { exact: true }).fill('Automation consultation');
    await page.getByRole('button', { name: 'SEO & sharing', exact: true }).click();
    await page.getByLabel('Browser title').fill('Published portfolio metadata');
    await page.getByRole('button', { name: 'SAVE CHANGES', exact: true }).click();
    await page.getByText('Saved successfully!').waitFor();

    await publicPage.getByRole('button', { name: 'Explore my work' }).waitFor();
    await zohoFilter.waitFor({ state: 'detached' });
    assert.equal(await publicPage.getByRole('button', { name: 'Zoho CRM', exact: true }).count(), 0);
    assert.deepEqual(await publicPage.locator('main > section[id]').evaluateAll(sections => sections.map(section => section.id)),
      ['skills', 'about', 'experience', 'projects', 'contact']);
    await publicPage.getByRole('heading', { name: 'Skills for work with.' }).waitFor();
    assert.equal(await publicPage.locator('#top').evaluate(el => getComputedStyle(el).getPropertyValue('--accent').trim()), '#A64F27');
    assert.equal(await publicPage.locator('#contact .portfolio-rings').count(), 0);
    assert.equal(await publicPage.locator('.portfolio-hero .portfolio-rings video').count(), 0);
    assert.equal(await publicPage.locator('.portfolio-header .portfolio-nav .portfolio-brand img').getAttribute('src'), logoUrl);
    assert.equal(await publicPage.title(), 'Published portfolio metadata');
    assert.match(await (await fetch(origin)).text(), /<title>Published portfolio metadata<\/title>/);
    await publicPage.getByRole('button', { name: 'Send an inquiry' }).click();
    await publicPage.getByRole('option', { name: 'Automation consultation' }).waitFor({ state: 'attached' });
    await publicPage.reload();
    await publicPage.getByRole('button', { name: 'Explore my work' }).waitFor();
    await publicPage.close();

    await page.getByTitle('Sign Out').click();
    await page.getByLabel('Username', { exact: true }).waitFor();
    await page.getByLabel('Password', { exact: true }).waitFor();
    assert.deepEqual(browserErrors, []);
  } finally {
    await browser?.close();
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
    await rm(storage, { recursive: true, force: true });
  }
});

