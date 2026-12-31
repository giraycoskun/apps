import {renderFeed} from './altstore.mjs'
import fs from 'node:fs'
import {apps,needs_review} from './validate.mjs'
const resources=JSON.parse(fs.readFileSync('data/resources.json'))
const rows=apps.map(a=>{
  const snapshot=resources[a.slug]
  if(snapshot.visibility!=='public' || snapshot.default_branch!==a.defaultBranch) throw Error(a.slug)
  for(const image of snapshot.assets){
    if(!a.assets.includes(image.source) || !fs.existsSync('site/'+image.file)) throw Error(image.file)
  }
  return {...a,snapshot}
})
renderFeed(rows)
const write=fs.writeFileSync
write('data/apps.json',JSON.stringify({schemaVersion:1,apps:rows,needs_review},null,2)+'\n')
const ci=a=>a.snapshot.workflows.filter(w=>a.checks.includes(w.path.split('/').pop()))
const github=a=>'https://github.com/'+a.repo
const table=rows.map(a=>{
  const r=a.snapshot.release
  const checks=ci(a).map(w=>'['+w.status+']('+(w.run||w.url)+')').join(', ')
  return `| [${a.name}](${github(a)}) | ${a.platforms.join(', ')} | ${r?'['+r.tag+']('+r.url+')':'—'} | ${checks||'—'} | [Docs](${a.docsUrl}) |`
})
const review=needs_review.map(x=>x.name+' — '+x.reason).join('\n')
const block=['<!-- status -->','| App | Platforms | Release | CI | Documentation |','| --- | --- | --- | --- | --- |',...table,'',review?'**needs_review** · '+review:'','<!-- end -->'].join('\n')
write('README.md',fs.readFileSync('README.md','utf8').replace(/<!-- status -->[^]*?<!-- end -->/,()=>block))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,label)=>`<a href="${esc(url)}">${esc(label)}</a>`
const cards=rows.map(a=>{
  const {assets,release}=a.snapshot
  const shots=assets.filter(i=>i.source.includes('/altstore/screenshots/') || i.source.includes('/screenshots/ios/')).slice(0,3)
  const icon=assets.find(i=>i.source.endsWith('/altstore/icon-512.png'))||assets[0]
  return `<article><header>${icon?'<img width="66" height="66" alt="" src="'+esc(icon.file)+'">':''}
  <div><small>${esc(a.platforms.join(' · '))}</small><h2>${esc(a.name)}</h2></div></header>
  <p>${esc(a.description)}</p><nav>${link(github(a),'Source')} ${link(a.docsUrl,'Docs')}
  ${a.liveUrls.map(u=>link(u,'Live')).join(' ')}
  ${release?link(release.url,release.tag):''}
  ${ci(a).map(w=>link(w.run||w.url,'CI · '+w.status)).join(' ')}</nav>
  <section>${shots.map(i=>`<a href="${esc(i.file)}"><img alt="${esc(a.name+' '+i.file.split('-').pop().split('.')[0])}" src="${esc(i.file)}"></a>`).join('')}</section></article>`
})
write('site/index.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Apps · Giray Coşkun</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:5vw;max-width:1320px;background:#f4f4ef;color:#152924;font:16px/1.5 system-ui}
small,footer{font:600 13px monospace;color:#40615b}h1{font-size:clamp(48px,7vw,88px);letter-spacing:-.06em;margin:0 0 24px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:22px}
article{background:white;border-radius:26px;padding:clamp(16px,2.4vw,36px);border:1px solid #dee5df}
header,nav,section{display:flex;align-items:center;gap:12px}header img{border-radius:16px}h2{font-size:30px;margin:0;letter-spacing:-.04em}
nav{flex-wrap:wrap;gap:6px}a{color:#145c50}nav a{font-size:14px;background:#e6f4ee;padding:6px 10px;border-radius:12px;text-decoration:none}
a:hover{text-decoration:underline}section{margin-top:28px;align-items:start;gap:3%}section a{width:31%}section img{width:100%;border-radius:12px;box-shadow:0 4px 14px #10242122}footer{margin:28px 0}
</style>
<body><small>GIRAY COŞKUN / SOFTWARE</small><h1>Apps</h1><main>${cards.join('\n')}</main>
<footer><a href="altstore.json">AltStore source</a> · ${link('https://github.com/giraycoskun/apps','Workspace on GitHub')}</footer></body></html>\n`)
