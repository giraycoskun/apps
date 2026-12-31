import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = file=>JSON.parse(fs.readFileSync(file,'utf8'))
const manifest=read('apps.yaml')
export const {apps,needs_review}=manifest

// Interpret the subset of JSON Schema used in this repository.
function validate(value,s,path){
  if('const' in s) return assert.equal(value,s.const,path)
  const type=value===null?'null':Array.isArray(value)?'array':typeof value
  assert([s.type].flat().includes(type),path)
  if(type==='object'){
    for(const key of s.required) assert(Object.hasOwn(value,key),path+'.'+key)
    for(const [key,v] of Object.entries(value)){
      assert(Object.hasOwn(s.properties,key),path+'.'+key)
      validate(v,s.properties[key],path+'.'+key)
    }
  }
  if(type==='array'){
    assert(value.length>=(s.minItems||0),path)
    if(s.uniqueItems) assert.equal(new Set(value.map(v=>JSON.stringify(v))).size,value.length,path)
    value.forEach((v,i)=>validate(v,s.items,path+'['+i+']'))
  }
  if(type==='string'){
    assert(value.trim().length>=s.minLength,path)
    if(s.pattern) assert(new RegExp(s.pattern).test(value),path)
    if(s.format==='uri'){
      const url=new URL(value)
      assert(url.hostname && !url.username && !url.password && !/\s/.test(value),path)
    }
  }
}
validate(manifest,read('schema/apps.schema.json'),'manifest')
for(const k of ['slug','repo']) assert.equal(new Set(apps.map(a=>a[k].toLowerCase())).size,apps.length,'duplicate '+k)
for(const a of apps){
  assert(a.repo.toLowerCase()!=='giraycoskun/apps')
  assert(a.checks.every(c=>a.workflows.includes(c)))
  for(const src of a.assets){
    assert(src.startsWith('https://raw.githubusercontent.com/'+a.repo+'/'+a.defaultBranch+'/') ||
      (a.slug==='tally' && src.startsWith('https://images.giraycoskun.dev/')))
    assert(/^https:\/\/[\w./-]+\.(png|jpe?g|svg|ico|webp)$/i.test(src) && !src.includes('..'))
  }
}
console.log('Validated',apps.length,'apps')
