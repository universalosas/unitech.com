import { mkdir, cp, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pageNames } from './generate.mjs';
import { redirectMap } from './redirects.mjs';

const out = path.resolve('dist');
await mkdir(out, {recursive:true});
// Only current public pages and assets belong in the deployment output.
for (const name of [...pageNames.map(p=>`${p}.html`), 'robots.txt']) {
  await cp(name, path.join(out,name));
}
await cp('assets', path.join(out,'assets'), {recursive:true});
let site = process.env.SITE_URL;
if (site) {
  const url = new URL(site);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('SITE_URL must be a public HTTP(S) origin or base path.');
  site = url.href.replace(/\/$/,'');
  const escapeXml = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const canonicalPages = pageNames.filter(p=>p!=='404');
  for(const page of canonicalPages) {
    const canonical = `${site}/${page==='index'?'':`${page}.html`}`;
    const file = path.join(out,`${page}.html`);
    const html = await readFile(file,'utf8');
    await writeFile(file,html.replace('</head>',`<link rel="canonical" href="${escapeXml(canonical)}"><meta property="og:url" content="${escapeXml(canonical)}"></head>`));
  }
  await writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${canonicalPages.map(p=>`<url><loc>${escapeXml(`${site}/${p==='index'?'':`${p}.html`}`)}</loc></url>`).join('')}</urlset>\n`);
  await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
} else {
  // An earlier build's domain must not leak into a domainless preview build.
  const { unlink } = await import('node:fs/promises');
  await unlink(path.join(out,'sitemap.xml')).catch(e=>{if(e.code!=='ENOENT')throw e});
  console.log('Preview build: set SITE_URL to your real public domain to emit canonicals and sitemap.xml.');
}
await writeFile(path.join(out,'_redirects'),Object.entries(redirectMap).map(([old,target])=>`/${old} /${target} 301`).join('\n')+'\n');
await writeFile(path.join(out,'_headers'),`/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/assets/*\n  Cache-Control: public, max-age=3600\n`);
console.log(`Built ${pageNames.length} static pages in dist. No runtime dependencies.`);
