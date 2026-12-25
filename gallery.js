"use strict";
(async()=>{
 const $=id=>document.getElementById(id),keys=['theme','category','group','role'],labels=['Všechny sady','Kategorie','Podskupiny','Všechny funkce']
 $('reload').onclick=()=>location.reload()
 const data=await publishedCatalog.load()
 const rows=data.filter(r=>!r.archived&&!r.locked&&!r.id.endsWith('-skin-archive')).map(r=>({r,theme:r.theme,category:discovery.category(r),group:discovery.group(r),role:r.functionalType||'Bez funkce'}))
 const size=24
 let page=0
 function detail(v){
  const r=v.r
  $('title').textContent=r.name
  $('art').src=r.sha256+'.png'
  $('file').href=r.sha256+'.png'
  $('file').download=r.id+'.png'
  $('tags').textContent=[...new Set([v.theme,v.category,v.group,v.role,...discovery.tags(r)].filter(Boolean))].join(' · ')
  $('info').textContent=r.width+' × '+r.height+' px · '+r.id+' · '+r.version+' · Oba editory'
  $('detail').showModal()
 }
 function paint(){
  const q=$('q').value.trim()
  let found=rows.filter(v=>!q||discovery.matches(v.r,q))
  keys.forEach((key,i)=>{
   const sel=$(key),value=sel.value,opts=[...new Set(found.map(v=>v[key]))].sort((a,b)=>a.localeCompare(b,'cs'))
   if(value&&!opts.includes(value))opts.push(value)
   sel.replaceChildren(new Option(labels[i],''),...opts.map(s=>new Option(s,s)))
   sel.value=value
   if(value)found=found.filter(v=>v[key]===value)
  })
  if(q)found.sort((a,b)=>discovery.score(b.r,q)-discovery.score(a.r,q))
  const pages=Math.max(1,Math.ceil(found.length/size))
  $('count').textContent=!rows.length?'Žádné společné vydané prvky.':found.length?'Nalezeno '+found.length+' z '+rows.length+' · Dostupné v obou editorech':'Žádná shoda. Zkus změnit filtry.'
  $('grid').replaceChildren(...found.slice(page*size,(page+1)*size).map(v=>{
    const b=document.createElement('button'),img=new Image()
    img.loading='lazy';img.alt='';img.src=v.r.sha256+'.png';b.append(img)
    for(const [tag,text] of [['strong',v.r.name],['small',v.theme],['span',v.group+' · '+v.role]]){
      const el=document.createElement(tag);el.textContent=text;b.append(el)
    }
    b.onclick=()=>detail(v)
    return b
  }))
  $('prev').disabled=!page;$('next').disabled=page+1>=pages;$('page').textContent=(page+1)+' / '+pages
 }
 $('filters').onsubmit=e=>e.preventDefault()
 $('q').oninput=()=>{page=0;paint()}
 keys.forEach((k,i)=>$(k).onchange=()=>{keys.slice(i+1).forEach(n=>$(n).value='');page=0;paint()})
 $('clear').onclick=()=>{$('q').value='';keys.forEach(n=>$(n).value='');page=0;paint()}
 $('close').onclick=()=>$('detail').close()
 for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=d;paint();scrollTo(0,0)}
 paint()
})().catch(()=>document.getElementById('count').textContent='Katalog se nepodařilo načíst. Obnov stránku.')
