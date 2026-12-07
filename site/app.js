{
const F={'4D3':['4DX 3D','--c4'],'4DX':['4DX','--c4'],'DA':['Dolby Atmos','--cA'],'3DA':['3D Dolby Atmos','--c3'],'3D':['3D','--c3'],'STD':['Standard','--cS'],'MAR':['Marathon','--cM'],'IMAX':['IMAX','--cI'],'IMAX3D':['IMAX 3D','--cI'],'SCX':['ScreenX','--cI']};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let today='',nowHM='',weekEnd='';  // the visitor's clock; refreshed every half minute (see the timer near loadPoll)
function clock(){const d=new Date();today=ymd(d);nowHM=pad(d.getHours())+':'+pad(d.getMinutes());d.setDate(d.getDate()+7);weekEnd=ymd(d)}
clock();
const ahead=s=>s.d>today||(s.d===today&&s.t>nowHM);  // a showing counts until its start time
const dObj=ds=>{const [y,m,d]=ds.split('-').map(Number);return new Date(y,m-1,d)};
const wd=ds=>dObj(ds).toLocaleDateString('en-GB',{weekday:'short'});
const dlab=ds=>{const d=dObj(ds);return wd(ds)+' '+d.getDate()+' '+MON[d.getMonth()]};
const longDate=ds=>{const d=dObj(ds);return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()};
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const plural=(n,w)=>n+' '+(n===1?w:w==='person'?'people':w+'s');
const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s);
const isTime=s=>typeof s==='string'&&/^\d\d:\d\d$/.test(s);
const fmtName=f=>(F[f]||F.STD)[0];
const fmtVar=f=>(F[f]||F.STD)[1];
const $=id=>document.getElementById(id);

const CFG=window.POLL_CONFIG||{};
const configured=!!(CFG.supabaseUrl&&CFG.supabaseKey&&window.supabase);
const sb=configured?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey):null;

let uid=null,myName='',editingName=false,M=[],SH={},BYM={},VALID=new Set(),votes=[],reqs=[],reqStatus={},updated='',mine={},RATED=[],ratings=[],drafts={},rateMsg={},cur=null,filt={},dirty=false,saving=false,timer=null,outText='',loaded=false;
try{myName=localStorage.getItem('poll-name')||''}catch(e){}

/* ---------- movies (from data/poll.json, written by the organiser's PC) ---------- */
/* poll.json gives each film an "imdb" text: an IMDb id (tt1234567) or, without one, what to search for ("Buddy 2026") */
const imdbOk=q=>typeof q==='string'?q.trim().slice(0,140):'';
const imdbUrl=q=>/^tt\d{6,10}$/.test(q)?'https://www.imdb.com/title/'+q+'/':'https://www.imdb.com/find/?s=tt&ttype=ft&q='+encodeURIComponent(q);
const noPoster=new Set();
const posterTag=f=>{const l=esc(f.title.slice(0,1));return f.poster&&!noPoster.has(f.poster)?`<img class="ph" src="${esc(f.poster)}" alt="" loading="lazy" data-l="${l}">`:`<span class="ph" aria-hidden="true">${l}</span>`};
const imdbLink=q=>q?`<a href="${esc(imdbUrl(q))}" target="_blank" rel="noopener">IMDb</a>`:'';
let RAW=[];
function setMovies(raw){
 RAW=raw;
 const list=[];
 for(const b of Array.isArray(raw)?raw:[]){if(!b||typeof b.title!=='string'||typeof b.id!=='string')continue;
  const shows=(Array.isArray(b.shows)?b.shows:[]).filter(s=>s&&isDate(s.d)&&isTime(s.t)&&ahead(s)).map(s=>({d:s.d,t:s.t,e:isTime(s.e)?s.e:'',f:F[s.f]?s.f:'STD',pv:!!s.pv,v:typeof s.v==='string'?s.v.slice(0,6):'',b:typeof s.b==='string'&&s.b.startsWith('https://s.pathe.nl/')?s.b:''}));
  const upcoming=!shows.length&&isDate(b.release)&&b.release>=today;
  if(!shows.length&&!upcoming)continue;
  list.push({id:b.id,title:b.title.slice(0,120),url:typeof b.url==='string'&&b.url.startsWith('https://www.pathe.nl/')?b.url:'',release:isDate(b.release)?b.release:'',runtime:+b.runtime||0,shows,upcoming,auto:!!b.auto,poster:typeof b.poster==='string'&&b.poster.startsWith('https://media.pathe.nl/')?b.poster:'',imdb:imdbOk(b.imdb)})}
 list.sort((a,b)=>(a.upcoming-b.upcoming)||((a.release||'9999').localeCompare(b.release||'9999'))||a.title.localeCompare(b.title));
 M=list;SH={};BYM={};VALID=new Set();
 for(const m of M){BYM[m.id]=[];
  for(const s of m.shows){const k=m.id+'|'+s.d+'|'+s.t.replace(':','');if(SH[k])continue;const o={...s,k,mid:m.id};SH[k]=o;BYM[m.id].push(o);VALID.add(k)}
  if(m.upcoming)VALID.add(m.id+'|in')}
 cur=hashId()||(M.some(m=>m.id===cur)?cur:(ordered()[0]||{}).id||null);
}
const hashId=()=>{const h=decodeURIComponent(location.hash.slice(1));return M.some(m=>m.id===h)?h:null};
const clean=p=>{const o={};if(p&&typeof p==='object'&&!Array.isArray(p))for(const [k,v] of Object.entries(p))if(v===1||v===2)o[k]=v;return o};
const live=p=>{const o={};for(const [k,v] of Object.entries(p))if(VALID.has(k)&&(v===1||(v===2&&SH[k])))o[k]=v;return o};
const voters=()=>{const list=votes.filter(d=>d.id!==uid).map(d=>({id:d.id,name:d.name,p:live(d.p)}));list.push({id:uid||'me',name:'You',p:live(mine),me:true});return list};
const nm=v=>v.me?'You':(v.name||'Someone');
const sLabel=s=>dlab(s.d)+' · '+s.t;
const fullFmt=s=>s.f==='STD'?s.v:fmtName(s.f)+(s.v?' ('+s.v+')':'');
const fmtPre=s=>fullFmt(s)?fullFmt(s)+' · ':'';

