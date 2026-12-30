#!/usr/bin/env node
// Creates a publication (English and Spanish) from a text file and a PDF.
// Usage: node tools/publish.mjs tools/ac-003.txt
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.coronelangel.com';
const fail = message => { console.error('ERROR: ' + message); process.exit(1); };
const read = p => readFileSync(resolve(root, p), 'utf8');
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.web3forms.com https://cloudflareinsights.com; form-action 'self' https://api.web3forms.com; base-uri 'self'; object-src 'none'">`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- 1. Read and validate everything before writing anything ----
const input = process.argv[2] ?? fail('indicá el archivo de datos, por ejemplo: node tools/publish.mjs tools/ac-003.txt');
const data = {common: {}, en: {}, es: {}};
let section = 'common';
for (const line of readFileSync(input, 'utf8').split(/\r?\n/)) {
  const text = line.trim();
  if (!text || text.startsWith('#')) continue;
  const header = text.match(/^\[(en|es)\]$/i);
  if (header) { section = header[1].toLowerCase(); continue; }
  const pair = text.match(/^([^:]+):(.*)$/) ?? fail('línea sin "Campo: valor": ' + text);
  const key = pair[1].trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  data[section][key] = pair[2].trim();
}
const id = (data.common.id ?? '').toUpperCase();
if (!/^AC-\d{3}$/.test(id)) fail('"ID" debe tener la forma AC-003');
for (const lang of ['en', 'es'])
  for (const field of ['titulo', 'descripcion', 'boton'])
    if (!data[lang][field]) fail(`falta "${field}" en la sección [${lang}]`);
