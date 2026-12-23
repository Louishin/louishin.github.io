// Writes the plain pages from the same words the 3D site uses: resume.html, 404.html, robots.txt and sitemap.xml.
// Run it after editing js/content.js:  node tools/make-pages.mjs
import fs from 'node:fs';
import { ME, STONES, TOUR, LANTERNS, RESUME, byId } from '../js/content.js';

const SITE = 'https://manikatlantis.github.io/', out = new URL('../', import.meta.url);
const CSP = `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = ([t, u]) => `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>`, list = a => a.map(x => `<li>${x}</li>`).join('');
const icon = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M10 3h12l7 9-13 17L3 12z' fill='%23ff6f9c'/%3E%3Cpath d='M3 12h26L16 29z' fill='%23ffae4a'/%3E%3Cpath d='M10 3h12l-6 9z' fill='%23ffb3c9'/%3E%3C/svg%3E">`;
const head = (title, about, extra = '') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${about}">
${extra}${icon}
`;
const projects = TOUR.filter(i => i !== 'ruby').map(i => byId[i]);

fs.writeFileSync(new URL('resume.html', out), `${head('Manik Sharma, résumé', 'Résumé of Manik Sharma, computer science and physics graduate in Boston. Open to full-time new grad and entry-level software roles.', `<link rel="canonical" href="${SITE}resume.html">\n`)}<link rel="stylesheet" href="plain.css">
<script src="js/plain.js" defer></script>
</head>
<body>
<header>
  <h1>Manik Sharma</h1>
  <p>Computer science and physics graduate who builds AI products end to end, from vision and language pipelines to the web apps that ship them. Open to full-time new grad and entry-level roles.</p>
  <p class="ways"><span>Boston, MA</span> <span data-mail>maniksharma434343 at gmail.com</span> ${link(['LinkedIn', ME.linkedin])} ${link(['GitHub', ME.github])} <a href="./">See the 3D website</a></p>
</header>
<main>
<section>
<h2>Projects</h2>
${projects.map(s => `<article><h3>${esc(s.title)}</h3><p class="when">${esc(s.line)}</p><ul>${list(s.facts.filter(() => s.id !== 'coral').map(f => `<b>${esc(f[0])}</b> ${esc(f[1])}`))}<li>${esc(s.stack.join(', '))}</li></ul>${s.links.length ? `<p class="go">${s.links.map(link).join(' ')}</p>` : ''}</article>`).join('\n')}
<h2>More projects</h2>
<ul>${list(LANTERNS.map(l => `<b>${l.u ? link([l.t, l.u]) : esc(l.t)}</b> ${esc(l.d)}`))}</ul>
</section>
<section>
<h2>Experience</h2>
${RESUME.exp.map(e => `<article><h3>${esc(e[0])}</h3><p class="when">${esc(e[1])}<br>${esc(e[2])}</p><ul>${list(e[3].map(esc))}</ul></article>`).join('\n')}
<h2>Education</h2>
<h3>${esc(RESUME.edu[0])}</h3><p>${esc(RESUME.edu[1])}</p><p>${esc(RESUME.edu[2])}</p>
<h2>Awards</h2>
<ul>${list(RESUME.awards.map(esc))}</ul>
<h2>Skills</h2>
${RESUME.skills.map(k => `<h3>${esc(k[0])}</h3><p class="when">${esc(k[1])}</p>`).join('\n')}
</section>
</main>
</body>
</html>
`);

fs.writeFileSync(new URL('404.html', out), `${head('Page not found, Manik Sharma', 'This page does not exist.', '<meta name="robots" content="noindex">\n')}<link rel="stylesheet" href="/plain.css">
</head>
<body class="lost">
<main><h1>Nothing here</h1><p>This page does not exist, or it has moved.</p><p class="go"><a href="/">Go to my website</a> <a href="/resume.html">Read my résumé</a></p></main>
</body>
</html>
`);
fs.writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
fs.writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}</loc></url>\n  <url><loc>${SITE}resume.html</loc></url>\n</urlset>\n`);
console.log('resume.html, 404.html, robots.txt and sitemap.xml written for', STONES.length, 'projects');
