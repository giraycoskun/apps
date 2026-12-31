import fs from 'node:fs'
import {apps} from './validate.mjs'
const targets=apps.filter(a=>a.sync.enabled)
const branch='workspace/notify'
const file='.github/workflows/app-repo-notify.yml'
const content=fs.readFileSync('templates/app-repo-notify.yml','base64')
if(!targets.length) console.log('Empty allowlist. No changes.')
if(!process.argv.includes('--apply')){
  console.log('Preview',targets.map(a=>a.repo),file)
  if(process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT,
    'targets='+targets.map(a=>a.repo.split('/')[1]).join(',')+'\n')
  process.exit()
}
for(const {repo,defaultBranch:base} of targets){
  async function api(path,method='GET',body,optional=false){
    const res=await fetch('https://api.github.com/repos/'+repo+path,{
      method,body:JSON.stringify(body),redirect:'error',
      headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'}
    })
    if([401,403].includes(res.status)){console.warn(repo,'Authorization unavailable. Stopping.');process.exit()}
    if(optional && res.status===404) return null
    if(!res.ok) throw Error(repo+' '+path+' '+res.status)
    return res.json()
  }
  const info=await api('', 'GET',undefined,true)
  if(!info || info.visibility!=='public' || info.fork || info.archived ||
     info.default_branch!==base || branch===base){console.log('Skipping',repo);continue}
  const read=ref=>api('/contents/'+file+'?ref='+ref,'GET',undefined,true)
  const same=f=>f?.content?.replace(/\s/g,'')===content
  if(same(await read(base))) continue
  const head=await api('/git/ref/heads/'+branch,'GET',undefined,true)
  const [pr]=await api('/pulls?state=open&head=giraycoskun:'+branch+'&base='+base)
  if(head){
    const diff=await api('/compare/'+base+'...'+branch)
    if(diff.files.some(f=>f.filename!==file || f.previous_filename) ||
       (!pr && diff.ahead_by && !same(await read(branch)))) {
      console.warn('Reserved branch has unrelated changes',repo)
      continue
    }
    if(!pr && !diff.ahead_by && diff.behind_by)
      await api('/git/refs/heads/'+branch,'PATCH',{sha:info.default_branch===base?(await api('/git/ref/heads/'+base)).object.sha:null,force:false})
  } else {
    const {object}=await api('/git/ref/heads/'+base)
    await api('/git/refs','POST',{ref:'refs/heads/'+branch,sha:object.sha})
  }
  const current=await read(branch)
  if(!same(current)) await api('/contents/'+file,'PUT',{
    message:'Notify workspace of app updates',branch,content,sha:current?.sha
  })
  console.log((pr || await api('/pulls','POST',{head:branch,base,title:'Notify apps workspace',
    body:'Updates only '+file+'. Configure WORKSPACE_DISPATCH_TOKEN before use.'})).html_url)
}
