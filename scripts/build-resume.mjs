import { chromium } from 'playwright';
import seed from '../data/portfolio.json' with { type: 'json' };

const escape = value => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const profile = seed.personalInfo;
const display = value => value.toLowerCase().replace(/\b\w/g, character => character.toUpperCase())
  .replace(/\bSoc\b/g, 'SOC').replace(/\bAi\b/g, 'AI');
const entry = ({ heading, detail, body }) => '<article><h3>' + escape(heading) + '</h3><p class="detail">'
  + escape(detail) + '</p>' + (body ? '<p>' + escape(body) + '</p>' : '') + '</article>';
const experience = seed.experienceData.map(item => entry({ heading: display(item.role) + ' · ' + display(item.company),
  detail: item.period, body: item.summary })).join('');
const projects = seed.projectsData.map(item => entry({ heading: item.title, detail: item.tags.join(' · '),
  body: item.contribution || item.description })).join('');
const education = seed.educationData.map(item => entry({ heading: display(item.degree),
  detail: display(item.institution) + ' · ' + item.duration })).join('');
const skills = [...new Set(seed.skillsCategories.flatMap(category => category.skills.map(skill => skill.name)))].slice(0, 18).join(' · ');

const css = [
  '@page { size: A4; margin: 16mm 17mm; } * { box-sizing: border-box; }',
  'body { font: 10pt/1.39 Arial, sans-serif; color: #17283e; }',
  'header { border-bottom: 2px solid #176872; padding-bottom: 8pt; margin-bottom: 10pt; }',
  'h1 { font-size: 30pt; letter-spacing: -1pt; margin: 0; }',
  '.title { font-size: 13pt; font-weight: bold; color: #176872; }',
  'h2 { font-size: 12pt; margin: 10pt 0 4pt; padding-bottom: 2pt; border-bottom: 1px solid #becbd4; }',
  'h3 { font-size: 10pt; margin: 0; } p { margin: 2pt 0; }',
  '.detail { font-size: 8.5pt; color: #445b71; } article { margin: 0 0 5pt; break-inside: avoid; }',
  'a { color: #176872; }',
].join('\n');
const site = process.env.PUBLIC_SITE_URL;
const url = site ? new URL('/', site).href : '';
const link = /^https?:\/\//.test(url) ? '<p><a href="' + escape(url) + '">Portfolio</a></p>' : '';
const html = '<!doctype html><html lang="en"><meta charset="UTF-8"><title>' + escape(profile.name)
  + ' — Résumé</title><style>' + css + '</style><body><header><h1>' + escape(profile.name)
  + '</h1><p class="title">' + escape(profile.title) + '</p><p>' + escape(profile.shortBio) + '</p>' + link
  + '</header><main><section><h2>Experience</h2>' + experience + '</section><section><h2>Selected projects</h2>'
  + projects + '</section><section><h2>Education</h2>' + education + '</section><section><h2>Technical skills</h2><p>'
  + escape(skills) + '</p></section></main></body></html>';

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(html);
  await page.pdf({ path: process.argv[2] || 'public/jagath-r-resume.pdf', preferCSSPageSize: true, printBackground: true, tagged: true });
} finally {
  await browser.close();
}