function tally(mid){const T={};
 for(const v of voters())for(const [k,sc] of Object.entries(v.p)){if(!k.startsWith(mid+'|'))continue;
  const e=T[k]||(T[k]={score:0,fav:[],can:[]});e.score+=sc;(sc===2?e.fav:e.can).push(nm(v))}
 return T}
function ranked(mid){const T=tally(mid);return (BYM[mid]||[]).filter(s=>T[s.k]).map(s=>({s,...T[s.k]})).sort((a,b)=>b.score-a.score||(b.fav.length+b.can.length)-(a.fav.length+a.can.length)||a.s.d.localeCompare(b.s.d)||a.s.t.localeCompare(b.s.t))}
function setStatus(txt){$('status').lastElementChild.textContent=txt}
const IDLE=['Your votes save as you tap','Stars save as you tap','Add your name to vote','Add your name to rate'];
const idleStatus=()=>IDLE[(myName?0:2)+(location.hash==='#rate'?1:0)];

/* ---------- rendering ---------- */
function renderMe(){
 const el=$('me');
 if(!configured){el.innerHTML='';return}
 if(myName&&!editingName){el.className='me';el.innerHTML=`<span>${isRate()?'Rating':'Voting'} as <strong>${esc(myName)}</strong></span><button class="lnk" type="button" id="nm-edit">Change</button>`;return}
 el.innerHTML=`<form id="nmf" class="me" autocomplete="off"><label for="nm">Your name</label><input id="nm" maxlength="40" required value="${esc(myName)}" placeholder="So friends know it’s you"><button class="btn" type="submit">${myName?'Save':isRate()?'Start rating':'Start voting'}</button></form>`;
}
/* Front page: films people picked (seeded or requested) or voted for, most voters first; without votes,
   requested films come first (newest request first). Then the POPULAR films Zwolle shows most in the
   coming week. Everything else is on the "All movies" page. */
const POPULAR=5;
const thisWeek=m=>m.shows.filter(s=>s.d<weekEnd).length;
/* requested films: movie id -> number of its newest request (poll.json says which film a request became) */
function requested(){const R={};for(const [rid,s] of Object.entries(reqStatus))if(s&&s.state==='added'&&typeof s.movie==='string')R[s.movie]=Math.max(R[s.movie]||0,+rid||1);return R}
const reqBy=id=>[...new Set(reqs.filter(r=>reqStatus[r.id]&&reqStatus[r.id].movie===id).map(r=>r.user_id===uid?'you':r.name))];
function ordered(){
 const n={};for(const v of voters())for(const k of Object.keys(v.p)){const id=k.split('|')[0];(n[id]||(n[id]=new Set())).add(v.id)}
 const pos=new Map(M.map((m,i)=>[m.id,i])),R=requested(),nv=m=>n[m.id]?n[m.id].size:0;
 const top=M.filter(m=>!m.auto||n[m.id]||R[m.id]).sort((a,b)=>(nv(b)-nv(a))||((R[b.id]||0)-(R[a.id]||0))||(pos.get(a.id)-pos.get(b.id)));
 for(const m of M)m.req=!!R[m.id];
 const pop=M.filter(m=>!top.includes(m)&&thisWeek(m)>0).sort((a,b)=>thisWeek(b)-thisWeek(a)||a.title.localeCompare(b.title)).slice(0,POPULAR);
 for(const m of M)m.top=top.includes(m);
 return [...top,...pop]}
const isAll=()=>location.hash==='#all';
const isRate=()=>location.hash==='#rate';
const reqLine=id=>{const by=reqBy(id);return by.length?'Requested by '+by.join(', '):'Requested'};
function renderLeaders(){
 $('leaders').innerHTML=ordered().filter(m=>m.top).map(m=>{
  if(m.upcoming){const T=tally(m.id);const n=T[m.id+'|in']?T[m.id+'|in'].can.length:0;
   return `<button class="ld" data-tab="${esc(m.id)}"><h3>${esc(m.title)}</h3><div class="lt">Out ${esc(longDate(m.release))}</div><div class="ls">${n?plural(n,'person')+' in':m.req?esc(reqLine(m.id)):'No showings yet'}</div></button>`}
  const r=ranked(m.id)[0];
  return `<button class="ld" data-tab="${esc(m.id)}"><h3>${esc(m.title)}</h3>`+(r?`<div class="lt">${esc(sLabel(r.s))}</div><div class="ls">${esc(fmtPre(r.s))}${plural(r.score,'point')} from ${plural(r.fav.length+r.can.length,'person')}</div>`:`<div class="lt">${m.release>today?'Out '+esc(longDate(m.release)):'No votes yet'}</div><div class="ls">${m.req?esc(reqLine(m.id)):plural(BYM[m.id].length,'showing')+' to choose from'}</div>`)+`</button>`}).join('')}
function renderTabs(){
 const list=ordered();
 const cm=M.find(m=>m.id===cur);if(cm&&!list.includes(cm))list.push(cm);  // opened from "All movies": keep its tab while selected
 $('tabs').innerHTML=list.map((m,i)=>`<button class="tab${i&&!m.top&&list[i-1].top?' sep':''}" role="tab" id="tab-${esc(m.id)}" data-tab="${esc(m.id)}" aria-selected="${m.id===cur}">${esc(m.title)}</button>`).join('');
 $('all-link').textContent=`All ${M.length} movies →`;
 const sel=tabsEl.querySelector('[aria-selected="true"]');
 if(sel){const l=sel.offsetLeft-tabsEl.offsetLeft,r=l+sel.offsetWidth;
  if(l<tabsEl.scrollLeft)tabsEl.scrollLeft=l-8;else if(r>tabsEl.scrollLeft+tabsEl.clientWidth)tabsEl.scrollLeft=r-tabsEl.clientWidth+8}
 updArrows()}
