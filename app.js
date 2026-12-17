'use strict';
const $ = s => document.querySelector(s);
const paths = {
 search:'M21 21l-5.2-5.2 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
 library:'M4 4v16M8 4v16M12 6v14M16 4l4 15',
 save:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z',
 arrow:'M4 12h16m-6-6 6 6-6 6', right:'m9 6 6 6-6 6', down:'m6 9 6 6 6-6',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
 link:'M10 13a5 5 0 0 0 7 .2l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7-.2l-3 3a5 5 0 0 0 7 7l1.5-1.5',
 close:'M6 6l12 12M18 6 6 18', check:'m4 12 5 5L20 6',
 dm:'M19 14a7 7 0 1 1-14 0c0-4 7-12 7-12s7 8 7 12Zm-10 0q0 2 2 3',
 lab:'M9 3h6M10 3v7L3.5 19A1.4 1.4 0 0 0 5 21h14a1.4 1.4 0 0 0 1.5-2L14 10V3M7 15h10',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
};
function icon(name) {
 return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
}
function get(key, fallback) {
 try {return JSON.parse(localStorage.getItem('ir:'+key)) ?? fallback} catch {return fallback}
}
function put(key,value) {
 try {localStorage.setItem('ir:'+key,JSON.stringify(value))} catch {notice('Changes are available for this visit only.')}
}
let saved = new Set(get('saved',[])), done = new Set(get('reviewed',[]));
let list = get('list',false), thai = get('thai',false);
const topic = LIBRARY.find(t=>t.id===document.body.dataset.page);
const nameOf = obj => (thai && obj.th) || obj.name;
const url = (t,id='') => t.slug+'.html'+(id?'#'+id:'');
const code = n => 'CLO '+String(n).padStart(2,'0');
const hash = () => location.hash.slice(1);
const allSubs = t => t.groups.flatMap(g=>g.subs);
const home = 'index.html';
const catalogue=[];
for(const t of LIBRARY){
 catalogue.push({t,label:t.subject,obj:t,id:''});
 t.groups.forEach((g,i)=>{
   g.id='clo-'+(i+1);
   catalogue.push({t,label:code(i+1),obj:g,id:g.id});
   for (const s of g.subs) {
    catalogue.push({t,label:(t.id==='lab'?'Pitfall ':'CLO ')+s.num,obj:s,id:s.id,g});
    for(const child of s.children||[]){
     catalogue.push({t,label:'CLO '+child.num,obj:child,id:child.id,g,parent:s});
    }
   }
 });
 for (const c of t.chapters) catalogue.push({t,label:'Chapter',obj:c,id:c.id});
}
let timer;
function notice(msg){
 $('#notice').textContent=msg;
 clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',2200);
}
function bookmark(href){
 const on=saved.has(href);
 return `<button class="square bookmark" data-save="${href}" aria-pressed="${on}" title="${on?'Remove from saved':'Save for later'}">${icon('save')}</button>`;
}
function actions(href){
 return `<div class="tools">${bookmark(href)}<button class="square" title="Copy link" data-copy="${href}">${icon('link')}</button></div>`;
}
function renderHeader(){
 const isSaved=!topic&&hash()==='saved';
 $('header').innerHTML=`<div class="wrap bar"><a class="brand" href="${home}"><img width="38" height="38" alt="" src="book.svg">Interactive Reading</a>
 <nav><a class="${isSaved?'':'active'}" href="${home}">${icon('library')}Library</a><a class="${isSaved?'active':''}" href="${home}#saved">${icon('save')}Saved</a></nav>
 <button class="search" aria-label="Search library" data-search>${icon('search')}<span>Search library</span><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button></div>`;
}
function cover(t,full=false){
 return `<div class="cover"><div class="plate"><img alt="" src="${t.art}.png"></div>
 <a class="eyebrow" href="index.html#${t.id}">${icon(t.id)}${t.subject}</a>
 <h${full?1:2}><a href="${url(t)}">${t.name}</a></h${full?1:2}>
 <div class="meta">${icon('layers')}${t.groups.length} CLOs <i></i> ${allSubs(t).length} ${t.unit}</div>
 <div class="buttons">${full?actions(url(t))+(t.id==='dm'?language():''):`<a class="primary" href="${url(t)}">Open topic ${icon('arrow')}</a>${bookmark(url(t))}`}</div></div>`;
}
function groupRow(t,g,i){
 return `<a class="row" href="${url(t,g.id)}"><span class="badge">${code(i+1)}</span><span>${nameOf(g)}</span>${icon('right')}</a>`;
}
function card(t){
 return `<section class="card ${t.id}">${cover(t)}<div class="preview">
 ${t.groups.map((g,i)=>groupRow(t,g,i)).join('')}
 <button class="more" aria-expanded="false" data-count="${t.groups.length}">View all ${t.groups.length} CLOs ${icon('down')}</button></div></section>`;
}
function result(r,canRemove=false){
 const href=url(r.t,r.id);
 return `<div class="result ${r.t.id}"><a href="${href}"><small>${r.id?r.t.name+' / ':''}${r.label}${r.parent?' / '+nameOf(r.parent):''}</small>${nameOf(r.obj)}</a>${canRemove?bookmark(href):icon('right')}</div>`;
}
function library(){
 if(hash()==='saved'){
  const entries=[...saved].reverse().map(h=>catalogue.find(r=>url(r.t,r.id)===h)).filter(Boolean);
  return `<h1>Saved readings</h1><p class="lead">Bookmarks are stored in this browser.</p>${entries.length?`<section class="box">${entries.map(r=>result(r,true)).join('')}</section>`:`<section class="empty">${icon('save')}<h2>No saved readings yet</h2><p>Use the bookmark icon to save a topic, CLO or reading here.</p><a class="primary" href="index.html">Browse library ${icon('arrow')}</a></section>`}`;
 }
 const filter=LIBRARY.find(t=>t.id===hash());
 return `<h1>Reading library</h1><p class="lead">Browse by subject, open a topic, or jump to a course learning outcome (CLO).</p>
 <div class="toolbar"><div class="filters">
 ${[{subject:'All subjects',id:''},...LIBRARY].map(t=>`<a href="${home}${t.id?'#'+t.id:''}" class="${(filter?.id||'')===t.id?'chosen':''}">${t.subject}</a>`).join('')}
 </div><div class="views">${['grid','list'].map((x,i)=>`<button data-view="${x}" title="${i?'List':'Grid'} view" aria-pressed="${list===!!i}">${icon(x)}</button>`).join('')}</div></div>
 <div class="cards ${list?'list':''}">${(filter?[filter]:LIBRARY).map(card).join('')}</div>`;
}
function language(){
 return `<button class="outline" data-lang>${thai?'English':'ภาษาไทย'}</button>`;
}
function crumbs(t,g){
 return `<div class="crumbs"><a href="${home}">Library</a>${icon('right')}<a href="${home}#${t.id}">${t.subject}</a>${icon('right')}<a href="${url(t)}">${t.name}</a>${g?icon('right')+`<a href="${url(t,g.id)}">${code(t.groups.indexOf(g)+1)}</a>`:''}</div>`;
}
// Keep the outline open when a reader follows a link and then returns.
const outlineKey = 'ir:outline:' + topic?.id;
let expanded = new Set();
try { expanded = new Set(JSON.parse(sessionStorage.getItem(outlineKey) || '[]')); } catch {}
function rememberOutline(){
 try { sessionStorage.setItem(outlineKey, JSON.stringify([...expanded])); } catch {}
}
function toggleRow(obj,level,content,extra,rows){
 const open=expanded.has(obj.id);
 return `<div class="branch depth-${level}">
   <div class="branch-row">
    <button type="button" data-depth="${level}" data-node="${obj.id}" aria-controls="panel-${obj.id}" aria-expanded="${open}">
     ${icon('right')}${content}
    </button>${extra}
   </div>
   <div id="panel-${obj.id}" ${open?'':'hidden'}>${rows}</div>
 </div>`;
}
function readLink(obj,title){
 return `<a class="read-link" href="#${obj.id}" aria-label="${title} ${obj.num||obj.id.slice(4)}">${title}${icon('arrow')}</a>`;
}
function subRow(t,s){
 const checked=done.has(url(t,s.id));
 const check=`<input type="checkbox" aria-label="Reviewed ${s.num}" data-done="${url(t,s.id)}" ${checked?'checked':''}>`;
 const text=`<b>${s.num}</b><span>${nameOf(s)}</span>`;
 if(!s.children?.length){
  return `<div class="branch-row leaf">${check}<a href="#${s.id}">${text}${icon('arrow')}</a></div>`;
 }
 const children=s.children.map(item=>`<a class="level-three" href="#${item.id}">
   <span>${item.num}</span>${nameOf(item)}${done.has(url(t,item.id))?icon('check'):''}${icon('arrow')}
  </a>`).join('');
 return `<div class="with-check">${check}${toggleRow(s,3,text+`<small>${s.children.length}</small>`,readLink(s,'Read'),children)}</div>`;
}
function outcomeTree(t,group){
 const groups=group?[group]:t.groups;
 const subs=groups.flatMap(g=>g.subs);
 const total=subs.reduce((n,s)=>n+(s.children?.length||0),0);
 function controls(level,label){
  return `<div class="level-tools" role="group" aria-label="${label}">
   <strong>${label}</strong>
   <button data-expand="${level}" aria-label="Expand all ${label}">${icon('down')}Expand all</button>
   <button data-collapse="${level}" aria-label="Collapse all ${label}">${icon('down')}Collapse all</button>
  </div>`;
 }
 const tools=(group?'':controls(2,t.id==='lab'?'Pitfalls':'Sub-CLOs'))+(total?controls(3,'Level 3'):'');
 const rows=groups.map((g,i)=>{
  const subRows=g.subs.map(s=>subRow(t,s)).join('');
  if(group)return subRows;
  const count=g.subs.filter(s=>done.has(url(t,s.id))).length;
  const title=`<span class="badge">${code(i+1)}</span><span>${nameOf(g)}</span>
    <small data-progress="${g.id}">${count}/${g.subs.length}</small>`;
  return toggleRow(g,2,title,readLink(g,'Open CLO'),subRows);
 }).join('');
 return `<section class="outcomes" aria-label="Learning outcome outline">
  ${tools?`<div class="outline-tools">${tools}</div>`:''}
  <div class="box outline-rows">${rows}</div></section>`;
}
function syncOutline(){
 const nodes=[...document.querySelectorAll('[data-node]')];
 for(const node of nodes){
  const open=expanded.has(node.dataset.node);
  node.setAttribute('aria-expanded',open);
  document.getElementById(node.getAttribute('aria-controls')).hidden=!open;
 }
 for(const button of document.querySelectorAll('[data-expand],[data-collapse]')){
  const level=button.dataset.expand||button.dataset.collapse;
  const relevant=nodes.filter(n=>n.dataset.depth===level);
  const allOpen=relevant.every(n=>expanded.has(n.dataset.node));
  const parentsOpen=nodes.filter(n=>n.dataset.depth==='2').every(n=>expanded.has(n.dataset.node));
  button.disabled=button.dataset.expand?allOpen&&parentsOpen:!relevant.some(n=>expanded.has(n.dataset.node));
 }
 rememberOutline();
}
function changeOutline(d){
 const tools=$('.outline-tools');
 const scrolled=tools && tools.getBoundingClientRect().top<=1;
 if(d.node){
  expanded.has(d.node)?expanded.delete(d.node):expanded.add(d.node);
 }else{
  // Opening Level 3 reveals its parents. Closing it leaves the sub-CLOs visible.
  for(const node of document.querySelectorAll('[data-node]')){
   const {depth,node:id}=node.dataset;
   if(d.expand && depth<=d.expand)expanded.add(id);
   if(d.collapse && depth>=d.collapse)expanded.delete(id);
  }
 }
 syncOutline();
 if(scrolled && d.collapse==='2')tools.parentElement.scrollIntoView();
}
function progress(t){
 const subs=allSubs(t);
 return subs.filter(s=>done.has(url(t,s.id))).length+' of '+subs.length+' '+t.unit+' reviewed';
}

