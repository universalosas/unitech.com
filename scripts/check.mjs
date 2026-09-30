import { readFile, access, readdir } from 'node:fs/promises';
import path from 'node:path';
const root = process.env.CHECK_DIST ? path.resolve('dist') : process.cwd();
const errors = [];
const files = (await readdir(root)).filter(f=>f.endsWith('.html'));
let links = 0;
for (const file of files) {
  const html = await readFile(path.join(root,file),'utf8');
  const redirect = html.includes('http-equiv="refresh"');
  if(!html.startsWith('<!doctype html>')) errors.push(`${file}: missing doctype`);
  if(!redirect) {
    if((html.match(/<h1(?:\s|>)/g)||[]).length!==1) errors.push(`${file}: expected one h1`);
    if(!html.includes('name="description"')) errors.push(`${file}: missing description`);
    if(!html.includes('id="main"')) errors.push(`${file}: missing main landmark target`);
    if(/video editing|image editing|cloud computing|cloud storage/i.test(html)) errors.push(`${file}: removed service still appears`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    if(new Set(ids).size!==ids.length) errors.push(`${file}: duplicate IDs`);
    for(const tag of html.matchAll(/<img\b[^>]+>/g)) if(!/\balt="[^"]*"/.test(tag[0])) errors.push(`${file}: image missing alternative text`);
    for(const script of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try{JSON.parse(script[1]);}catch{errors.push(`${file}: invalid structured data`)}
    }
  }
  for(const [,raw] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if(/^(https?:|mailto:|tel:|data:)/.test(raw))continue;
    const [pathname,hash] = raw.split('#');
    const name = decodeURIComponent(pathname.split('?')[0] || file);
    links++;
    try {
      await access(path.join(root,name));
      if(hash) {
        const target = await readFile(path.join(root,name),'utf8');
        if(!target.includes(`id="${hash}"`))errors.push(`${file}: missing anchor ${raw}`);
      }
    } catch {errors.push(`${file}: missing asset or page ${raw}`);}
  }
}
const css = await readFile(path.join(root,'assets/site.css'),'utf8');
for(const [,url] of css.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) {
  try{await access(path.join(root,'assets',url));}catch{errors.push(`CSS missing asset: ${url}`)}
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`PASS: ${files.length} pages; ${links} local links/assets; unique landmarks; metadata; JSON-LD; removed services.`);