function renderAll(){
 const all=isAll();$('poll-view').hidden=all||isRate();$('all-view').hidden=!all;
 if(!all)return;
 const q=norm($('find').value);
 const list=[...M].sort((a,b)=>a.title.localeCompare(b.title)).filter(m=>!q||norm(m.title).includes(q));
 $('find-n').textContent=q?(list.length?list.length+(list.length===1?' match':' matches'):`No movie matching “${$('find').value.trim()}” at Pathé Zwolle. If it’s coming out, request it below.`):`${plural(M.length,'movie')}, A–Z`;
 $('all-list').innerHTML=list.map(m=>{
  const w=thisWeek(m),nx=m.shows[0],fm=[...new Set(m.shows.filter(s=>s.f!=='STD').map(s=>fmtName(s.f)))].slice(0,4).join(' · ');
  const line=m.upcoming?'Out '+longDate(m.release):(w?plural(w,'showing')+' this week':'Next: '+sLabel(nx));
  return `<button class="mc${m.top?' pk':''}" data-tab="${esc(m.id)}">${posterTag(m)}<span class="mt"><h3>${esc(m.title)}</h3><span class="meta">${esc(line)}</span>${fm?`<span class="fm">${esc(fm)}</span>`:''}</span></button>`}).join('')}
const tabsEl=$('tabs'),prevB=$('tabs-prev'),nextB=$('tabs-next');
function updArrows(){
 const over=tabsEl.scrollWidth>tabsEl.clientWidth+2;
 prevB.hidden=nextB.hidden=!over;
 prevB.disabled=tabsEl.scrollLeft<=2;
 nextB.disabled=tabsEl.scrollLeft+tabsEl.clientWidth>=tabsEl.scrollWidth-2}
prevB.addEventListener('click',()=>tabsEl.scrollBy({left:-tabsEl.clientWidth*0.7}));
nextB.addEventListener('click',()=>tabsEl.scrollBy({left:tabsEl.clientWidth*0.7}));
tabsEl.addEventListener('scroll',updArrows,{passive:true});
const tabsResize=new ResizeObserver(updArrows);tabsResize.observe(tabsEl);
function ticket(s,T,max){
 const st=mine[s.k]||0,e=T[s.k],sc=e?e.score:0;
 const who=e?[...e.fav.map(n=>'★ '+n),...e.can].join(', '):'';
 const cls=st===2?'fav':st===1?'can':'';
 const mark=st===2?'★ ':st===1?'✓ ':'';
 return `<button class="tk ${cls}" data-k="${esc(s.k)}" aria-pressed="${st>0}" title="${esc(who||'No votes yet')}" aria-label="${esc(sLabel(s)+', '+fmtPre(s).replace(' · ',', ')+plural(sc,'point')+(st===2?', your favourite':st===1?', you can make it':''))}">
  <span class="tm">${esc(s.t)}</span><span class="end">${s.e?'to '+esc(s.e):''}</span>
  ${fullFmt(s)?`<span class="fm" style="--c:var(${fmtVar(s.f)})"><span class="dot"></span>${esc(fullFmt(s))}</span>`:''}
  ${s.pv?'<span class="pv">Preview</span>':''}
  <span class="cnt">${mark}${sc||''}</span><i class="bar" style="width:${max?Math.round(sc/max*100):0}%"></i></button>`}
function metaLine(m){const bits=[];if(m.runtime)bits.push(Math.floor(m.runtime/60)+'h'+pad(m.runtime%60));
 if(m.release)bits.push((m.release>today?'out ':'released ')+longDate(m.release));
 const by=reqBy(m.id);
 if(by.length)bits.push('requested by '+by.join(', '));
 return bits.join(' · ')}