function overview(t){
 return crumbs(t)+`<section class="card wide">${cover(t,true)}</section>
 <div class="heading"><h2>Course learning outcomes</h2><small id="overall">${progress(t)}</small></div>
 ${outcomeTree(t)}
 ${t.chapters.length?`<h2 class="heading">Chapters</h2><div class="box">${t.chapters.map(c=>`<a class="row" href="#${c.id}">${nameOf(c)}${icon('right')}</a>`).join('')}</div>`:''}`;
}
function group(t,g){
 const idx=t.groups.indexOf(g);
 return crumbs(t)+`<div class="heading"><span class="eyebrow">${code(idx+1)}</span>${actions(url(t,g.id))}</div>
 <h1>${nameOf(g)}</h1><div class="heading"><p>${g.subs.length} ${t.unit}</p>${t.id==='dm'?language():''}</div>
 ${outcomeTree(t,g)}
 ${pager(t,t.groups,idx,'CLO')}`;
}
function pager(t,items,idx,label){
 return `<div class="pager">${idx>0?`<a href="#${items[idx-1].id}">← Previous ${label}</a>`:'<span></span>'}<a href="${url(t)}">Topic index</a>${idx<items.length-1?`<a href="#${items[idx+1].id}">Next ${label} →</a>`:'<span></span>'}</div>`;
}
function pitfall(s){
 const p=PITFALLS.find(item=>item.num===s.num);
 return `<h1>${p.title}</h1><p class="priority">${p.level} · ${p.rating} priority</p>
 <h2>Why not</h2><p>${p.why}</p><h2>What to do</h2><p>${p.action}</p>
 ${p.image?`<figure><img src="${p.image}" alt="${p.caption||p.title}"><figcaption>${p.caption}</figcaption></figure>`:''}
 ${p.refs.length?`<details><summary>References (${p.refs.length})</summary>${p.refs.map(x=>'<p>'+x+'</p>').join('')}</details>`:''}`;
}
function reading(t,r){
 const {obj:s,g}=r, lab=t.id==='lab', href=url(t,s.id);
 const ch=lab?null:t.chapters.find(c=>c.id===(s.chapter||s.id));
 const items=r.parent?r.parent.children:g?allSubs(t):t.chapters;
 const context=r.parent?nameOf(r.parent)+' · ':'';
 const reviewed=done.has(href);
 return crumbs(t,g)+`<div class="readerbar"><strong><a title="Back to ${g?'CLO':'topic'}" href="${url(t,g?.id)}">${g?r.label+(lab?'':' · '+context+nameOf(s)):t.name}</a></strong>
 <div class="buttons">${!lab?language():''}${actions(href)}
 ${g?`<button class="outline review" data-review="${href}" aria-pressed="${reviewed}">${reviewed?'✓ Reviewed':'Mark reviewed'}</button>`:''}</div></div>
 <article lang="${!lab&&thai?'th':'en'}">${lab?pitfall(s):`<h1>${nameOf(ch)}</h1>${CHAPTERS[ch.id][+thai]}`}</article>
 ${pager(t,items,items.indexOf(s),lab?'pitfall':r.parent?'outcome':g?'sub-CLO':'chapter')}`;
}
function render(){
 $('#search').close();
 renderHeader();
 const main=$('main');
 let id=hash();
 const section=topic?.id==='dm' && /^sec_[a-z0-9_]+$/.test(id) ? id : '';
 if(section)id=topic.chapters.find(c=>CHAPTERS[c.id][+thai].includes('id="'+section+'"'))?.id;
 const r=topic&&catalogue.find(row=>row.t===topic&&row.id===id);
 main.className='wrap '+(topic?'inside '+topic.id:'');
 document.title=(r?nameOf(r.obj):topic?.name||(id==='saved'?'Saved readings':'Reading library'))+' · Interactive Reading';
 main.innerHTML=!topic?library():!r?.id?overview(topic):r.obj.subs?group(topic,r.obj):reading(topic,r);
 if(r?.parent){expanded.add(r.g.id);expanded.add(r.parent.id);rememberOutline()}
 if($('.outcomes'))syncOutline();
 const target=document.getElementById(section||r?.obj.anchor||'');
 if(target){target.classList.add('focus-section');target.scrollIntoView()}
 else window.scrollTo(0,0);
}
const dialog=$('#search');
dialog.innerHTML=`<div class="query">${icon('search')}<input type="search" placeholder="Search topics, CLOs or keywords" aria-label="Search topics, CLOs or keywords"><button class="square" title="Close search" data-close>${icon('close')}</button></div><div id="results"></div>`;
function search(){
 const q=$('.query input').value.trim().toLowerCase();
 const matches=q?catalogue.filter(({obj,t,label,id,parent})=>{
  const words=[obj.name,obj.th,parent?.name,parent?.th,t.subject,t.name,label,id.replace('-',' ')].join(' ').toLowerCase();
  return q.split(/\s+/).every(w=>words.includes(w));
 }):catalogue.filter(r=>!r.id);
 $('#results').innerHTML=matches.map(r=>result(r)).join('')||'<p>No results. Try another keyword or CLO number.</p>';
 $('#results').scrollTop=0;
}
function openSearch(){
 $('.query input').value='';search();dialog.showModal();$('.query input').focus();
}
$('.query input').oninput=search;
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}
 if(dialog.open&&!e.isComposing&&e.key==='Enter'&&e.target.matches('input'))$('#results a')?.click();
});
document.addEventListener('change',e=>{
 const href=e.target.dataset.done;
 if(!href)return;
 e.target.checked?done.add(href):done.delete(href);put('reviewed',[...done]);
 if($('#overall'))$('#overall').textContent=progress(topic);
 for(const g of topic.groups){
  const label=document.querySelector('[data-progress="'+g.id+'"]');
  if(label)label.textContent=g.subs.filter(s=>done.has(url(topic,s.id))).length+'/'+g.subs.length;
 }
});
document.addEventListener('click',async e=>{
 if(e.target===dialog||e.target.closest('#results a'))dialog.close();
 const link=e.target.closest('a[href^="#"]');
 if(link && topic){
  const row=catalogue.find(entry=>entry.t===topic&&entry.id===link.hash.slice(1));
  if(row?.g)expanded.add(row.g.id);
  if(row?.parent)expanded.add(row.parent.id);
  rememberOutline();
 }
 const btn=e.target.closest('button');
 if(!btn)return;
 const d=btn.dataset;
 if(d.node||d.expand||d.collapse)changeOutline(d);
 if('search' in d)openSearch();
 if('close' in d)dialog.close();
 if(d.view){list=d.view==='list';put('list',list);render()}
 if(d.count){
  const open=btn.parentElement.classList.toggle('expanded');
  btn.setAttribute('aria-expanded',open);
  btn.innerHTML=(open?'Show fewer':'View all '+d.count+' CLOs')+' '+icon('down');
 }
 if(d.save){
  const remove=saved.has(d.save);
  remove?saved.delete(d.save):saved.add(d.save);put('saved',[...saved]);
  btn.setAttribute('aria-pressed',!remove);btn.title=remove?'Save for later':'Remove from saved';
  notice(remove?'Bookmark removed':'Saved to this browser');
  if(hash()==='saved')render();
 }
 if(d.copy){
  const link=new URL(d.copy,location.href).href;
  try{await navigator.clipboard.writeText(link);notice('Link copied')}catch{prompt('Copy this link',link)}
 }
 if('lang' in d){
  const sections=[...document.querySelectorAll('article h2[id],article h3[id]')];
  const nearest=sections.filter(el=>el.getBoundingClientRect().top<=135).pop();
  thai=!thai;put('thai',thai);render();
  if(nearest)document.getElementById(nearest.id)?.scrollIntoView();
 }
 if(d.review){
  const on=!done.has(d.review);
  on?done.add(d.review):done.delete(d.review);put('reviewed',[...done]);
  btn.setAttribute('aria-pressed',on);btn.textContent=on?'✓ Reviewed':'Mark reviewed';
 }
 if(d.scToggle){
  const answer=document.getElementById('sc_ans_'+d.scToggle);
  const hide=answer.classList.toggle('hidden');
  btn.textContent=thai?(hide?'ดูเฉลยและคำอธิบาย':'ซ่อนเฉลย'):(hide?'Reveal Answer & Rationale':'Hide Answer');
  btn.setAttribute('aria-expanded',!hide);
 }
});
window.addEventListener('hashchange',render);
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 saved=new Set(get('saved',[]));done=new Set(get('reviewed',[]));thai=get('thai',false);render();
});
render();
// Delegated table sorting for .sortable-tbl
document.addEventListener("click", function(e) {
  const resetBtn = e.target.closest(".sort-reset-btn");
  if (resetBtn) {
    const tbl = document.getElementById(resetBtn.dataset.resetTable);
    if (!tbl) return;
    const tbody = tbl.querySelector("tbody");
    const rows = Array.from(tbody.querySelectorAll("tr"));
    rows.sort((a, b) => Number(a.dataset.orig) - Number(b.dataset.orig));
    rows.forEach(r => tbody.appendChild(r));
    tbl.querySelectorAll("th.sortable-th").forEach(h => {
      h.classList.remove("sort-active");
      h.removeAttribute("data-dir");
      const ind = h.querySelector(".sort-ind");
      if (ind) ind.textContent = "↕";
    });
    return;
  }
  const th = e.target.closest("th.sortable-th");
  if (!th) return;
  const tbl = th.closest("table.sortable-tbl");
  if (!tbl) return;
  const key = th.dataset.sort;
  const type = th.dataset.type || "str";
  const curDir = th.getAttribute("data-dir");
  const nextDir = curDir ? (curDir === "desc" ? "asc" : "desc") : (type === "num" ? "desc" : "asc");
  tbl.querySelectorAll("th.sortable-th").forEach(h => {
    h.classList.remove("sort-active");
    h.removeAttribute("data-dir");
    const ind = h.querySelector(".sort-ind");
    if (ind) ind.textContent = "↕";
  });
  th.classList.add("sort-active");
  th.setAttribute("data-dir", nextDir);
  const ind = th.querySelector(".sort-ind");
  if (ind) ind.textContent = nextDir === "desc" ? "▼" : "▲";
  const tbody = tbl.querySelector("tbody");
  const rows = Array.from(tbody.querySelectorAll("tr"));
  rows.sort((a, b) => {
    let va = a.dataset[key] || "";
    let vb = b.dataset[key] || "";
    let cmp = 0;
    if (type === "num") {
      cmp = Number(va) - Number(vb);
    } else {
      cmp = va.localeCompare(vb);
    }
    if (cmp === 0) return Number(a.dataset.orig) - Number(b.dataset.orig);
    return nextDir === "desc" ? -cmp : cmp;
  });
  rows.forEach(r => tbody.appendChild(r));
});