const rawPdf = data.common.pdf ?? '';
// Accepts a path dragged into an editor or terminal: quotes, "\ " and "~".
const pdf = resolve(rawPdf.replace(/^['"]|['"]$/g, '').replace(/\\(.)/g, '$1').replace(/^~(?=\/)/, homedir()));
if (!rawPdf || !existsSync(pdf)) fail('no encuentro el PDF: ' + (rawPdf || '(completá la línea "PDF:")'));
if (readFileSync(pdf).subarray(0, 5).toString() !== '%PDF-') fail('el archivo no es un PDF: ' + pdf);

const slug = id.toLowerCase();
const dir = `publications/${slug}`;
if (existsSync(resolve(root, dir)) || existsSync(resolve(root, 'es', dir))) fail(id + ' ya existe');
const cssVersion = read('index.html').match(/styles\.css\?v=([a-f0-9]{12})/)?.[1] ?? fail('no encuentro la versión de la hoja de estilos');
const analytics = read('index.html').match(/<!-- Cloudflare Web Analytics -->.*<!-- End Cloudflare Web Analytics -->/)?.[0] ?? '';
const MARK = '<article class="feature"';
for (const home of ['index.html', 'es/index.html']) if (!read(home).includes(MARK)) fail('no encuentro dónde agregar la tarjeta en ' + home);

// ---- 2. PDF and cover ----
mkdirSync(resolve(root, dir), {recursive: true});
mkdirSync(resolve(root, 'es', dir), {recursive: true});
const pdfName = `${id}.pdf`;
copyFileSync(pdf, resolve(root, dir, pdfName));
const size = (readFileSync(pdf).length / 1e6).toFixed(1);
// The cover is the first PDF page, rendered with macOS "sips". Optional.
let cover = null;
try {
  execFileSync('sips', ['-s', 'format', 'png', '-Z', '1305', pdf, '--out', resolve(root, dir, 'cover.png')], {stdio: 'ignore'});
  if (existsSync(resolve(root, dir, 'cover.png'))) cover = 'cover.png';
} catch { rmSync(resolve(root, dir, 'cover.png'), {force: true}); }
if (!cover) console.warn('AVISO: no pude generar la portada; la publicación queda sin imagen.');

// ---- 3. Pages ----
const copy = {
  en: {prefix: '', up: '../../', other: 'es', otherLabel: 'ES', otherAria: 'Ver en español', skip: 'Skip to content', home: 'Angel Coronel, home', nav: 'Main navigation',
    links: ['Publications', 'Advisory', 'Expertise', 'About', 'Contact ↗'], back: '← Back to publications', eyebrow: 'Publication', locale: 'en_US',
    more: 'Read more', coverAlt: 'Cover of', footer: 'Architecture portfolio', months: 'en-US'},
  es: {prefix: 'es/', up: '../../', other: 'en', otherLabel: 'EN', otherAria: 'View in English', skip: 'Saltar al contenido', home: 'Angel Coronel, inicio', nav: 'Navegación principal',
    links: ['Publicaciones', 'Asesoría', 'Especialidades', 'Perfil', 'Contacto ↗'], back: '← Volver a publicaciones', eyebrow: 'Publicación', locale: 'es_AR',
    more: 'Ver publicación', coverAlt: 'Portada de', footer: 'Portfolio de arquitectura', months: 'es-AR'}
};
const urls = {en: `${SITE}/${dir}/`, es: `${SITE}/es/${dir}/`};
for (const lang of ['en', 'es']) {
  const c = copy[lang], t = data[lang];
  const assets = lang === 'en' ? '../../assets/' : '../../../assets/';
  // Both languages share the same files, kept under the English folder.
  const files = lang === 'en' ? '' : `../../../${dir}/`;
  const switcher = lang === 'en' ? `../../es/${dir}/` : `../../../${dir}/`;
  const title = esc(`${id} — ${t.titulo} | Angel Coronel`), description = esc(t.descripcion);
  const label = esc(t.etiqueta || t.label || c.eyebrow);
  const date = new Intl.DateTimeFormat(c.months, {month: 'long', year: 'numeric'}).format(new Date());
  const image = cover ? `<div class="cover"><img src="${files}${cover}" alt="${c.coverAlt} ${esc(t.titulo)}"></div>` : '';
  writeFileSync(resolve(root, c.prefix + dir, 'index.html'), `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">${CSP}<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#faf7f3"><link rel="stylesheet" href="${assets}styles.css?v=${cssVersion}">
<link rel="canonical" href="${urls[lang]}">
<link rel="alternate" hreflang="en" href="${urls.en}">
<link rel="alternate" hreflang="es" href="${urls.es}">
<link rel="alternate" hreflang="x-default" href="${urls.en}">
<link rel="icon" href="${assets}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${assets}favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${assets}apple-touch-icon.png">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:url" content="${urls[lang]}">
<meta property="og:site_name" content="Angel Coronel">
<meta property="og:locale" content="${c.locale}">
<meta property="og:image" content="${SITE}/assets/og-${lang}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><a class="skip" href="#main">${c.skip}</a><header class="header"><div class="wrap header-inner"><a class="brand" href="${c.up}" aria-label="${c.home}"><span class="mark" aria-hidden="true">AC</span>Angel Coronel</a><nav class="nav" aria-label="${c.nav}"><a href="${c.up}#publications">${c.links[0]}</a><a href="${c.up}advisory/">${c.links[1]}</a><a href="${c.up}#expertise">${c.links[2]}</a><a href="${c.up}#about">${c.links[3]}</a><a href="${c.up}contact/" class="nav-contact">${c.links[4]}</a><a class="lang" href="${switcher}" hreflang="${c.other}" lang="${c.other}" aria-label="${c.otherAria}">${c.otherLabel}</a></nav></div></header>
<main id="main" class="wrap detail"><a class="back" href="${c.up}#publications">${c.back}</a>
<article><div class="detail-head"><div><p class="eyebrow">${id} / ${label}</p><h1>${esc(t.titulo)}</h1><p class="lede">${description}</p><div class="meta"><span>Angel Coronel</span><span>${date}</span><span>PDF · ${size} MB</span></div><div class="actions"><a class="btn primary" href="${files}${pdfName}" download>${esc(t.boton)} <span aria-hidden="true">↓</span></a></div></div>${image}</div></article></main>
<footer class="wrap footer"><span>© ${new Date().getFullYear()} Angel Coronel</span><a href="${c.up}">${c.footer}</a><a href="/${c.prefix}privacy/">${lang === 'es' ? 'Privacidad' : 'Privacy'}</a></footer>
${analytics}
</body></html>
`);

  // Home card, newest first.
  const homePath = c.prefix + 'index.html';
  const fromHome = lang === 'en' ? '' : '../';
  const art = cover ? `<img src="${fromHome}${dir}/${cover}" alt="${c.coverAlt} ${esc(t.titulo)}" loading="lazy">` : `<span class="eyebrow">${id}</span>`;
  const card = `<article class="feature" style="margin-bottom:24px"><div class="feature-art"><a href="${dir}/" aria-label="${c.more}: ${id}">${art}</a></div>\n<div class="feature-copy"><p class="eyebrow">${id} / ${label}</p><h3>${esc(t.titulo)}</h3><p>${description}</p><a class="txtlink" href="${dir}/">${c.more} <span aria-hidden="true">→</span></a></div></article>\n`;
  const home = read(homePath), at = home.indexOf(MARK);
  writeFileSync(resolve(root, homePath), home.slice(0, at) + card + home.slice(at));
}

// ---- 4. Sitemap ----
const alternates = `<xhtml:link rel="alternate" hreflang="en" href="${urls.en}"/><xhtml:link rel="alternate" hreflang="es" href="${urls.es}"/>`;
const entries = ['en', 'es'].map(l => `  <url><loc>${urls[l]}</loc>${alternates}</url>\n`).join('');
writeFileSync(resolve(root, 'sitemap.xml'), read('sitemap.xml').replace('</urlset>', entries + '</urlset>'));

console.log(`\nListo: ${id} creada.
  Ver antes de publicar:  python3 -m http.server 8000   →  http://localhost:8000/es/${dir}/
  Publicar:
    git switch -c pub/${slug}
    git add -A
    git commit -m "content: add ${id} publication"
    git push -u origin pub/${slug}
    gh pr create --fill
`);