const dayF={};  // schedule: the date picked per movie ('' or missing = all dates)
function renderPanel(){
 const p=$('panel');
 if(!M.length){p.innerHTML=`<p class="empty">${loaded?'No movies in the poll yet. Request one below.':'Loading movies…'}</p>`;return}
 const m=M.find(x=>x.id===cur)||M[0];
 const head=`<div class="mh">${posterTag(m)}<div class="mhx"><h2>${esc(m.title)}</h2><span class="meta">${esc(metaLine(m))}${m.url||m.imdb?` · <span class="lks">${[m.url?`<a href="${esc(m.url)}" target="_blank" rel="noopener">pathe.nl</a>`:'',imdbLink(m.imdb)].filter(Boolean).join(' · ')}</span>`:''}</span></div></div>`;
 if(m.upcoming){const on=!!mine[m.id+'|in'];
  p.innerHTML=head+`<div class="soon"><h3>No showings yet</h3><p>Dutch release: ${esc(longDate(m.release))}. Showings appear here as soon as Pathé adds them.</p>
  <div class="btns"><button class="btn ${on?'on':''}" data-k="${esc(m.id)}|in" aria-pressed="${on}">${on?'✓ I’m in':'Count me in'}</button></div></div>`;return}
 const T=tally(m.id),max=Math.max(0,...Object.values(T).map(e=>e.score));
 const fs=[...new Set(BYM[m.id].map(s=>s.f))],fl=filt[m.id]||'';
 const chips=fs.length>1?`<div class="chips" aria-label="Filter by format"><button class="chip" data-f="" aria-pressed="${!fl}">All formats</button>${fs.map(f=>`<button class="chip" data-f="${esc(f)}" aria-pressed="${fl===f}"><span class="dot" style="--c:var(${fmtVar(f)})"></span>${esc(fmtName(f))}</button>`).join('')}</div>`:'';
 const shown=BYM[m.id].filter(s=>!fl||s.f===fl),dates=[...new Set(shown.map(s=>s.d))];
 /* date strip: one cell per day with showings (in the chosen format); a tap shows only that day, a second tap all days again */
 let dy=dayF[m.id]||'';if(dy&&!dates.includes(dy)){dy='';delete dayF[m.id]}
 const cell=d=>{const dt=dObj(d);return `<button class="dc" type="button" data-day="${d}" aria-pressed="${dy===d}" aria-label="${esc(wd(d)+' '+longDate(d))}"><small>${d===today?'Today':esc(wd(d))}</small><b>${dt.getDate()}</b><small>${MON[dt.getMonth()]}</small></button>`};
 const strip=dates.length>2?`<div class="dstrip" role="group" aria-label="Pick a date"><button class="dc" type="button" data-day="" aria-pressed="${!dy}"><b>All</b><small>dates</small></button>${dates.map(cell).join('')}</div>`:'';
 const days=dates.filter(d=>!dy||d===dy).map(d=>{const list=shown.filter(s=>s.d===d);
  const dt=dObj(d);return `<div class="day"><div><div class="dd">${dt.getDate()}</div><div class="dw">${esc(wd(d))} ${MON[dt.getMonth()]}</div></div><div class="tks">${list.map(s=>ticket(s,T,max)).join('')}</div></div>`}).join('');
 const old=p.dataset.m===m.id&&p.querySelector('.dstrip'),x=old?old.scrollLeft:0;p.dataset.m=m.id;
 p.innerHTML=head+strip+chips+(days||'<p class="empty">No showings in this format.</p>');
 const st=p.querySelector('.dstrip'),on=st&&st.querySelector('[aria-pressed="true"]');
 if(st){st.scrollLeft=x;const l=on.offsetLeft-st.offsetLeft,r=l+on.offsetWidth;  // keep the strip where it was, with the picked date in view
  if(l<st.scrollLeft)st.scrollLeft=l-8;else if(r>st.scrollLeft+st.clientWidth)st.scrollLeft=r-st.clientWidth+8}}
function renderSide(){
 const el=$('side'),m=M.find(x=>x.id===cur);
 if(!m){el.innerHTML='';return}
 const vs=voters(),people=vs.filter(v=>Object.keys(v.p).some(k=>k.startsWith(m.id+'|')));
 let html='';
 if(!m.upcoming){const r=ranked(m.id).slice(0,3);
  html+=`<div class="box"><h3>Top showings</h3>${r.length?r.map(x=>`<div class="row"><span class="rn">${esc(sLabel(x.s))}</span><span class="rv">${plural(x.score,'pt')}</span><span class="rs">${esc(fmtPre(x.s))}${esc([...x.fav.map(n=>'★ '+n),...x.can].join(', '))}${x.s.b?` · <a href="${esc(x.s.b)}" target="_blank" rel="noopener">Book</a>`:''}</span></div>`).join(''):'<p class="empty">No votes yet. Be the first!</p>'}</div>`}
 html+=`<div class="box"><h3>Who’s voted (${people.length})</h3>${people.length?people.map(v=>{const ks=Object.keys(v.p).filter(k=>k.startsWith(m.id+'|'));
  const fav=ks.find(k=>v.p[k]===2);const note=m.upcoming?'In':(plural(ks.length,'showing')+(fav?' · ★ '+sLabel(SH[fav]):''));
  return `<div class="row"><span class="rn">${esc(nm(v))}</span><span class="rs">${esc(note)}</span></div>`}).join(''):'<p class="empty">No one yet.</p>'}</div>`;
 html+=`<div class="box"><h3>My votes</h3><div class="btns"><button class="btn" id="clear">Clear my votes here</button><button class="btn" id="copy">Copy all my votes</button></div>${outText?`<pre>${esc(outText)}</pre>`:''}</div>`;
 el.innerHTML=html}
/* ---------- Rate page: the films in poll.json's "rated" list (kept by the organiser's PC, so films
   stay after their showings end), plus any film RATE_VOTERS different people have voted on, plus
   anything already rated ---------- */
const RATE_VOTERS=2;  // same number as MIN_VOTERS in scripts/update.py
function rateList(){
 const L=new Map();
 for(const r of RATED)L.set(r.id,{...r});
 const n={},count=p=>{for(const id of new Set(Object.keys(p).map(k=>k.split('|')[0])))n[id]=(n[id]||0)+1};
 for(const v of votes)if(v.id!==uid)count(v.p);count(mine);  // people per movie, counting your own unsaved taps
 for(const [id,c] of Object.entries(n)){if(c<RATE_VOTERS||L.has(id))continue;const m=M.find(x=>x.id===id);if(m)L.set(id,{id,title:m.title,url:m.url,poster:m.poster,imdb:m.imdb})}
 for(const r of ratings)if(!L.has(r.movie)&&r.title){const m=M.find(x=>x.id===r.movie);L.set(r.movie,{id:r.movie,title:r.title,url:m?m.url:'',poster:m?m.poster:'',imdb:m?m.imdb:''})}
 return [...L.values()].sort((a,b)=>a.title.localeCompare(b.title))}
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const myRating=id=>uid?ratings.find(r=>r.uid===uid&&r.movie===id):null;
/* Rate page controls: which movies to show (rateShow) and in what order (rateSort, remembered per browser).
   The order is worked out when the page opens or a control changes and is then kept (rateOrder), so a card
   doesn't jump or vanish while you are rating it; a movie that turns up later is added at the end. */
