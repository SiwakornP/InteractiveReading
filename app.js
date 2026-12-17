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
// Each URL chooses one complete chapter (or one complete lab CLO) and an optional jump.
const narrow=matchMedia('(max-width: 850px)');
const outlineKey='ir:outline:'+topic?.id;
let expanded=new Set(), mode='clo', currentPage='', activeId='';
try{expanded=new Set(JSON.parse(sessionStorage.getItem(outlineKey)||'[]'))}catch{}
function rememberOutline(){
 try{sessionStorage.setItem(outlineKey,JSON.stringify([...expanded]))}catch{}
}
function pageTitle(page){
 return nameOf(page).replace(/^(Chapter |บทที่ )\d+:\s*/,'');
}
function pageNumber(page){
 if(page.id==='intro')return thai?'คู่มือ':'Study guide';
 if(page.id==='refs')return thai?'เอกสารอ้างอิง':'References';
 if(page.subs)return code(topic.groups.indexOf(page)+1);
 return (thai?'บทที่ ':'Chapter ')+page.id.slice(2);
}
function resolvePage(){
 const id=hash(), chapters=topic.chapters, lab=!chapters.length;
 const entry=catalogue.find(r=>r.t===topic&&r.id===id&&id);
 const group=entry?.g||(entry?.obj.subs?entry.obj:null);
 let jump='',page;
 if(lab){
  page=group||topic.groups[0];
  if(entry?.g)jump='entry-'+id;
 }else{
  const section=/^sec_[a-z0-9_]+$/.test(id)&&chapters.find(c=>CHAPTERS[c.id][+thai].includes('id="'+id+'"'));
  const target=entry?.g?entry.obj:group?.subs[0];
  page=section||chapters.find(c=>c.id===(target?.chapter||id))||chapters.find(c=>c.id==='ch1');
  if(section)jump=id;
  else if(entry?.g)jump=target.anchor;
  else if(group&&!['clo-1','clo-3','clo-5'].includes(id))jump=id==='clo-6'?'sec_4_3':target.anchor;
 }
 return {id,entry,group,page,jump,lab};
}
function panelHeader(){
 return `<div class="reader-head">
 <button class="square panel-toggle" data-menu aria-label="Open contents" aria-controls="contents" aria-expanded="false">${icon('list')}</button>
 <a class="brand" href="${home}" aria-label="Reading library"><img src="book.svg" width="34" height="34" alt=""><span>Interactive Reading</span></a>
 <a class="topic-name" href="#overview">${topic.name}</a>
 <button class="search" data-search aria-label="Search library">${icon('search')}<span>Search library</span><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button>
 ${topic.chapters.length?language():''}
 <a class="saved-link" href="index.html#saved" aria-label="Saved readings">${icon('save')}<span>Saved</span></a>
 </div>`;
}
function headerControls(depth,label){
 return `<div class="bulk" role="group" aria-label="${label}"><strong>${label}</strong>
 <button data-expand="${depth}" aria-label="Expand all ${label}">Expand all</button>
 <button data-collapse="${depth}" aria-label="Collapse all ${label}">Collapse all</button></div>`;
}
function tick(s){
 const href=url(topic,s.id);
 return `<input type="checkbox" data-done="${href}" aria-label="Reviewed ${s.num}" ${done.has(href)?'checked':''}>`;
}
function branch(obj,depth,label,children,check=''){
 const open=expanded.has(obj.id);
 return `<div class="tree-row depth${depth}">${check}<button data-node="${obj.id}" data-depth="${depth}" aria-label="Toggle ${obj.num||obj.id.replace('clo-','CLO ')}" aria-expanded="${open}" aria-controls="panel-${obj.id}">${icon('right')}</button>
 <a href="#${obj.id}">${label}</a></div>
 <div id="panel-${obj.id}" ${open?'':'hidden'}>${children}</div>`;
}
function subRow(s){
 const label=`<b>${s.num}</b><span>${nameOf(s)}</span>`;
 if(!s.children?.length)return `<div class="tree-row depth3 leaf">${tick(s)}<a href="#${s.id}">${label}</a></div>`;
 const children=s.children.map(c=>`<div class="tree-row detail"><a href="#${c.id}"><b>${c.num}</b><span>${nameOf(c)}</span><i data-child="${c.id}"></i></a></div>`).join('');
 return branch(s,3,label,children,tick(s));
}
function tree(){
 return topic.groups.map((g,i)=>branch(g,2,`<b>${code(i+1)}</b><span>${nameOf(g)}</span><small data-progress="${g.id}"></small>`,g.subs.map(subRow).join(''))).join('');
}
function updateProgress(){
 const total=allSubs(topic), count=items=>items.filter(s=>done.has(url(topic,s.id))).length;
 if($('#overall')){
  $('#overall').textContent=count(total)+' of '+total.length+' '+topic.unit+' reviewed';
  $('.meter span').style.width=(count(total)/total.length*100)+'%';
 }
 for(const g of topic.groups){
  const badge=document.querySelector('[data-progress="'+g.id+'"]');
  if(badge)badge.textContent=count(g.subs)+'/'+g.subs.length;
 }
 for(const el of document.querySelectorAll('[data-child]'))el.textContent=done.has(url(topic,el.dataset.child))?'✓':'';
 for(const el of document.querySelectorAll('[data-done]'))el.checked=done.has(el.dataset.done);
 for(const el of document.querySelectorAll('[data-review]')){
  const on=done.has(el.dataset.review);
  el.setAttribute('aria-pressed',on);
  el.textContent=on?'✓ Reviewed':'Mark reviewed';
 }
}
function syncOutline(){
 const nodes=[...document.querySelectorAll('[data-node]')];
 for(const node of nodes){
  const open=expanded.has(node.dataset.node);
  node.setAttribute('aria-expanded',open);
  document.getElementById(node.getAttribute('aria-controls')).hidden=!open;
 }
 for(const b of document.querySelectorAll('[data-expand],[data-collapse]')){
  b.disabled=b.dataset.expand?nodes.filter(n=>n.dataset.depth<=b.dataset.expand).every(n=>expanded.has(n.dataset.node)):
    !nodes.some(n=>n.dataset.depth>=b.dataset.collapse&&expanded.has(n.dataset.node));
 }
 rememberOutline();
}
function changeOutline(d){
 if(d.node)expanded.has(d.node)?expanded.delete(d.node):expanded.add(d.node);
 else for(const node of document.querySelectorAll('[data-node]')){
  const {depth,node:id}=node.dataset;
  if(d.expand&&depth<=d.expand)expanded.add(id);
  if(d.collapse&&depth>=d.collapse)expanded.delete(id);
 }
 syncOutline();
 if(d.collapse==='2')$('.outline-scroll').scrollTop=0;
}
function panel(state){
 const {page,lab,group,id}=state;
 const prev=$('.outline-scroll'), top=prev?.scrollTop||0;
 const active=mode==='chapter'?page.id:group?(id||group.id):lab?page.id:'';
 const chapters=topic.chapters.map(c=>`<a class="chapter-row" href="#${c.id}">${/^ch\d+$/.test(c.id)?`<b>${c.id.slice(2).padStart(2,'0')}</b>`:icon('book')}<span>${pageTitle(c)}</span></a>`).join('');
 $('#contents').innerHTML=`<div class="tabs">
 ${lab?'<strong>Course learning outcomes</strong>':`<button data-mode="clo" aria-pressed="${mode==='clo'}">${icon('layers')}By CLO</button><button data-mode="chapter" aria-pressed="${mode==='chapter'}">${icon('book')}By chapter</button>`}
 <button class="square panel-toggle" data-dismiss aria-label="Close contents">${icon('close')}</button></div>
 ${mode==='clo'?`<div class="bulk-tools">${headerControls(2,lab?'Pitfalls':'Sub-CLOs')}${lab?'':headerControls(3,'Level 3')}</div>`:''}
 <a class="overview-link" href="#overview">${icon('grid')}${lab?'CLO overview':thai?'ภาพรวม CLO และบทเรียน':'CLO & chapter overview'}</a>
 <div class="outline-scroll">${mode==='chapter'?chapters:tree()}</div>
 <div class="mobile-links"><a href="index.html">${icon('library')} Library</a><a href="index.html#saved">${icon('save')} Saved</a></div>
 <div class="progress-foot"><span id="overall"></span><div class="meter"><span></span></div></div>`;
 syncOutline();
 const scroller=$('.outline-scroll');
 scroller.scrollTop=top;
 const selected=[...scroller.querySelectorAll('a')].find(a=>a.hash==='#'+active);
 if(selected){
  selected.setAttribute('aria-current','location');
  if(selected.offsetTop<scroller.scrollTop||selected.offsetTop+selected.offsetHeight>scroller.scrollTop+scroller.clientHeight)
   scroller.scrollTop=selected.offsetTop-scroller.clientHeight/3;
 }
}
function setMenu(open){
 const visible=narrow.matches&&open;
 $('#main').classList.toggle('menu-open',visible);
 $('#contents').inert=narrow.matches&&!visible;
 $('.reading').inert=visible;
 $('header').inert=visible;
 $('[data-menu]').setAttribute('aria-expanded',visible);
 if(visible){
  $('#contents [data-dismiss]').focus();
  const active=$('#contents [aria-current]');
  if(active)active.scrollIntoView({block:'nearest'});
 }
}
function review(href){
 return `<button class="outline review" data-review="${href}">Mark reviewed</button>`;
}
function labSection(s){
 const p=PITFALLS.find(item=>item.num===s.num), href=url(topic,s.id);
 return `<section class="pitfall" id="entry-${s.id}">
 <div class="pit-meta"><strong>Pitfall ${p.num}</strong><span>${p.level} · ${p.rating} priority</span>${actions(href)}</div>
 <h2>${p.title}</h2><h3>Why not</h3><p>${p.why}</p><h3>What to do</h3><p>${p.action}</p>
 ${p.image?`<figure><img loading="lazy" width="1536" height="1024" src="${p.image}" alt="${p.caption||p.title}"><figcaption>${p.caption}</figcaption></figure>`:''}
 <div class="pit-bottom">${p.refs.length?`<details><summary>References (${p.refs.length})</summary>${p.refs.map(x=>'<p>'+x+'</p>').join('')}</details>`:'<span></span>'}${review(href)}</div>
 </section>`;
}
function pager(state,compact=false){
 const {page,lab}=state, items=lab?topic.groups:topic.chapters, idx=items.indexOf(page);
 function step(offset){
  const dest=items[idx+offset];
  if(!dest)return '<span></span>';
  const text=offset===1?'Next':'Previous',title=pageNumber(dest)+' · '+pageTitle(dest);
  return `<a class="step" aria-label="${text} · ${title}" title="${title}" href="#${dest.id}">${offset<0?icon('right'):''}${compact?'':text+' '+(lab?'CLO':'chapter')}${offset>0?icon('right'):''}</a>`;
 }
 return compact?`<div class="steps">${step(-1)}<strong>${pageNumber(page)}</strong>${step(1)}</div>`:
 `<div class="pager">${step(-1)}<button data-top>Back to top</button>${step(1)}</div>`;
}
function drawPage(state){
 const {page,entry,lab,jump,group}=state;
 const chosen=!lab&&group&&entry;
 const href=url(topic,chosen?entry.id:page.id);
 const label=chosen?`${entry.label} · ${entry.parent?nameOf(entry.parent)+' · ':''}${nameOf(entry.obj)}`:'';
 $('.page-tools').innerHTML=pager(state,true)+`<div class="tools">${chosen&&entry.g?review(href):''}${actions(href)}</div>`+
  (chosen?`<div class="focus-note">${label}</div>`:'');
 const key=page.id+'-'+thai;
 if(key!==currentPage){
  const body=lab?page.subs.map(labSection).join(''):CHAPTERS[page.id][+thai];
  $('.page-scroll').innerHTML=`<article lang="${!lab&&thai?'th':'en'}"><h1>${pageTitle(page)}</h1>${body}${pager(state)}</article>`;
  if(page.id==='intro'){
   const intro=document.querySelectorAll('article>p')[1];
   if(intro){
    intro.innerHTML=intro.innerHTML
     .replace(/Use the <strong>Clickable CLO Navigation Index[\s\S]*$/, 'Select <strong>By CLO</strong> or <strong>By chapter</strong> in the contents panel. Use the arrows to expand sub-CLOs and Level 3 outcomes.')
     .replace(/สามารถใช้ <strong>ดัชนีนำทาง CLO[\s\S]*$/, 'เลือก <strong>By CLO</strong> หรือ <strong>By chapter</strong> ในแถบสารบัญ กดลูกศรเพื่อขยายหัวข้อย่อยและ CLO ระดับ 3');
   }
   document.querySelectorAll('article tbody tr').forEach((row,i)=>{
    const ch=topic.chapters[i+1];
    if(ch&&ch.id.startsWith('ch'))row.cells[0].innerHTML=`<a href="#${ch.id}">${row.cells[0].innerHTML}</a>`;
   });
  }
  currentPage=key;
 }
 $('.focus-section')?.classList.remove('focus-section');
 const target=jump&&document.getElementById(jump);
 if(target){
  target.classList.add('focus-section');
  target.scrollIntoView({block:'start'});
 }else $('.page-scroll').scrollTop=0;
}
// The overview and reading panel expand independently and share review status.
const overviewOpen=new Set(topic?.id==='lab'?topic.groups.map(g=>g.id):['clo-1','clo-2']);
let overviewScroll=0;
function overviewLabels(){
 if(topic.id==='lab')return {title:topic.name,clo:'CLO overview',expand:'Expand all',collapse:'Collapse all'};
 return thai?{
  title:'คู่มือเรียนด้วยตนเอง: โรคเบาหวาน',
  subtitle:'ADA 2026 · DiPiro · แนวทางเวชปฏิบัติฯ ไทย 2566 — เลือกเรียนตาม CLO หรือตามบทเรียนได้ทันที',
  guide:'วิธีการใช้งานคู่มือ',refs:'เอกสารอ้างอิงหลัก',clo:'เลือกเรียนตาม CLO',chapters:'เลือกเรียนตามบทเรียน',
  count:'10 บทเรียน',expand:'ขยายทั้งหมด',collapse:'ย่อทั้งหมด',intro:'บทนำ',refBadge:'อ้างอิง',prefix:'บทที่ '
 }:{
  title:'Diabetes Mellitus Self-Study Guide',
  subtitle:'2026 ADA · DiPiro · Thai CPG 2023 — Select a CLO or chapter to begin.',
  guide:'How to Use Guide',refs:'Primary References',clo:'Browse by CLO',chapters:'Browse by Chapter',
  count:'10 Chapters',expand:'Expand all',collapse:'Collapse all',intro:'Intro',refBadge:'Refs',prefix:'Ch. '
 };
}
function overviewClo(g,index){
 const num=index+1;
 const rows=g.subs.map(s=>`<div class="home-sub-row">${tick(s)}
  <a class="home-sub-btn" href="#${s.id}"><strong>${s.num}</strong><span>${nameOf(s)}</span>${icon('right')}</a></div>`).join('');
 return `<div class="home-clo-card">
  <div class="home-clo-hdr">
   <button class="home-clo-toggle" data-fold="${g.id}" aria-controls="overview-${g.id}" aria-label="Toggle CLO ${num}">${icon('right')}</button>
   <a class="home-clo-jump" href="#${g.id}"><b>${code(num)}</b><span>${nameOf(g)}</span><span class="clo-count" data-progress="${g.id}"></span></a>
  </div>
  <div id="overview-${g.id}" class="home-clo-subs">${rows}</div>
 </div>`;
}
function overviewChapter(ch,labels){
 const core=ch.id.startsWith('ch');
 const badge=core?labels.prefix+ch.id.slice(2):ch.id==='intro'?labels.intro:labels.refBadge;
 const mapped=topic.groups.map((g,i)=>g.subs.some(s=>s.chapter===ch.id||s.children?.some(c=>c.chapter===ch.id))?
  `<span class="home-ch-pill">CLO ${i+1}</span>`:'').join('');
 return `<a class="home-ch-card${core?' is-core':''}" href="#${ch.id}"><span class="home-ch-num">${badge}</span>
  <span class="home-ch-info"><span class="home-ch-title">${pageTitle(ch)}</span>
  ${mapped?`<span class="home-ch-pills">${mapped}</span>`:''}</span></a>`;
}
function syncOverview(){
 for(const toggle of document.querySelectorAll('[data-fold]')){
  const open=overviewOpen.has(toggle.dataset.fold);
  toggle.setAttribute('aria-expanded',open);
  document.getElementById(toggle.getAttribute('aria-controls')).hidden=!open;
 }
}
function renderOverview(){
 const l=overviewLabels(), lab=topic.id==='lab';
 const counts=topic.groups.length+' CLOs · '+allSubs(topic).length+' '+topic.unit;
 document.title=l.title+' · Interactive Reading';
 document.body.className='reader '+topic.id+' overview';
 $('header').inert=false;
 $('header').innerHTML=panelHeader();
 $('[data-menu]').remove();
 const main=$('#main');
 main.className='';
 main.innerHTML=`<article class="home-page" lang="${!lab&&thai?'th':'en'}">
  <h1>${l.title}</h1>
  ${lab?`<div class="home-progress"><strong>${counts}</strong><span id="overall"></span><div class="meter"><span></span></div></div>`:`
   <p class="home-hero-sub">${l.subtitle}</p>
   <div class="tools"><a class="outline" href="#intro">${icon('book')}${l.guide}</a><a class="outline" href="#refs">${l.refs}</a></div>`}
  <div class="home-grid">
   <section class="home-panel">
    <div class="home-panel-hdr">
     <div><h2>${l.clo}</h2>${lab?'':`<span>${counts}</span>`}</div>
     <div class="home-controls"><button class="outline" data-all="open">${l.expand}</button><button class="outline" data-all="close">${l.collapse}</button></div>
    </div>
    ${topic.groups.map(overviewClo).join('')}
   </section>
   ${lab?'':`<section class="home-panel">
    <div class="home-panel-hdr"><div><h2>${l.chapters}</h2><span>${l.count}</span></div></div>
    ${topic.chapters.map(ch=>overviewChapter(ch,l)).join('')}
   </section>`}
  </div></article>`;
 currentPage='';activeId='';
 syncOverview();updateProgress();
 main.scrollTop=overviewScroll;
}

