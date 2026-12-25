"use strict";
const publishedCatalog=(()=>{
 const visible=r=>r&&!r.archived&&!r.locked&&!r.hidden&&!r.disabled&&r.enabled!==false&&r.available!==false&&
   typeof r.id==='string'&&r.id&&!r.id.endsWith('-skin-archive')&&typeof r.name==='string'&&!!r.version&&
   /^[a-f0-9]{64}$/.test(r.sha256)&&r.width>0&&r.height>0
 function index(data,stage){
   if(data.stage!==stage||!Array.isArray(data.artwork)||data.artworkCount!==data.artwork.length)throw Error('catalog')
   const seen=new Set(),out=new Map()
   for(const r of data.artwork){
     if(seen.has(r.id))throw Error('duplicate')
     seen.add(r.id)
     if(!visible(r)||r[stage]===false)continue
     const {paths,...row}=r
     out.set(r.id,row)
   }
   return out
 }
 function common(a,b){
   return [...a.values()].filter(r=>{
     const t=b.get(r.id)
     return t&&t.version===r.version&&t.sha256===r.sha256&&t.width===r.width&&t.height===r.height
   })
 }
 async function get(url,cache){
   const response=await fetch(url,{cache,redirect:'error',credentials:'omit',signal:AbortSignal.timeout(30000)})
   if(!response.ok)throw Error('download')
   return response
 }
 async function current(stage){
   const root=stage==='main'?'/panacek-editor/':'/panacek-testeditor/'
   // Read only the published catalog pointer. Never execute fetched source.
   const source=await (await get(root+'level-editor.js','no-cache')).text()
   const refs=[...source.matchAll(/fetch\("(\/panacek-(?:test)?editor\/catalog-([0-9a-f]{16})\.json)"/g)]
   if(refs.length!==1||!refs[0][1].startsWith(root))throw Error('pointer')
   const bytes=await (await get(refs[0][1],'force-cache')).arrayBuffer()
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')
   if(hash!==refs[0][2])throw Error('checksum')
   return index(JSON.parse(new TextDecoder().decode(bytes)),stage)
 }
 return {load:async()=>common(...await Promise.all(['main','test'].map(current))),index,common}
})()