const SORTS=['az','high','low','most','new'];
let rateShow='all',rateSort='az',rateOrder=null,rateReady=false;
try{const s=localStorage.getItem('poll-rate-sort');if(SORTS.includes(s))rateSort=s}catch(e){}
function rateSorted(list){
 const S={};for(const f of list)S[f.id]={n:0,t:0,at:0};
 for(const r of ratings){const s=S[r.movie];if(s){s.n++;s.t+=r.stars;if(r.at>s.at)s.at=r.at}}
 const n=f=>S[f.id].n,avg=f=>S[f.id].t/S[f.id].n,az=(a,b)=>a.title.localeCompare(b.title);
 const rated=dir=>(a,b)=>!n(a)-!n(b)||(n(a)?dir*(avg(b)-avg(a))||n(b)-n(a):0)||az(a,b);  // unrated movies last either way
 const by={az,high:rated(1),low:rated(-1),most:(a,b)=>n(b)-n(a)||az(a,b),new:(a,b)=>S[b.id].at-S[a.id].at||az(a,b)};
 return [...list].sort(by[rateSort])}
function setRateSort(v){if(!SORTS.includes(v))return;rateSort=v;rateOrder=null;try{localStorage.setItem('poll-rate-sort',v)}catch(e){}renderRate()}
function rateCard(f){
 const rs=ratings.filter(r=>r.movie===f.id).sort((a,b)=>b.stars-a.stars||b.at-a.at),me=myRating(f.id);
 const avg=rs.length?rs.reduce((t,r)=>t+r.stars,0)/rs.length:0,my=me?me.stars:null;
 const note=drafts[f.id]!=null?drafts[f.id]:(me?me.note:''),id=esc(f.id);
 const pic=posterTag(f);
 const stars=`<button class="rz" type="button" data-rate="${id}" data-s="0" aria-pressed="${my===0}" aria-label="0 stars">0</button><span class="sbs">${[1,2,3,4,5].map(i=>`<button class="sb${my!=null&&i<=my?' on':''}" type="button" data-rate="${id}" data-s="${i}" aria-pressed="${my===i}" aria-label="${plural(i,'star')}">★</button>`).join('')}</span><span class="lbl">${my==null?'':my+' / 5'}</span>`;
 return `<article class="rc" aria-label="${esc(f.title)}">${pic}<div>
  <h3>${f.url?`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a>`:esc(f.title)}</h3>
  <div class="avg">${rs.length?`<b>★ ${avg.toFixed(1)}</b> average from ${plural(rs.length,'rating')}`:'No ratings yet'}${f.imdb?' · '+imdbLink(f.imdb):''}</div>
  <div class="rme"><div class="stars" role="group" aria-label="Your rating for ${esc(f.title)}">${stars}</div>
   <textarea id="rn-${id}" data-note="${id}" maxlength="300" rows="2" aria-label="Your review of ${esc(f.title)} (optional)" placeholder="What did you think? (optional)">${esc(note)}</textarea>
   <div class="rbtns"><button class="btn" type="button" data-savenote="${id}">Save review</button>${me?`<button class="lnk" type="button" data-unrate="${id}">Remove my rating</button>`:''}<span class="rmsg" role="status">${esc(rateMsg[f.id]||'')}</span></div></div></div>
  ${rs.length?`<div class="revs">${rs.map(r=>`<div class="rvw"><div class="who"><span>${esc(r.name||'Someone')}${r===me?' (you)':''}</span><span class="gold" aria-label="${plural(r.stars,'star')}">${starTxt(r.stars)}</span></div>${r.note?`<p>“${esc(r.note)}”</p>`:''}</div>`).join('')}</div>`:''}
 </article>`}