function render(){
 $('#search').close();
 if(!topic){
  renderHeader();
  $('#main').className='wrap';
  $('#main').innerHTML=library();
  document.title=(hash()==='saved'?'Saved readings':'Reading library')+' · Interactive Reading';
  window.scrollTo(0,0);
  return;
 }
 if($('.home-page'))overviewScroll=$('#main').scrollTop;
 if(!hash()||hash()==='overview'){
  renderOverview();
  return;
 }
 $('#main').scrollTop=0;
 const state=resolvePage();
 const {page,group,entry,id,lab}=state;
 document.body.className='reader '+topic.id;
 $('header').innerHTML=panelHeader();
 if(!$('#contents')){
  $('#main').innerHTML=`<button class="shade" aria-label="Dismiss contents" data-dismiss tabindex="-1"></button>
   <aside id="contents" aria-label="Contents"></aside>
   <section class="reading"><div class="page-tools"></div><div class="page-scroll" tabindex="0" aria-label="Reading"></div></section>`;
 }
 if(id!==activeId){
  if(group){
   mode='clo';expanded.add(group.id);
   if(entry.parent)expanded.add(entry.parent.id);
   if(entry.obj.children?.length)expanded.add(entry.id);
  }else if(!lab&&id)mode='chapter';
 }
 activeId=id;
 document.title=(entry?.id?nameOf(entry.obj)+' · ':'')+topic.name+' · Interactive Reading';
 panel(state);
 setMenu(false);
 drawPage(state);
 updateProgress();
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
 updateProgress();
});
narrow.addEventListener('change',()=>{if($('#contents'))setMenu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('.menu-open')){setMenu(false);$('[data-menu]').focus()}
});
document.addEventListener('click',async e=>{
 if(e.target===dialog||e.target.closest('#results a'))dialog.close();
 const link=e.target.closest('a[href^="#"]');
 if(link&&link.hash==='#overview'&&$('.home-page')){e.preventDefault();$('#main').scrollTop=0;return}
 if(link&&topic&&link.hash===location.hash&&!e.metaKey&&!e.ctrlKey){
  e.preventDefault();
  const state=resolvePage();
  if(state.group)expanded.add(state.group.id);
  if(state.entry?.obj.children?.length)expanded.add(state.entry.id);
  syncOutline();setMenu(false);drawPage(state);updateProgress();
 }
 const btn=e.target.closest('button');
 if(!btn)return;
 const d=btn.dataset;
 if(d.fold||d.all){
  if(d.fold)overviewOpen.has(d.fold)?overviewOpen.delete(d.fold):overviewOpen.add(d.fold);
  if(d.all)for(const g of topic.groups)d.all==='open'?overviewOpen.add(g.id):overviewOpen.delete(g.id);
  syncOverview();return;
 }
 if('menu' in d)setMenu(true);
 if('dismiss' in d){setMenu(false);$('[data-menu]').focus()}
 if('top' in d)$('.page-scroll').scrollTop=0;
 if(d.mode){mode=d.mode;panel(resolvePage());updateProgress();$('[data-mode="'+mode+'"]').focus({preventScroll:true})}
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
  for(const copy of document.querySelectorAll('[data-save]')){
   if(copy.dataset.save===d.save){copy.setAttribute('aria-pressed',!remove);copy.title=btn.title}
  }
  if(hash()==='saved')render();
 }
 if(d.copy){
  const link=new URL(d.copy,location.href).href;
  try{await navigator.clipboard.writeText(link);notice('Link copied')}catch{prompt('Copy this link',link)}
 }
 if('lang' in d){
  const sections=[...document.querySelectorAll('article h2[id],article h3[id]')];
  const top=$('.page-scroll')?.getBoundingClientRect().top||0;
  const nearest=sections.filter(el=>el.getBoundingClientRect().top<=top+40).pop();
  thai=!thai;put('thai',thai);render();
  if(nearest)document.getElementById(nearest.id)?.scrollIntoView();
 }
 if(d.review){
  const on=!done.has(d.review);
  on?done.add(d.review):done.delete(d.review);put('reviewed',[...done]);
  updateProgress();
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

