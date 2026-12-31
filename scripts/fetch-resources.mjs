import {fetchListing} from './altstore.mjs'
import fs from 'node:fs'
import {apps} from './validate.mjs'
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
if (!token) throw Error('Set GITHUB_TOKEN or GH_TOKEN')
const records = {}
for (const app of apps) {
  async function api(path='', optional=false) {
    const res = await fetch('https://api.github.com/repos/'+app.repo+path,{
      headers:{Authorization:'Bearer '+token}, redirect:'error',signal:AbortSignal.timeout(30000)
    })
    if(optional && res.status===404) return null
    if(!res.ok) throw Error(app.repo+path+' '+res.status+' '+await res.text())
    return res.json()
  }
  const {full_name,description,homepage,topics,default_branch,language,visibility,fork,archived} = await api()
  if(full_name!==app.repo || visibility!=='public' || fork || default_branch!==app.defaultBranch) throw Error(app.repo)
  const release = await api('/releases/latest',true)
  const tags=[]
  for(let page=1;;page++){
    const batch=await api('/tags?per_page=100&page='+page)
    tags.push(...batch.map(t=>t.name))
    if(batch.length<100) break
  }
  const workflows=[]
  for(const w of (await api('/actions/workflows?per_page=100')).workflows){
    const [run]=(await api('/actions/workflows/'+w.id+'/runs?per_page=1&branch='+encodeURIComponent(default_branch))).workflow_runs
    workflows.push({name:w.name,path:w.path,url:w.html_url,status:run?.conclusion||run?.status||'No runs',run:run?.html_url})
  }
  const assets=[], skipped=[]
  for (const source of app.assets){
    try {
      const res=await fetch(source.replace('https://images.giraycoskun.dev/', 'https://images.vps.giraycoskun.dev/'),{redirect:'error',signal:AbortSignal.timeout(20000)})
      if(!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw Error('HTTP '+res.status)
      const chunks=[]
      let size=0
      for await(const chunk of res.body){
        if((size+=chunk.length)>2097152) throw Error('over 2 MiB')
        chunks.push(chunk)
      }
      const bytes=Buffer.concat(chunks)
      if(/\.svg$/i.test(source) && /<script|on\w+\s*=|javascript:|foreignObject|<!ENTITY/i.test(bytes.toString())) throw Error('active SVG')
      const file='assets/'+app.slug+'-'+(source.split('/').slice(6).join('-') || source.split('/').pop())
      fs.mkdirSync('site/assets',{recursive:true})
      fs.writeFileSync('site/'+file,bytes)
      assets.push({source,file,size})
    } catch(e){ skipped.push({source,reason:e.message});console.warn(source,e.message) }
  }
  records[app.slug]={listing:await fetchListing(app),description,homepage,topics,default_branch,language,visibility,archived,
    release:release && {tag:release.tag_name,url:release.html_url,notes:release.body,published:release.published_at},
    tags,workflows,assets,skipped}
  console.log(app.name,assets.length)
}
fs.writeFileSync('data/resources.json',JSON.stringify(records,null,2)+'\n')