function renderRate(){
 const on=isRate();$('rate-view').hidden=!on;
 /* the Rate page has its own header: no poll intro, leader cards or request form */
 document.body.classList.toggle('rating',on);$('hero-poll').hidden=on;$('hero-rate').hidden=!on;
 for(const [id,act] of [['nav-poll',!on],['nav-rate',on]]){if(act)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current')}
 document.title=on?'Rate the movies · Movie Night Poll':'Movie Night Poll';
 if(!on)return;
 const ae=document.activeElement,keep=ae&&ae.id&&ae.closest&&ae.closest('#rate-list')?ae.id:null,sel=keep&&ae.tagName==='TEXTAREA'?[ae.selectionStart,ae.selectionEnd]:null;
 const all=rateList(),byId=new Map(all.map(f=>[f.id,f])),done=new Set(uid?ratings.filter(r=>r.uid===uid&&byId.has(r.movie)).map(r=>r.movie):[]);
 const pass=f=>rateShow==='all'||(rateShow==='done')===done.has(f.id);
 if(!rateOrder||!rateReady)rateOrder=rateSorted(all.filter(pass)).map(f=>f.id);
 else rateOrder=[...rateOrder.filter(id=>byId.has(id)),...all.filter(f=>pass(f)&&!rateOrder.includes(f.id)).map(f=>f.id)];
 const list=rateOrder.map(id=>byId.get(id)),count={all:all.length,todo:all.length-done.size,done:done.size};
 $('rate-bar').hidden=all.length<2;
 for(const b of $('rate-show').children){b.setAttribute('aria-pressed',b.dataset.show===rateShow);b.lastElementChild.textContent=count[b.dataset.show]}
 if($('rate-sort').value!==rateSort)$('rate-sort').value=rateSort;
 $('rate-list').innerHTML=list.length?list.map(rateCard).join(''):`<p class="empty">${!all.length?'No movies to rate yet.':rateShow==='todo'?'You’ve rated them all.':'You haven’t rated anything yet.'}</p>`;
 if(keep){const el=document.getElementById(keep);if(el){el.focus({preventScroll:true});if(sel)el.setSelectionRange(sel[0],sel[1])}}}
async function saveRating(id,stars){
 if(!sb){rateMsg[id]='Ratings aren’t set up yet';renderRate();return}
 if(!myName){askName();return}
 const f=rateList().find(x=>x.id===id);if(!f)return;
 const me=myRating(id);if(stars==null)stars=me?me.stars:null;
 if(stars==null){rateMsg[id]='Pick 0 to 5 stars first';renderRate();return}
 const note=(drafts[id]!=null?drafts[id]:(me?me.note:'')).trim().slice(0,300);
 rateMsg[id]='Saving…';renderRate();
 try{await ensureUser();
  const {error}=await sb.from('ratings').upsert({user_id:uid,movie:id,title:f.title,name:myName,stars,note:note||null},{onConflict:'user_id,movie'});
  if(error)throw error;
  ratings=ratings.filter(r=>!(r.uid===uid&&r.movie===id));ratings.push({uid,movie:id,title:f.title,name:myName,stars,note,at:Date.now()});
  delete drafts[id];rateMsg[id]='Saved'}
 catch(e){console.warn(e);rateMsg[id]='Couldn’t save, try again'}
 renderRate()}
async function removeRating(id){
 try{const {error}=await sb.from('ratings').delete().eq('user_id',uid).eq('movie',id);if(error)throw error;
  ratings=ratings.filter(r=>!(r.uid===uid&&r.movie===id));delete drafts[id];rateMsg[id]='Removed'}
 catch(e){console.warn(e);rateMsg[id]='Couldn’t remove it, try again'}
 renderRate()}
function renderReqs(){
 $('rq-upd').textContent=updated?'Showings last checked '+updated:'';
 const el=$('rq-list');
 if(!reqs.length){el.innerHTML='<p class="empty">No requests yet.</p>';return}
 el.innerHTML=reqs.slice(0,30).map(r=>{const s=reqStatus[r.id]||{};const mv=s.movie&&M.find(m=>m.id===s.movie);
  const txt=s.state==='added'?(mv?'Added: see the “'+mv.title+'” tab':'Found on Pathé, but no showings or release date yet'):s.state==='notfound'||s.state==='ended'?(typeof s.note==='string'?s.note:'Not found on Pathé yet'):(Date.now()-r.at<30*60*1000?'Being looked up on Pathé…':'Waiting for the next check');
  const mineR=r.user_id===uid;
  return `<div class="rq"><b>${esc(r.title)}</b><span class="st ${s.state==='added'&&mv?'ok':''}">${esc(mineR?'You':r.name)} · ${esc(txt)}</span>${mineR?`<button class="x" data-rm="${esc(String(r.id))}" aria-label="Remove request ${esc(r.title)}">Remove</button>`:''}</div>`}).join('')}
function render(){renderMe();renderAllButMe()}
function renderAllButMe(){renderAll();renderRate();renderLeaders();renderTabs();renderPanel();renderSide();renderReqs()}

/* ---------- identity: anonymous Supabase user + typed name ---------- */
async function ensureUser(){
 if(!sb)throw new Error('offline');
 if(uid)return uid;
 const {data:{session}}=await sb.auth.getSession();
 if(session){uid=session.user.id;return uid}
 const {data,error}=await sb.auth.signInAnonymously();
 if(error)throw error;
 uid=data.user.id;return uid}
function askName(){editingName=true;renderMe();const el=$('me');el.classList.add('ask');const i=$('nm');if(i){i.focus();i.scrollIntoView({block:'center',behavior:'smooth'})}setStatus(idleStatus())}

/* ---------- votes ---------- */
function toggle(k){
 if(!VALID.has(k))return;
 if(!sb){setStatus('Voting isn’t set up yet');return}
 if(!myName){askName();return}
 if(!SH[k]){if(mine[k])delete mine[k];else mine[k]=1}
 else{const mid=SH[k].mid,v=mine[k]||0,nv=(v+1)%3;
  if(nv===2)for(const x of Object.keys(mine))if(x.startsWith(mid+'|')&&mine[x]===2)mine[x]=1;
  if(nv)mine[k]=nv;else delete mine[k]}
 renderAllButMe();queueSave()}
function queueSave(){dirty=true;setStatus('Saving…');clearTimeout(timer);timer=setTimeout(flush,600)}
async function flush(){
 if(saving)return;saving=true;dirty=false;
 const picks={};for(const [k,v] of Object.entries(mine))if(VALID.has(k))picks[k]=v;
 try{await ensureUser();
  const {error}=await sb.from('votes').upsert({id:uid,name:myName,picks});
  if(error)throw error;setStatus('Saved')}
 catch(e){console.warn(e);setStatus('Couldn’t save, tap again to retry')}
 saving=false;if(dirty)flush()}
function copyPicks(){
 const lines=[];for(const m of M){const ks=Object.keys(mine).filter(k=>k.startsWith(m.id+'|')&&VALID.has(k));if(!ks.length)continue;
  if(m.upcoming){lines.push(m.title+': I’m in');continue}
  const ss=ks.map(k=>SH[k]).sort((a,b)=>(mine[b.k]-mine[a.k])||a.d.localeCompare(b.d)||a.t.localeCompare(b.t));
  lines.push(m.title+': '+ss.map(s=>(mine[s.k]===2?'★ ':'')+sLabel(s)+(fullFmt(s)?' ('+fullFmt(s)+')':'')).join('; '))}
 outText=lines.length?lines.join('\n'):'No votes yet.';
 try{navigator.clipboard.writeText(outText).then(()=>{setStatus('Copied your votes');renderSide()},()=>renderSide())}catch(e){renderSide()}}

/* ---------- loading shared data ---------- */
async function loadVotes(){
 const {data,error}=await sb.from('votes').select('id,name,picks').limit(1000);
 if(error)throw error;
 votes=(data||[]).map(r=>({id:r.id,name:typeof r.name==='string'?r.name.slice(0,40):'',p:clean(r.picks)}));
 const own=uid&&votes.find(v=>v.id===uid);
 if(own&&!dirty&&!saving){mine={...own.p};if(own.name&&!myName){myName=own.name;renderMe()}}}
async function loadRatings(){
 const {data,error}=await sb.from('ratings').select('user_id,movie,title,name,stars,note,updated_at').limit(5000);
 if(error)throw error;
 ratings=(data||[]).filter(r=>typeof r.movie==='string'&&Number.isInteger(r.stars)&&r.stars>=0&&r.stars<=5).map(r=>({uid:r.user_id,movie:r.movie,title:String(r.title||'').slice(0,120),name:String(r.name||'').slice(0,40),stars:r.stars,note:typeof r.note==='string'?r.note.slice(0,300):'',at:Date.parse(r.updated_at)||0}))}
async function loadReqs(){
 const {data,error}=await sb.from('requests').select('id,user_id,name,title,url,created_at').order('created_at',{ascending:false}).limit(100);
 if(error)throw error;
 reqs=(data||[]).filter(r=>typeof r.title==='string').map(r=>({id:r.id,user_id:r.user_id,name:typeof r.name==='string'?r.name.slice(0,40):'',title:r.title.slice(0,120),at:Date.parse(r.created_at)||0}))}

/* ---------- poll.json: the movie list the GitHub workflow writes ---------- */
async function loadPoll(fresh){
 const stamp=fresh?String(Date.now()):new Date().toISOString().slice(0,13);
 const r=await fetch('data/poll.json?v='+stamp,{cache:'no-cache'});
 if(!r.ok)throw new Error('HTTP '+r.status);
 const d=await r.json();
 updated=typeof d.updated==='string'?d.updated:'';
 reqStatus=d.requests&&typeof d.requests==='object'?d.requests:{};
 RATED=(Array.isArray(d.rated)?d.rated:[]).filter(r=>r&&typeof r.id==='string'&&typeof r.title==='string').map(r=>({id:r.id,title:r.title.slice(0,120),url:typeof r.url==='string'&&r.url.startsWith('https://www.pathe.nl/')?r.url:'',poster:typeof r.poster==='string'&&r.poster.startsWith('https://media.pathe.nl/')?r.poster:'',imdb:imdbOk(r.imdb)}));
 setMovies(d.movies)}
/* showings drop off the page once they have started, also on a page that is left open (overnight included) */
setInterval(()=>{const day=today;clock();
 if(today!==day||M.some(m=>m.shows.some(s=>!ahead(s)))){setMovies(RAW);renderAllButMe()}},30000);
/* after a request, re-read poll.json until the organiser's PC has handled it (usually within 2 minutes) */
let watchT=null;
function watchRequest(id){
 clearTimeout(watchT);const until=Date.now()+30*60*1000;
 const tick=async()=>{
  try{await loadPoll(true);renderAllButMe()}catch(e){}
  const s=reqStatus[id];
  if(s){const mv=s.movie&&M.find(m=>m.id===s.movie);
   $('rq-msg').textContent=s.state==='added'&&mv?'“'+mv.title+'” has been added. Go vote!':(typeof s.note==='string'?s.note:'Checked: not on Pathé yet.');return}
  if(Date.now()<until)watchT=setTimeout(tick,15000);
  else $('rq-msg').textContent='Not looked up yet. It will show up after the next check.'};
 watchT=setTimeout(tick,30000)}
let reloadT={};
function reloadSoon(what){clearTimeout(reloadT[what]);reloadT[what]=setTimeout(async()=>{try{await(what==='votes'?loadVotes():what==='ratings'?loadRatings():loadReqs());renderAllButMe();if(what==='reqs')watchPending()}catch(e){console.warn(e)}},300)}
/* someone else requested a movie: re-read poll.json on every open page until it's been handled */
let pendT=null;
function watchPending(){
 if(pendT)return;const until=Date.now()+10*60*1000;
 const tick=async()=>{pendT=null;
  if(!reqs.some(r=>!reqStatus[r.id]))return;
  try{await loadPoll(true);renderAllButMe()}catch(e){}
  if(reqs.some(r=>!reqStatus[r.id])&&Date.now()<until)pendT=setTimeout(tick,20000)};
 pendT=setTimeout(tick,20000)}

/* ---------- events ---------- */
document.addEventListener('submit',async e=>{
 if(e.target.id==='nmf'){e.preventDefault();const v=$('nm').value.trim().slice(0,40);if(!v)return;
  myName=v;editingName=false;try{localStorage.setItem('poll-name',v)}catch(x){}
  render();setStatus('Hi '+v+(isRate()?'! You can rate now':'! You can vote now'));
  if(uid&&votes.some(x=>x.id===uid))queueSave();
  if(uid&&ratings.some(r=>r.uid===uid&&r.name!==v)){for(const r of ratings)if(r.uid===uid)r.name=v;renderRate();sb.from('ratings').update({name:v}).eq('user_id',uid).then(({error})=>{if(error)console.warn(error)})}
  return}
 if(e.target.id!=='rqf')return;
 e.preventDefault();const msg=$('rq-msg');
 const title=$('rq-title').value.trim(),url=$('rq-url').value.trim();
 if(!title){msg.textContent='Add a title first.';return}
 if(url&&!/^https:\/\/(www\.)?pathe\.nl\//.test(url)){msg.textContent='Use a pathe.nl movie link, or leave it empty.';return}
 const dup=M.find(m=>norm(m.title)===norm(title));
 if(dup){msg.textContent='“'+dup.title+'” is already in the poll.';cur=dup.id;location.hash=dup.id;render();return}
 if(!sb){msg.textContent='Requests aren’t set up yet.';return}
 if(!myName){msg.textContent='Add your name at the top first.';askName();return}
 if(reqs.some(r=>r.user_id===uid&&norm(r.title)===norm(title))){msg.textContent='You already requested that one.';return}
 msg.textContent='Sending…';
 try{await ensureUser();
  const {data,error}=await sb.from('requests').insert({title:title.slice(0,120),url:url.slice(0,300)||null,name:myName}).select('id').single();
  if(error)throw error;
  msg.textContent='Requested! It shows up by itself once it’s found.';
  e.target.reset();await loadReqs();renderAllButMe();if(data&&data.id!=null)watchRequest(String(data.id))}
 catch(err){msg.textContent=/10 open requests|full/.test(err&&err.message||'')?err.message+'.':'Couldn’t send the request, try again.'}});

document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-k],[data-tab],[data-f],[data-day],[data-rm],[data-rate],[data-savenote],[data-unrate],[data-show],[data-back],#clear,#copy,#nm-edit');if(!t)return;
 if(t.dataset.rate){saveRating(t.dataset.rate,+t.dataset.s);return}
 if(t.dataset.savenote){saveRating(t.dataset.savenote,null);return}
 if(t.dataset.unrate){removeRating(t.dataset.unrate);return}
 if(t.dataset.show){rateShow=t.dataset.show;rateOrder=null;renderRate();return}
 if(t.dataset.back!==undefined){e.preventDefault();location.hash=cur||'';if(t.id==='nav-poll')window.scrollTo({top:0});return}
 if(t.id==='nm-edit'){editingName=true;renderMe();$('nm').focus();return}
 if(t.dataset.k){toggle(t.dataset.k);return}
 if(t.dataset.tab){cur=t.dataset.tab;location.hash=cur;renderAllButMe();if(t.classList.contains('ld')||t.classList.contains('mc'))$('tabs').scrollIntoView({behavior:'smooth',block:'start'});return}
 if(t.dataset.f!==undefined){filt[cur]=t.dataset.f;renderPanel();return}
 if(t.dataset.day!==undefined){dayF[cur]=dayF[cur]===t.dataset.day?'':t.dataset.day;renderPanel();return}
 if(t.dataset.rm){try{const {error}=await sb.from('requests').delete().eq('id',t.dataset.rm);if(error)throw error;await loadReqs();renderAllButMe()}catch(err){$('rq-msg').textContent='Couldn’t remove it, try again.'}return}
 if(t.id==='clear'){if(!myName){askName();return}for(const k of Object.keys(mine))if(k.startsWith(cur+'|'))delete mine[k];renderAllButMe();queueSave();return}
 if(t.id==='copy')copyPicks()});
