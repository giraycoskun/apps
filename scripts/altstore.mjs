import assert from 'node:assert/strict'
import fs from 'node:fs'

export async function fetchListing(app) {
  const url=app.altstore
  const website='https://spotmark.vps.giraycoskun.dev/'
  const hosted=app.repo==='giraycoskun/Spotmark' && url===website+'altstore.json'
  assert(hosted || url==='https://raw.githubusercontent.com/'+app.repo+'/'+app.defaultBranch+'/ios/altstore.json')
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)})
  assert(response.ok,'Unavailable AltStore feed for '+app.name)
  const listing=(await response.json()).apps.find(entry=>entry.name===app.name)
  assert(listing?.bundleIdentifier && listing.versions.length)
  for(const v of listing.versions){
    assert(v.version && v.size>0 && Number.isFinite(Date.parse(v.date)))
    const download=new URL(v.downloadURL)
    assert(download.href.startsWith(hosted?website+'altstore/':'https://github.com/'+app.repo+'/releases/download/'))
    assert(download.pathname.endsWith('.ipa') && !download.search && !download.hash)
  }
  return listing
}

export function renderFeed(rows) {
  const apps=rows.map(a=>a.snapshot.listing)
  assert.equal(new Set(apps.map(a=>a.bundleIdentifier)).size,apps.length)
  assert(fs.existsSync('site/assets/source-icon.png'))
  const source={name:'Giray Coşkun’s Apps',identifier:'dev.giraycoskun.apps.source',
    iconURL:'https://raw.githubusercontent.com/giraycoskun/apps/main/site/assets/source-icon.png',
    website:'https://giraycoskun.github.io/apps/',apps,news:[]}
  fs.writeFileSync('site/altstore.json',JSON.stringify(source,null,2)+'\n')
}
