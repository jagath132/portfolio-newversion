import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import 'dotenv/config';
import seed from '../data/portfolio.json' with { type: 'json' };

const output = process.argv[2];
const entry = join(output, 'index.html');
const html = await readFile(entry, 'utf8');
const siteUrl = process.env.PUBLIC_SITE_URL ? new URL(process.env.PUBLIC_SITE_URL) : null;
if (siteUrl && !['http:', 'https:'].includes(siteUrl.protocol)) throw new Error('PUBLIC_SITE_URL must be an HTTP URL.');
const escape = value => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const seo = seed.site?.seo;
const homeImage = seo?.image || '/media/metal-rings.jpg';
function page(title, description, path, image, type) {
  const canonical = siteUrl ? new URL(path, siteUrl).href : '';
  const shareImage = siteUrl ? new URL(image, siteUrl).href : image;
  const tags = [
    '<title>' + escape(title) + '</title>',
    '<meta name="description" content="' + escape(description) + '" />',
    '<meta name="theme-color" content="' + escape(seed.site?.theme.background || '#08111F') + '" />',
    '<link rel="icon" href="' + escape(seo?.favicon || '/favicon.png') + '" />',
    '<meta property="og:type" content="' + type + '" />',
    '<meta property="og:title" content="' + escape(title) + '" />',
    '<meta property="og:description" content="' + escape(description) + '" />',
    '<meta property="og:image" content="' + escape(shareImage) + '" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ];
  if (canonical) tags.push('<link rel="canonical" href="' + escape(canonical) + '" />',
    '<meta property="og:url" content="' + escape(canonical) + '" />');
  return html.replace(/<!-- page-metadata -->[\s\S]*?<!-- \/page-metadata -->/, () =>
    '<!-- page-metadata -->\n    ' + tags.join('\n    ') + '\n    <!-- /page-metadata -->');
}

await writeFile(entry, page(seo?.title || seed.personalInfo.name + ' | ' + seed.personalInfo.title,
  seo?.description || seed.personalInfo.shortBio, '/', homeImage, 'website'));
const paths = ['/'];
for (const project of seed.projectsData) {
  const path = '/projects/' + project.id;
  const directory = join(output, 'projects', project.id);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), page(project.title + ' | ' + seed.personalInfo.name,
    project.description, path, project.image || homeImage, 'article'));
  paths.push(path);
}
if (siteUrl) {
  await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9/sitemap">'
    + paths.map(path => '<url><loc>' + escape(new URL(path, siteUrl).href) + '</loc></url>').join('')
    + '</urlset>\n');
}
await writeFile(join(output, 'robots.txt'), 'User-agent: *\nDisallow: /admin\nDisallow: /api/\n'
  + (siteUrl ? 'Sitemap: ' + new URL('/sitemap.xml', siteUrl).href + '\n' : ''));