document.addEventListener('keydown',e=>{if(!e.target.classList||!e.target.classList.contains('tab'))return;
 const ids=[...$('tabs').querySelectorAll('.tab')].map(b=>b.dataset.tab),i=ids.indexOf(cur);let j=null;if(e.key==='ArrowRight')j=(i+1)%ids.length;if(e.key==='ArrowLeft')j=(i-1+ids.length)%ids.length;
 if(j!==null){cur=ids[j];location.hash=cur;renderAllButMe();$('tab-'+cur).focus()}});
$('find').addEventListener('input',renderAll);
$('find').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.target.value='';renderAll();return}
 if(e.key!=='Enter')return;e.preventDefault();
 const first=$('all-list').querySelector('.mc');if(first)first.click()});
$('rate-sort').addEventListener('change',e=>setRateSort(e.target.value));
/* a poster that fails to load makes way for the film's initial (load errors don't bubble, hence the capture) */
document.addEventListener('error',e=>{const i=e.target;if(!i.classList||!i.classList.contains('ph')||i.tagName!=='IMG')return;
 noPoster.add(i.getAttribute('src'));const s=document.createElement('span');s.className='ph';s.setAttribute('aria-hidden','true');s.textContent=i.dataset.l||'';i.replaceWith(s)},true);
document.addEventListener('input',e=>{const id=e.target.dataset&&e.target.dataset.note;if(id){drafts[id]=e.target.value;if(rateMsg[id]){rateMsg[id]='';const m=e.target.parentNode.querySelector('.rmsg');if(m)m.textContent=''}}});
window.addEventListener('hashchange',()=>{const h=hashId();if(h&&h!==cur)cur=h;rateOrder=null;renderAllButMe();
 if(isAll()){window.scrollTo({top:$('all-view').getBoundingClientRect().top+scrollY-12});$('find').focus({preventScroll:true})}
 if(isRate())window.scrollTo({top:0});
 if(IDLE.includes($('status').lastElementChild.textContent))setStatus(idleStatus());
 const ni=$('nm');if(!ni||(document.activeElement!==ni&&ni.value===myName))renderMe()});

/* ---------- boot ---------- */
render();
(async()=>{
 try{await loadPoll(false);loaded=true}
 catch(e){console.warn(e);loaded=true;setStatus('Couldn’t load the movies')}
 if(!sb){rateReady=true;render();setStatus(configured?'':'Voting isn’t set up yet: showings only');return}
 try{const {data:{session}}=await sb.auth.getSession();if(session)uid=session.user.id}catch(e){}
 try{await Promise.all([loadVotes(),loadReqs()]);
  setStatus(idleStatus())}
 catch(e){console.warn(e);setStatus('Couldn’t load the votes')}
 try{await loadRatings()}catch(e){console.warn(e)}
 rateReady=true;render();
 sb.channel('poll')
  .on('postgres_changes',{event:'*',schema:'public',table:'votes'},()=>reloadSoon('votes'))
  .on('postgres_changes',{event:'*',schema:'public',table:'requests'},()=>reloadSoon('reqs'))
  .on('postgres_changes',{event:'*',schema:'public',table:'ratings'},()=>reloadSoon('ratings'))
  .subscribe();
})();
}
