{
const F={'4D3':['4DX 3D','--c4'],'4DX':['4DX','--c4'],'DA':['Dolby Atmos','--cA'],'3DA':['3D Dolby Atmos','--c3'],'3D':['3D','--c3'],'STD':['Standard','--cS'],'MAR':['Marathon','--cM'],'IMAX':['IMAX','--cI'],'IMAX3D':['IMAX 3D','--cI'],'SCX':['ScreenX','--cI']};
/* ---------- language: English or Dutch, chosen with the EN/NL switch in the top bar and remembered per
   browser. t('key') gives a text in the current language; fixed text in index.html carries a data-t
   attribute (data-th = may hold markup, data-tp = placeholder, data-ta = aria-label). ---------- */
const LANGS=['en','nl'];
let lang='en';
try{const l=localStorage.getItem('poll-lang');if(LANGS.includes(l))lang=l}catch(e){}
const MONS={en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],nl:['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec']};
const WDS={en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],nl:['zo','ma','di','wo','do','vr','za']};
const NOUN={en:{point:['point','points'],person:['person','people'],showing:['showing','showings'],pt:['pt','pts'],movie:['movie','movies'],star:['star','stars'],rating:['rating','ratings'],match:['match','matches']},
 nl:{point:['punt','punten'],person:['persoon','personen'],showing:['voorstelling','voorstellingen'],pt:['pt','pt'],movie:['film','films'],star:['ster','sterren'],rating:['beoordeling','beoordelingen'],match:['resultaat','resultaten']}};
/* texts the organiser's PC and the database write in English */
const NOTE_NL={'Not on pathe.nl yet; checked again every hour':'Nog niet op pathe.nl; wordt elk uur opnieuw gecontroleerd','Found on Pathé, but no showings at Zwolle':'Gevonden bij Pathé, maar geen voorstellingen in Zwolle','You already have 10 open requests.':'Je hebt al 10 openstaande aanvragen.','The request list is full.':'De aanvraaglijst is vol.'};
const TX={en:{
 navVote:'Vote',navRate:'★ Rate movies',aPages:'Pages',aLang:'Language',
 h1:'Movie night at Pathé Zwolle',lede:'Tap the showings you can make. Tap again for your favourite ★.',h1Rate:'Rate the movies',
 loading:'Loading…',aLeft:'Scroll movies left',aRight:'Scroll movies right',aMovies:'Movies',
 allH:'All movies at Pathé Zwolle',back:'← Back to the poll',search:'Search movies',
 aToRate:'Movies to rate',aShow:'Show',fAll:'All',fTodo:'To rate',fDone:'Rated by me',
 sort:'Sort',sAz:'A–Z',sHigh:'Highest rated',sLow:'Lowest rated',sMost:'Most ratings',sNew:'Recently rated',
 rqH:'Request a movie that’s coming out',rqP:'It’s looked up on pathe.nl and usually added within a few minutes.',
 rqTitle:'Movie title',rqLink:'Pathé link <span>(optional, helps find the right movie)</span>',rqBtn:'Request movie',rqs:'Requests',
 foot1:'Showings come from pathe.nl and can change, so check Pathé before booking. This is a private group poll, not a Pathé site.',
 foot2:'Everyone with the link sees your name, votes, requests and ratings. Your votes are tied to this browser, so use the same device to change them.',
 titlePoll:'Movie Night Poll',titleRate:'Rate the movies · Movie Night Poll',
 std:'Standard',hr:'h',dec:x=>x,You:'You',someone:'Someone',youP:' (you)',
 idle0:'Your votes save as you tap',idle1:'Stars save as you tap',idle2:'Add your name to vote',idle3:'Add your name to rate',
 votingAs:'Voting as',ratingAs:'Rating as',change:'Change',yourName:'Your name',namePh:'So friends know it’s you',save:'Save',startVoting:'Start voting',startRating:'Start rating',
 out:d=>'Out '+d,special:'Special request',specialLc:'special request',nIn:n=>plural(n,'person')+' in',noShowings:'No showings yet',
 pointsFrom:(sc,n)=>plural(sc,'point')+' from '+plural(n,'person'),noVotes:'No votes yet',toChoose:n=>plural(n,'showing')+' to choose from',
 allN:n=>`All ${n} movies →`,noMatch:q=>`No movie matching “${q}” at Pathé Zwolle. If it’s coming out, request it below.`,
 thisWeek:n=>plural(n,'showing')+' this week',next:x=>'Next: '+x,
 aCant:n=>`, ${n} can’t make it`,aNo:', you can’t make it',aFav:', your favourite',aCan:', you can make it',to:e=>'to '+e,preview:'Preview',
 mOut:d=>'out '+d,mSince:d=>'released '+d,
 emptyPoll:'No movies in the poll yet. Request one below.',loadingMovies:'Loading movies…',
 soonP:d=>`Dutch release: ${d}. Showings appear here as soon as Pathé adds them.`,imIn:'✓ I’m in',countMe:'Count me in',
 aFilter:'Filter by format',allFormats:'All formats',today:'Today',aDate:'Pick a date',all:'All',dates:'dates',noFmt:'No showings in this format.',
 aMode:'What a tap marks',modeCan:'✓ I can',modeCant:'✗ I can’t',
 topShowings:'Top showings',book:'Book',beFirst:'No votes yet. Be the first!',whoVoted:n=>`Who’s voted (${n})`,inWord:'In',noOne:'No one yet.',
 myVotes:'My votes',clearHere:'Clear my votes here',copyAll:'Copy all my votes',
 avgFrom:n=>'average from '+plural(n,'rating'),noRatings:'No ratings yet',aYourRating:x=>'Your rating for '+x,aYourReview:x=>`Your review of ${x} (optional)`,
 reviewPh:'What did you think? (optional)',saveReview:'Save review',removeRating:'Remove my rating',
 rateNone:'No movies to rate yet.',rateAllDone:'You’ve rated them all.',rateNoneMine:'You haven’t rated anything yet.',
 rNoSetup:'Ratings aren’t set up yet',rPick:'Pick 0 to 5 stars first',saving:'Saving…',saved:'Saved',rFail:'Couldn’t save, try again',removed:'Removed',rmFail:'Couldn’t remove it, try again',
 checked:u=>'Showings last checked '+u,noReqs:'No requests yet.',rqAdded:x=>`Added: see the “${x}” tab`,rqFoundNo:'Found on Pathé, but no showings or release date yet',
 rqNotFound:'Not found on Pathé yet',rqLooking:'Being looked up on Pathé…',rqWaiting:'Waiting for the next check',aRmReq:x=>'Remove request '+x,remove:'Remove',note:x=>x,
 sNoSetup:'Voting isn’t set up yet',sFail:'Couldn’t save, tap again to retry',copied:'Copied your votes',cpIn:'I’m in',cpNone:'No votes yet.',cpCant:'can’t make:',
 msgAdded:x=>`“${x}” has been added. Go vote!`,msgChecked:'Checked: not on Pathé yet.',msgLater:'Not looked up yet. It will show up after the next check.',
 hiVote:v=>`Hi ${v}! You can vote now`,hiRate:v=>`Hi ${v}! You can rate now`,
 mTitle:'Add a title first.',mLink:'Use a pathe.nl movie link, or leave it empty.',mDup:x=>`“${x}” is already in the poll.`,mNoSetup:'Requests aren’t set up yet.',
 mName:'Add your name at the top first.',mAlready:'You already requested that one.',sending:'Sending…',mDone:'Requested! It shows up by itself once it’s found.',
 mFail:'Couldn’t send the request, try again.',mRmFail:'Couldn’t remove it, try again.',
 seatsH1:'Pick your seats',titleSeats:'Pick your seats · Movie Night Poll',
 seatsIntro:'Five quick rounds. Tap where the two of you would sit. Those seats then sell out and you tap the next best.',
 seatsStart:'Start',seatsAgain:'Play again',seatsRound:(n,m)=>`Round ${n} of ${m}`,seatsFirst:'Empty hall. Tap your perfect seats.',seatsNext:'Sold out around there. Tap the next best.',
 screen:'Screen',seatsYours:'Your spot',seatsOthers:'Others',seatsGroup:'Together',seatsMatch:n=>n+'% match',seatsBox:'Seats',seatsCta:'Pick your seats',seatsOpen:'See seats',
 sC:'centre',sL:'left of centre',sLL:'far left',sR:'right of centre',sRR:'far right',dFront:'front rows',dMid:'middle rows',dBackish:'near the back',dBack:'back rows',
 aSeat:(r,s)=>`Row ${r}, seat ${s}`,aTaken:', taken',aHall:'Cinema hall',
 loadMoviesFail:'Couldn’t load the movies',showOnly:'Voting isn’t set up yet: showings only',loadVotesFail:'Couldn’t load the votes'},
nl:{
 navVote:'Stemmen',navRate:'★ Beoordelen',aPages:'Pagina’s',aLang:'Taal',
 h1:'Filmavond bij Pathé Zwolle',lede:'Tik de voorstellingen aan waarop je kunt. Tik nog een keer voor je favoriet ★.',h1Rate:'Beoordeel de films',
 loading:'Laden…',aLeft:'Films naar links scrollen',aRight:'Films naar rechts scrollen',aMovies:'Films',
 allH:'Alle films bij Pathé Zwolle',back:'← Terug naar de poll',search:'Zoek films',
 aToRate:'Films om te beoordelen',aShow:'Toon',fAll:'Alle',fTodo:'Nog beoordelen',fDone:'Door mij beoordeeld',
 sort:'Sorteer',sAz:'A–Z',sHigh:'Hoogst beoordeeld',sLow:'Laagst beoordeeld',sMost:'Meeste beoordelingen',sNew:'Laatst beoordeeld',
 rqH:'Vraag een film aan die nog uitkomt',rqP:'Hij wordt opgezocht op pathe.nl en staat er meestal binnen een paar minuten bij.',
 rqTitle:'Filmtitel',rqLink:'Pathé-link <span>(optioneel, helpt de juiste film te vinden)</span>',rqBtn:'Film aanvragen',rqs:'Aanvragen',
 foot1:'Voorstellingen komen van pathe.nl en kunnen veranderen, dus kijk bij Pathé voordat je boekt. Dit is een privépoll voor de groep, geen site van Pathé.',
 foot2:'Iedereen met de link ziet je naam, stemmen, aanvragen en beoordelingen. Je stemmen horen bij deze browser, dus gebruik hetzelfde apparaat om ze te wijzigen.',
 titlePoll:'Filmavond-poll',titleRate:'Beoordeel de films · Filmavond-poll',
 std:'Standaard',hr:'u',dec:x=>x.replace('.',','),You:'Jij',someone:'Iemand',youP:' (jij)',
 idle0:'Je stemmen worden direct opgeslagen',idle1:'Sterren worden direct opgeslagen',idle2:'Vul je naam in om te stemmen',idle3:'Vul je naam in om te beoordelen',
 votingAs:'Je stemt als',ratingAs:'Je beoordeelt als',change:'Wijzig',yourName:'Je naam',namePh:'Zodat vrienden weten wie je bent',save:'Opslaan',startVoting:'Start met stemmen',startRating:'Start met beoordelen',
 out:d=>'Vanaf '+d,special:'Speciaal verzoek',specialLc:'speciaal verzoek',nIn:n=>n+(n===1?' doet mee':' doen mee'),noShowings:'Nog geen voorstellingen',
 pointsFrom:(sc,n)=>plural(sc,'point')+' van '+plural(n,'person'),noVotes:'Nog geen stemmen',toChoose:n=>plural(n,'showing')+' om uit te kiezen',
 allN:n=>`Alle ${n} films →`,noMatch:q=>`Geen film gevonden voor “${q}” bij Pathé Zwolle. Komt hij nog uit? Vraag hem hieronder aan.`,
 thisWeek:n=>plural(n,'showing')+' deze week',next:x=>'Eerstvolgende: '+x,
 aCant:n=>`, ${n} ${n===1?'kan':'kunnen'} niet`,aNo:', jij kunt niet',aFav:', jouw favoriet',aCan:', jij kunt',to:e=>'tot '+e,preview:'Voorpremière',
 mOut:d=>'vanaf '+d,mSince:d=>'uit sinds '+d,
 emptyPoll:'Nog geen films in de poll. Vraag er hieronder een aan.',loadingMovies:'Films laden…',
 soonP:d=>`Nederlandse release: ${d}. Voorstellingen verschijnen hier zodra Pathé ze toevoegt.`,imIn:'✓ Ik doe mee',countMe:'Ik doe mee',
 aFilter:'Filter op formaat',allFormats:'Alle formaten',today:'Vandaag',aDate:'Kies een datum',all:'Alle',dates:'dagen',noFmt:'Geen voorstellingen in dit formaat.',
 aMode:'Wat een tik aangeeft',modeCan:'✓ Ik kan',modeCant:'✗ Ik kan niet',
 topShowings:'Topvoorstellingen',book:'Boek',beFirst:'Nog geen stemmen. Wees de eerste!',whoVoted:n=>`Wie heeft gestemd (${n})`,inWord:'Doet mee',noOne:'Nog niemand.',
 myVotes:'Mijn stemmen',clearHere:'Wis mijn stemmen hier',copyAll:'Kopieer al mijn stemmen',
 avgFrom:n=>'gemiddeld uit '+plural(n,'rating'),noRatings:'Nog geen beoordelingen',aYourRating:x=>'Jouw beoordeling van '+x,aYourReview:x=>`Jouw recensie van ${x} (optioneel)`,
 reviewPh:'Wat vond je ervan? (optioneel)',saveReview:'Recensie opslaan',removeRating:'Verwijder mijn beoordeling',
 rateNone:'Nog geen films om te beoordelen.',rateAllDone:'Je hebt ze allemaal beoordeeld.',rateNoneMine:'Je hebt nog niets beoordeeld.',
 rNoSetup:'Beoordelen is nog niet ingesteld',rPick:'Kies eerst 0 tot 5 sterren',saving:'Opslaan…',saved:'Opgeslagen',rFail:'Opslaan mislukt, probeer het opnieuw',removed:'Verwijderd',rmFail:'Verwijderen mislukt, probeer het opnieuw',
 checked:u=>'Voorstellingen laatst gecontroleerd '+u,noReqs:'Nog geen aanvragen.',rqAdded:x=>`Toegevoegd: zie het tabblad “${x}”`,rqFoundNo:'Gevonden bij Pathé, maar nog geen voorstellingen of releasedatum',
 rqNotFound:'Nog niet gevonden bij Pathé',rqLooking:'Wordt opgezocht bij Pathé…',rqWaiting:'Wacht op de volgende controle',aRmReq:x=>'Verwijder aanvraag '+x,remove:'Verwijder',note:x=>NOTE_NL[x]||x,
 sNoSetup:'Stemmen is nog niet ingesteld',sFail:'Opslaan mislukt, tik opnieuw',copied:'Je stemmen zijn gekopieerd',cpIn:'ik doe mee',cpNone:'Nog geen stemmen.',cpCant:'kan niet:',
 msgAdded:x=>`“${x}” is toegevoegd. Ga stemmen!`,msgChecked:'Gecontroleerd: nog niet bij Pathé.',msgLater:'Nog niet opgezocht. Hij verschijnt na de volgende controle.',
 hiVote:v=>`Hoi ${v}! Je kunt nu stemmen`,hiRate:v=>`Hoi ${v}! Je kunt nu beoordelen`,
 mTitle:'Vul eerst een titel in.',mLink:'Gebruik een filmlink van pathe.nl, of laat het leeg.',mDup:x=>`“${x}” staat al in de poll.`,mNoSetup:'Aanvragen is nog niet ingesteld.',
 mName:'Vul eerst bovenaan je naam in.',mAlready:'Die heb je al aangevraagd.',sending:'Versturen…',mDone:'Aangevraagd! Hij verschijnt vanzelf zodra hij gevonden is.',
 mFail:'Aanvragen mislukt, probeer het opnieuw.',mRmFail:'Verwijderen mislukt, probeer het opnieuw.',
 seatsH1:'Kies je plekken',titleSeats:'Kies je plekken · Filmavond-poll',
 seatsIntro:'Vijf snelle rondes. Tik waar jullie met z’n tweeën zouden zitten. Die plekken raken dan uitverkocht en je tikt de volgende keus aan.',
 seatsStart:'Start',seatsAgain:'Opnieuw spelen',seatsRound:(n,m)=>`Ronde ${n} van ${m}`,seatsFirst:'Lege zaal. Tik op jullie perfecte plekken.',seatsNext:'Daar is het uitverkocht. Tik op de volgende keus.',
 screen:'Scherm',seatsYours:'Jouw plek',seatsOthers:'Anderen',seatsGroup:'Samen',seatsMatch:n=>n+'% match',seatsBox:'Plekken',seatsCta:'Kies je plekken',seatsOpen:'Bekijk plekken',
 sC:'midden',sL:'links van het midden',sLL:'helemaal links',sR:'rechts van het midden',sRR:'helemaal rechts',dFront:'voorste rijen',dMid:'middelste rijen',dBackish:'richting achteren',dBack:'achterste rijen',
 aSeat:(r,s)=>`Rij ${r}, stoel ${s}`,aTaken:', bezet',aHall:'Bioscoopzaal',
 loadMoviesFail:'Films laden mislukt',showOnly:'Stemmen is nog niet ingesteld: alleen voorstellingen',loadVotesFail:'Stemmen laden mislukt'}};
const t=(k,...a)=>{let v=TX[lang][k];if(v===undefined)v=TX.en[k];return typeof v==='function'?v(...a):v===undefined?k:v};
const mon=i=>MONS[lang][i];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let today='',nowHM='',weekEnd='';  // the visitor's clock; refreshed every half minute (see the timer near loadPoll)
function clock(){const d=new Date();today=ymd(d);nowHM=pad(d.getHours())+':'+pad(d.getMinutes());d.setDate(d.getDate()+7);weekEnd=ymd(d)}
clock();
const ahead=s=>s.d>today||(s.d===today&&s.t>nowHM);  // a showing counts until its start time
const dObj=ds=>{const [y,m,d]=ds.split('-').map(Number);return new Date(y,m-1,d)};
const wd=ds=>WDS[lang][dObj(ds).getDay()];
const dlab=ds=>{const d=dObj(ds);return wd(ds)+' '+d.getDate()+' '+mon(d.getMonth())};
const longDate=ds=>{const d=dObj(ds);return d.getDate()+' '+mon(d.getMonth())+' '+d.getFullYear()};
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const plural=(n,w)=>n+' '+NOUN[lang][w][n===1?0:1];
const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s);
const isTime=s=>typeof s==='string'&&/^\d\d:\d\d$/.test(s);
const fmtName=f=>F[f]&&f!=='STD'?F[f][0]:t('std');
const fmtVar=f=>(F[f]||F.STD)[1];
const $=id=>document.getElementById(id);

const CFG=window.POLL_CONFIG||{};
const configured=!!(CFG.supabaseUrl&&CFG.supabaseKey&&window.supabase);
const sb=configured?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey):null;

let uid=null,myName='',editingName=false,M=[],SH={},BYM={},VALID=new Set(),votes=[],reqs=[],reqStatus={},updated='',mine={},RATED=[],ratings=[],drafts={},rateMsg={},cur=null,filt={},dirty=false,saving=false,timer=null,outText='',loaded=false,cantM=null,stat=['loading',[]],rqm=null;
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
const clean=p=>{const o={};if(p&&typeof p==='object'&&!Array.isArray(p))for(const [k,v] of Object.entries(p))if(v===1||v===2||v===3)o[k]=v;return o};
const live=p=>{const o={};for(const [k,v] of Object.entries(p))if(VALID.has(k)&&(v===1||(v>1&&SH[k])))o[k]=v;return o};
/* pick values: 1 = can make it, 2 = favourite, 3 = can't make it. A "can't" gives no points and doesn't make someone a voter for that film. */
const yes=p=>Object.keys(p).filter(k=>p[k]<3);
const voters=()=>{const list=votes.filter(d=>d.id!==uid).map(d=>({id:d.id,name:d.name,p:live(d.p)}));list.push({id:uid||'me',name:'You',p:live(mine),me:true});return list};
const nm=v=>v.me?t('You'):(v.name||t('someone'));
const sLabel=s=>dlab(s.d)+' · '+s.t;
const fullFmt=s=>s.f==='STD'?s.v:fmtName(s.f)+(s.v?' ('+s.v+')':'');
const fmtPre=s=>fullFmt(s)?fullFmt(s)+' · ':'';

function tally(mid){const T={};
 for(const v of voters())for(const [k,sc] of Object.entries(v.p)){if(!k.startsWith(mid+'|'))continue;
  const e=T[k]||(T[k]={score:0,fav:[],can:[],cant:[]});if(sc===3){e.cant.push(nm(v));continue}e.score+=sc;(sc===2?e.fav:e.can).push(nm(v))}
 return T}
function ranked(mid){const T=tally(mid);return (BYM[mid]||[]).filter(s=>T[s.k]&&T[s.k].score).map(s=>({s,...T[s.k]})).sort((a,b)=>b.score-a.score||a.cant.length-b.cant.length||(b.fav.length+b.can.length)-(a.fav.length+a.can.length)||a.s.d.localeCompare(b.s.d)||a.s.t.localeCompare(b.s.t))}
/* status line and request message are kept as a text key (plus its values), so they follow a language switch */
function setStatus(k,...a){stat=[k,a];$('status').lastElementChild.textContent=k?t(k,...a):''}
function setMsg(k,...a){rqm=k?[k,a]:null;$('rq-msg').textContent=k?t(k,...a):''}
const idleStatus=()=>'idle'+((myName?0:2)+(location.hash==='#rate'?1:0));
const isIdle=()=>/^idle\d$/.test(stat[0]);

/* ---------- rendering ---------- */
function renderMe(){
 const el=$('me');
 if(!configured){el.innerHTML='';return}
 if(myName&&!editingName){el.className='me';el.innerHTML=`<span>${t(isRate()?'ratingAs':'votingAs')} <strong>${esc(myName)}</strong></span><button class="lnk" type="button" id="nm-edit">${t('change')}</button>`;return}
 el.innerHTML=`<form id="nmf" class="me" autocomplete="off"><label for="nm">${t('yourName')}</label><input id="nm" maxlength="40" required value="${esc(myName)}" placeholder="${esc(t('namePh'))}"><button class="btn" type="submit">${t(myName?'save':isRate()?'startRating':'startVoting')}</button></form>`;
}
/* Front page: films people picked (seeded or requested) or voted for, most voters first; without votes,
   requested films come first (newest request first). Then the POPULAR films Zwolle shows most in the
   coming week. Everything else is on the "All movies" page. */
const POPULAR=5;
const thisWeek=m=>m.shows.filter(s=>s.d<weekEnd).length;
/* requested films: movie id -> number of its newest request (poll.json says which film a request became) */
function requested(){const R={};for(const [rid,s] of Object.entries(reqStatus))if(s&&s.state==='added'&&typeof s.movie==='string')R[s.movie]=Math.max(R[s.movie]||0,+rid||1);return R}
function ordered(){
 const n={};for(const v of voters())for(const k of yes(v.p)){const id=k.split('|')[0];(n[id]||(n[id]=new Set())).add(v.id)}
 const pos=new Map(M.map((m,i)=>[m.id,i])),R=requested(),nv=m=>n[m.id]?n[m.id].size:0;
 const top=M.filter(m=>!m.auto||n[m.id]||R[m.id]).sort((a,b)=>(nv(b)-nv(a))||((R[b.id]||0)-(R[a.id]||0))||(pos.get(a.id)-pos.get(b.id)));
 for(const m of M)m.req=!!R[m.id];
 const pop=M.filter(m=>!top.includes(m)&&thisWeek(m)>0).sort((a,b)=>thisWeek(b)-thisWeek(a)||a.title.localeCompare(b.title)).slice(0,POPULAR);
 for(const m of M)m.top=top.includes(m);
 return [...top,...pop]}
const isAll=()=>location.hash==='#all';
const isRate=()=>location.hash==='#rate';
const isSeats=()=>location.hash==='#seats';
function renderLeaders(){
 $('leaders').innerHTML=ordered().filter(m=>m.top).map(m=>{
  if(m.upcoming){const T=tally(m.id);const n=T[m.id+'|in']?T[m.id+'|in'].can.length:0;
   return `<button class="ld" data-tab="${esc(m.id)}"><h3>${esc(m.title)}</h3><div class="lt">${esc(t('out',longDate(m.release)))}</div><div class="ls">${[m.req?t('special'):'',n?t('nIn',n):''].filter(Boolean).join(' · ')||t('noShowings')}</div></button>`}
  const r=ranked(m.id)[0];
  return `<button class="ld" data-tab="${esc(m.id)}"><h3>${esc(m.title)}</h3>`+(r?`<div class="lt">${esc(sLabel(r.s))}</div><div class="ls">${esc(fmtPre(r.s))}${t('pointsFrom',r.score,r.fav.length+r.can.length)}</div>`:`<div class="lt">${m.release>today?esc(t('out',longDate(m.release))):t('noVotes')}</div><div class="ls">${m.req?t('special'):t('toChoose',BYM[m.id].length)}</div>`)+`</button>`}).join('')}
function renderTabs(){
 const list=ordered();
 const cm=M.find(m=>m.id===cur);if(cm&&!list.includes(cm))list.push(cm);  // opened from "All movies": keep its tab while selected
 $('tabs').innerHTML=list.map((m,i)=>`<button class="tab${i&&!m.top&&list[i-1].top?' sep':''}" role="tab" id="tab-${esc(m.id)}" data-tab="${esc(m.id)}" aria-selected="${m.id===cur}">${esc(m.title)}</button>`).join('');
 $('all-link').textContent=t('allN',M.length);
 const sel=tabsEl.querySelector('[aria-selected="true"]');
 if(sel){const l=sel.offsetLeft-tabsEl.offsetLeft,r=l+sel.offsetWidth;
  if(l<tabsEl.scrollLeft)tabsEl.scrollLeft=l-8;else if(r>tabsEl.scrollLeft+tabsEl.clientWidth)tabsEl.scrollLeft=r-tabsEl.clientWidth+8}
 updArrows()}
function renderAll(){
 const all=isAll();$('poll-view').hidden=all||isRate()||isSeats();$('all-view').hidden=!all;
 if(!all)return;
 const q=norm($('find').value);
 const list=[...M].sort((a,b)=>a.title.localeCompare(b.title)).filter(m=>!q||norm(m.title).includes(q));
 $('find-n').textContent=q?(list.length?plural(list.length,'match'):t('noMatch',$('find').value.trim())):plural(M.length,'movie')+', A–Z';
 $('all-list').innerHTML=list.map(m=>{
  const w=thisWeek(m),nx=m.shows[0],fm=[...new Set(m.shows.filter(s=>s.f!=='STD').map(s=>fmtName(s.f)))].slice(0,4).join(' · ');
  const line=m.upcoming?t('out',longDate(m.release)):(w?t('thisWeek',w):t('next',sLabel(nx)));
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
 const st=mine[s.k]||0,e=T[s.k],sc=e?e.score:0,nx=e?e.cant.length:0;
 const who=e?[...e.fav.map(n=>'★ '+n),...e.can,...e.cant.map(n=>'✗ '+n)].join(', '):'';
 const cls=st===3?'no':st===2?'fav':st===1?'can':'';
 const mark=st===2?'★ ':st===1?'✓ ':'';
 return `<button class="tk ${cls}${nx?' hx':''}" data-k="${esc(s.k)}" aria-pressed="${st>0}" title="${esc(who||t('noVotes'))}" aria-label="${esc(sLabel(s)+', '+fmtPre(s).replace(' · ',', ')+plural(sc,'point')+(nx?t('aCant',nx):'')+(st===3?t('aNo'):st===2?t('aFav'):st===1?t('aCan'):''))}">
  <span class="tm">${esc(s.t)}</span><span class="end">${s.e?esc(t('to',s.e)):''}</span>
  ${fullFmt(s)?`<span class="fm" style="--c:var(${fmtVar(s.f)})"><span class="dot"></span>${esc(fullFmt(s))}</span>`:''}
  ${s.pv?`<span class="pv">${t('preview')}</span>`:''}
  <span class="bd">${nx?`<span class="cx">✗ ${nx}</span>`:''}<span class="cnt">${mark}${sc||''}</span></span><i class="bar" style="width:${max?Math.round(sc/max*100):0}%"></i></button>`}
function metaLine(m){const bits=[];if(m.runtime)bits.push(Math.floor(m.runtime/60)+t('hr')+pad(m.runtime%60));
 if(m.release)bits.push(t(m.release>today?'mOut':'mSince',longDate(m.release)));
 if(requested()[m.id])bits.push(t('specialLc'));
 return bits.join(' · ')}
const dayF={};  // schedule: the date picked per movie ('' or missing = all dates)
function renderPanel(){
 const p=$('panel');
 if(!M.length){p.innerHTML=`<p class="empty">${t(loaded?'emptyPoll':'loadingMovies')}</p>`;return}
 const m=M.find(x=>x.id===cur)||M[0];
 const head=`<div class="mh">${posterTag(m)}<div class="mhx"><h2>${esc(m.title)}</h2><span class="meta">${esc(metaLine(m))}${m.url||m.imdb?` · <span class="lks">${[m.url?`<a href="${esc(m.url)}" target="_blank" rel="noopener">pathe.nl</a>`:'',imdbLink(m.imdb)].filter(Boolean).join(' · ')}</span>`:''}</span></div></div>`;
 if(m.upcoming){const on=!!mine[m.id+'|in'];
  p.innerHTML=head+`<div class="soon"><h3>${t('noShowings')}</h3><p>${esc(t('soonP',longDate(m.release)))}</p>
  <div class="btns"><button class="btn ${on?'on':''}" data-k="${esc(m.id)}|in" aria-pressed="${on}">${t(on?'imIn':'countMe')}</button></div></div>`;return}
 const T=tally(m.id),max=Math.max(0,...Object.values(T).map(e=>e.score));
 const fs=[...new Set(BYM[m.id].map(s=>s.f))],fl=filt[m.id]||'';
 const chips=fs.length>1?`<div class="chips" aria-label="${t('aFilter')}"><button class="chip" data-f="" aria-pressed="${!fl}">${t('allFormats')}</button>${fs.map(f=>`<button class="chip" data-f="${esc(f)}" aria-pressed="${fl===f}"><span class="dot" style="--c:var(${fmtVar(f)})"></span>${esc(fmtName(f))}</button>`).join('')}</div>`:'';
 const shown=BYM[m.id].filter(s=>!fl||s.f===fl),dates=[...new Set(shown.map(s=>s.d))];
 /* date strip: one cell per day with showings (in the chosen format); a tap shows only that day, a second tap all days again */
 let dy=dayF[m.id]||'';if(dy&&!dates.includes(dy)){dy='';delete dayF[m.id]}
 const cell=d=>{const dt=dObj(d);return `<button class="dc" type="button" data-day="${d}" aria-pressed="${dy===d}" aria-label="${esc(wd(d)+' '+longDate(d))}"><small>${d===today?t('today'):esc(wd(d))}</small><b>${dt.getDate()}</b><small>${mon(dt.getMonth())}</small></button>`};
 const strip=dates.length>2?`<div class="dstrip" role="group" aria-label="${t('aDate')}"><button class="dc" type="button" data-day="" aria-pressed="${!dy}"><b>${t('all')}</b><small>${t('dates')}</small></button>${dates.map(cell).join('')}</div>`:'';
 const days=dates.filter(d=>!dy||d===dy).map(d=>{const list=shown.filter(s=>s.d===d);
  const dt=dObj(d);return `<div class="day"><div><div class="dd">${dt.getDate()}</div><div class="dw">${esc(wd(d))} ${mon(dt.getMonth())}</div></div><div class="tks">${list.map(s=>ticket(s,T,max)).join('')}</div></div>`}).join('');
 const old=p.dataset.m===m.id&&p.querySelector('.dstrip'),x=old?old.scrollLeft:0;p.dataset.m=m.id;
 /* what a tap marks: "I can" (tap again for favourite) or "I can't"; goes back to "I can" when another movie is opened */
 if(cantM!==m.id)cantM=null;
 const no=!!cantM,mode=`<div class="seg mode" role="group" aria-label="${t('aMode')}"><button type="button" data-mode="can" aria-pressed="${!no}">${t('modeCan')}</button><button type="button" data-mode="cant" aria-pressed="${no}">${t('modeCant')}</button></div>`;
 p.innerHTML=head+strip+chips+(days?mode+days:`<p class="empty">${t('noFmt')}</p>`);
 const st=p.querySelector('.dstrip'),on=st&&st.querySelector('[aria-pressed="true"]');
 if(st){st.scrollLeft=x;const l=on.offsetLeft-st.offsetLeft,r=l+on.offsetWidth;  // keep the strip where it was, with the picked date in view
  if(l<st.scrollLeft)st.scrollLeft=l-8;else if(r>st.scrollLeft+st.clientWidth)st.scrollLeft=r-st.clientWidth+8}}
function renderSide(){
 const el=$('side'),m=M.find(x=>x.id===cur);
 if(!m){el.innerHTML='';return}
 const vs=voters(),people=vs.filter(v=>Object.keys(v.p).some(k=>k.startsWith(m.id+'|')));
 let html='';
 if(!m.upcoming){const r=ranked(m.id).slice(0,3);
  html+=`<div class="box"><h3>${t('topShowings')}</h3>${r.length?r.map(x=>`<div class="row"><span class="rn">${esc(sLabel(x.s))}</span><span class="rv">${plural(x.score,'pt')}</span><span class="rs">${esc(fmtPre(x.s))}${esc([...x.fav.map(n=>'★ '+n),...x.can,...x.cant.map(n=>'✗ '+n)].join(', '))}${x.s.b?` · <a href="${esc(x.s.b)}" target="_blank" rel="noopener">${t('book')}</a>`:''}</span></div>`).join(''):`<p class="empty">${t('beFirst')}</p>`}</div>`}
 html+=`<div class="box"><h3>${t('whoVoted',people.length)}</h3>${people.length?people.map(v=>{const all=Object.keys(v.p).filter(k=>k.startsWith(m.id+'|')),ks=all.filter(k=>v.p[k]<3),nx=all.length-ks.length;
  const fav=ks.find(k=>v.p[k]===2);const note=m.upcoming?t('inWord'):[ks.length?plural(ks.length,'showing'):'',fav?'★ '+sLabel(SH[fav]):'',nx?'✗ '+nx:''].filter(Boolean).join(' · ');
  return `<div class="row"><span class="rn">${esc(nm(v))}</span><span class="rs">${esc(note)}</span></div>`}).join(''):`<p class="empty">${t('noOne')}</p>`}</div>`;
 html+=`<div class="box"><h3>${t('myVotes')}</h3><div class="btns"><button class="btn" id="clear">${t('clearHere')}</button><button class="btn" id="copy">${t('copyAll')}</button></div>${outText?`<pre>${esc(outText)}</pre>`:''}</div>`;
 html+=`<div class="box"><h3>${t('seatsBox')}</h3>${mySeat?`<p class="sgw">${esc(cap(seatWords(mySeat.pts[0])))}</p>`:''}<div class="btns"><a class="btn" href="#seats">${t(mySeat?'seatsOpen':'seatsCta')}</a></div></div>`;
 el.innerHTML=html}
/* ---------- Rate page: the films in poll.json's "rated" list (kept by the organiser's PC, so films
   stay after their showings end), plus any film that RATE_VOTERS person (or more) has voted on, plus
   anything already rated ---------- */
const RATE_VOTERS=1;  // same number as MIN_VOTERS in scripts/update.py
function rateList(){
 const L=new Map();
 for(const r of RATED)L.set(r.id,{...r});
 const n={},count=p=>{for(const id of new Set(yes(p).map(k=>k.split('|')[0])))n[id]=(n[id]||0)+1};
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
 const stars=`<button class="rz" type="button" data-rate="${id}" data-s="0" aria-pressed="${my===0}" aria-label="${plural(0,'star')}">0</button><span class="sbs">${[1,2,3,4,5].map(i=>`<button class="sb${my!=null&&i<=my?' on':''}" type="button" data-rate="${id}" data-s="${i}" aria-pressed="${my===i}" aria-label="${plural(i,'star')}">★</button>`).join('')}</span><span class="lbl">${my==null?'':my+' / 5'}</span>`;
 return `<article class="rc" aria-label="${esc(f.title)}">${pic}<div>
  <h3>${f.url?`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a>`:esc(f.title)}</h3>
  <div class="avg">${rs.length?`<b>★ ${t('dec',avg.toFixed(1))}</b> ${t('avgFrom',rs.length)}`:t('noRatings')}${f.imdb?' · '+imdbLink(f.imdb):''}</div>
  <div class="rme"><div class="stars" role="group" aria-label="${esc(t('aYourRating',f.title))}">${stars}</div>
   <textarea id="rn-${id}" data-note="${id}" maxlength="300" rows="2" aria-label="${esc(t('aYourReview',f.title))}" placeholder="${esc(t('reviewPh'))}">${esc(note)}</textarea>
   <div class="rbtns"><button class="btn" type="button" data-savenote="${id}">${t('saveReview')}</button>${me?`<button class="lnk" type="button" data-unrate="${id}">${t('removeRating')}</button>`:''}<span class="rmsg" role="status">${esc(rateMsg[f.id]?t(rateMsg[f.id]):'')}</span></div></div></div>
  ${rs.length?`<div class="revs">${rs.map(r=>`<div class="rvw"><div class="who"><span>${esc(r.name||t('someone'))}${r===me?t('youP'):''}</span><span class="gold" aria-label="${plural(r.stars,'star')}">${starTxt(r.stars)}</span></div>${r.note?`<p>“${esc(r.note)}”</p>`:''}</div>`).join('')}</div>`:''}
 </article>`}
function renderRate(){
 const on=isRate();$('rate-view').hidden=!on;
 /* the Rate page has its own header: no poll intro, leader cards or request form */
 document.body.classList.toggle('rating',on);$('hero-poll').hidden=on||isSeats();$('hero-rate').hidden=!on;
 for(const [id,act] of [['nav-poll',!on&&!isSeats()],['nav-rate',on]]){if(act)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current')}
 document.title=t(on?'titleRate':isSeats()?'titleSeats':'titlePoll');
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
 $('rate-list').innerHTML=list.length?list.map(rateCard).join(''):`<p class="empty">${t(!all.length?'rateNone':rateShow==='todo'?'rateAllDone':'rateNoneMine')}</p>`;
 if(keep){const el=document.getElementById(keep);if(el){el.focus({preventScroll:true});if(sel)el.setSelectionRange(sel[0],sel[1])}}}
async function saveRating(id,stars){
 if(!sb){rateMsg[id]='rNoSetup';renderRate();return}
 if(!myName){askName();return}
 const f=rateList().find(x=>x.id===id);if(!f)return;
 const me=myRating(id);if(stars==null)stars=me?me.stars:null;
 if(stars==null){rateMsg[id]='rPick';renderRate();return}
 const note=(drafts[id]!=null?drafts[id]:(me?me.note:'')).trim().slice(0,300);
 rateMsg[id]='saving';renderRate();
 try{await ensureUser();
  const {error}=await sb.from('ratings').upsert({user_id:uid,movie:id,title:f.title,name:myName,stars,note:note||null},{onConflict:'user_id,movie'});
  if(error)throw error;
  ratings=ratings.filter(r=>!(r.uid===uid&&r.movie===id));ratings.push({uid,movie:id,title:f.title,name:myName,stars,note,at:Date.now()});
  delete drafts[id];rateMsg[id]='saved'}
 catch(e){console.warn(e);rateMsg[id]='rFail'}
 renderRate()}
async function removeRating(id){
 try{const {error}=await sb.from('ratings').delete().eq('user_id',uid).eq('movie',id);if(error)throw error;
  ratings=ratings.filter(r=>!(r.uid===uid&&r.movie===id));delete drafts[id];rateMsg[id]='removed'}
 catch(e){console.warn(e);rateMsg[id]='rmFail'}
 renderRate()}
function renderReqs(){
 $('rq-upd').textContent=updated?t('checked',updated):'';
 const el=$('rq-list');
 if(!reqs.length){el.innerHTML=`<p class="empty">${t('noReqs')}</p>`;return}
 el.innerHTML=reqs.slice(0,30).map(r=>{const s=reqStatus[r.id]||{};const mv=s.movie&&M.find(m=>m.id===s.movie);
  const txt=s.state==='added'?(mv?t('rqAdded',mv.title):t('rqFoundNo')):s.state==='notfound'||s.state==='ended'?(typeof s.note==='string'?t('note',s.note):t('rqNotFound')):t(Date.now()-r.at<30*60*1000?'rqLooking':'rqWaiting');
  const mineR=r.user_id===uid;
  return `<div class="rq"><b>${esc(r.title)}</b><span class="st ${s.state==='added'&&mv?'ok':''}">${t('special')} · ${esc(txt)}</span>${mineR?`<button class="x" data-rm="${esc(String(r.id))}" aria-label="${esc(t('aRmReq',r.title))}">${t('remove')}</button>`:''}</div>`}).join('')}
/* ---------- Seat game (#seats): five quick rounds in a model hall, played once per person. A tap takes
   two seats next to each other; the seats around them then sell out, so the next tap shows the next-best
   spot. The result is saved with the person's votes as picks._seat = {pts:[[row,col],…]}: best pick first,
   each 0–1 from the front row to the back row and from left to right (the middle of the pair). The
   booking step can match those points against any real hall. ---------- */
const HALL={rows:8,cols:12},ROUNDS=5;
let mySeat=null,game=null;
const r2=n=>Math.round(n*100)/100;
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const seatOf=p=>{const s=p&&typeof p==='object'&&!Array.isArray(p)?p._seat:null;if(!s||!Array.isArray(s.pts))return null;
 const pts=s.pts.slice(0,ROUNDS).filter(x=>Array.isArray(x)&&x.length===2&&x.every(n=>typeof n==='number'&&n>=0&&n<=1)).map(x=>[r2(x[0]),r2(x[1])]);
 return pts.length?{pts}:null};
const seatFree=(i,j)=>j>=0&&j<HALL.cols&&!game.taken.has(i*HALL.cols+j)&&!game.mine.has(i*HALL.cols+j);
/* the tapped seat plus the free seat next to it (the one nearer the middle first) */
function seatPair(i,j){if(!seatFree(i,j))return null;const mid=(HALL.cols-1)/2,a=j<mid?j+1:j-1,b=j<mid?j-1:j+1;
 const o=seatFree(i,a)?a:seatFree(i,b)?b:null;return o==null?null:[Math.min(j,o),Math.max(j,o)]}
const anyPair=()=>{for(let i=0;i<HALL.rows;i++)for(let j=0;j<HALL.cols-1;j++)if(seatFree(i,j)&&seatFree(i,j+1))return true;return false};
function startGame(){
 if(!sb){setStatus('sNoSetup');return}
 if(!myName){askName();return}
 game={pts:[],taken:new Set(),mine:new Map(),busy:false};renderSeats()}
function pickSeat(i,j){
 if(!game||game.busy)return;const p=seatPair(i,j);if(!p)return;
 const n=game.pts.length+1;game.mine.set(i*HALL.cols+p[0],n);game.mine.set(i*HALL.cols+p[1],n);
 game.pts.push([r2(i/(HALL.rows-1)),r2((p[0]+.5)/(HALL.cols-1))]);game.busy=true;renderSeats();
 setTimeout(()=>{if(!game)return;
  /* sold out around the pick: one row either way and two seats either side, plus a few strangers elsewhere */
  for(let a=i-1;a<=i+1;a++)for(let b=p[0]-2;b<=p[1]+2;b++)if(a>=0&&a<HALL.rows&&seatFree(a,b))game.taken.add(a*HALL.cols+b);
  for(let k=0;k<3;k++){const a=Math.floor(Math.random()*HALL.rows),b=Math.floor(Math.random()*HALL.cols);if(seatFree(a,b))game.taken.add(a*HALL.cols+b)}
  game.busy=false;
  if(game.pts.length>=ROUNDS||!anyPair()){mySeat={pts:game.pts};game=null;queueSave()}
  renderSeats();renderSide()},550)}
function seatWords(pt){const [r,c]=pt;
 return t(Math.abs(c-.5)<=.1?'sC':c<.5?(c<.22?'sLL':'sL'):(c>.78?'sRR':'sR'))+', '+t(r<.3?'dFront':r<.55?'dMid':r<.8?'dBackish':'dBack')}
/* how alike two people's picks are, 0–100: the distance between their picks round by round, the first rounds counting most */
function seatMatch(a,b){const n=Math.min(a.pts.length,b.pts.length);let d=0,w=0;
 for(let k=0;k<n;k++){const x=1/(k+1);d+=x*Math.hypot(a.pts[k][0]-b.pts[k][0],a.pts[k][1]-b.pts[k][1]);w+=x}
 return Math.round(100*Math.max(0,1-d/w/.7))}
/* marks: seat number -> round it was picked in; live = the game is on and free seats can be tapped */
function hallHTML(marks,live){
 let h=`<div class="hall"${live?` role="group" aria-label="${t('aHall')}"`:' aria-hidden="true"'}><div class="scr"><span>${t('screen')}</span></div><div class="seats" style="--cols:${HALL.cols}">`;
 for(let i=0;i<HALL.rows;i++)for(let j=0;j<HALL.cols;j++){const k=i*HALL.cols+j,n=marks.get(k),tk=live&&game.taken.has(k),lab=t('aSeat',i+1,j+1);
  h+=live&&!n&&!tk?`<button type="button" class="st" data-seat="${i},${j}" aria-label="${lab}"></button>`
   :`<span class="st${n?' me':tk?' sd':''}${live&&game.busy&&n===game.pts.length?' new':''}"${live?` role="img" aria-label="${lab}${t('aTaken')}"`:''}>${n||''}</span>`}
 return h+'</div></div>'}
const seatMarks=s=>{const m=new Map();s.pts.forEach((p,n)=>{const i=Math.round(p[0]*(HALL.rows-1)),j=Math.round(p[1]*(HALL.cols-1)-.5);
 for(const k of [i*HALL.cols+j,i*HALL.cols+j+1])if(!m.has(k))m.set(k,n+1)});return m};
function renderSeats(){
 const on=isSeats();$('seats-view').hidden=!on;document.body.classList.toggle('seating',on);$('hero-seats').hidden=!on;
 if(!on)return;
 const el=$('seats-body'),back=`<button class="lnk" type="button" data-back>${t('back')}</button>`;
 if(game){el.innerHTML=`<div class="sgh"><b>${t('seatsRound',Math.min(game.pts.length+(game.busy?0:1),ROUNDS),ROUNDS)}</b><span>${t(game.pts.length?'seatsNext':'seatsFirst')}</span></div>`+hallHTML(game.mine,true);return}
 if(!mySeat){el.innerHTML=`<p class="sgi">${t('seatsIntro')}</p><div class="btns sgb"><button class="btn pri" type="button" id="seat-start">${t('seatsStart')}</button>${back}</div>`+hallHTML(new Map(),false);return}
 /* played: your spot, how the others compare, and the spot in the middle of everyone's first pick */
 const others=votes.filter(v=>v.id!==uid&&v.seat),all=[mySeat,...others.map(v=>v.seat)];
 const avg=[0,1].map(x=>all.reduce((a,s)=>a+s.pts[0][x],0)/all.length);
 el.innerHTML=`<div class="sgr">${hallHTML(seatMarks(mySeat),false)}<div class="box"><h3>${t('seatsYours')}</h3><p class="sgw">${esc(cap(seatWords(mySeat.pts[0])))}</p>`
  +(others.length?`<h3>${t('seatsOthers')}</h3>${others.map(v=>`<div class="row"><span class="rn">${esc(v.name||t('someone'))}</span><span class="rv">${t('seatsMatch',seatMatch(mySeat,v.seat))}</span><span class="rs">${esc(cap(seatWords(v.seat.pts[0])))}</span></div>`).join('')}<h3>${t('seatsGroup')}</h3><p class="sgw">${esc(cap(seatWords(avg)))}</p>`:'')
  +`<div class="btns"><button class="btn" type="button" id="seat-start">${t('seatsAgain')}</button>${back}</div></div></div>`}
function render(){renderMe();renderAllButMe()}
function renderAllButMe(){renderAll();renderRate();renderSeats();renderLeaders();renderTabs();renderPanel();renderSide();renderReqs()}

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
 if(!sb){setStatus('sNoSetup');return}
 if(!myName){askName();return}
 if(!SH[k]){if(mine[k])delete mine[k];else mine[k]=1}
 else{const mid=SH[k].mid,v=mine[k]||0,nv=cantM===mid?(v===3?0:3):v===3?1:(v+1)%3;  // "I can't" on: a tap sets or clears ✗
  if(nv===2)for(const x of Object.keys(mine))if(x.startsWith(mid+'|')&&mine[x]===2)mine[x]=1;
  if(nv)mine[k]=nv;else delete mine[k]}
 renderAllButMe();queueSave()}
function queueSave(){dirty=true;setStatus('saving');clearTimeout(timer);timer=setTimeout(flush,600)}
async function flush(){
 if(saving)return;saving=true;dirty=false;
 const picks={};for(const [k,v] of Object.entries(mine))if(VALID.has(k))picks[k]=v;
 if(mySeat)picks._seat=mySeat;  // the seat game's result travels with the votes
 try{await ensureUser();
  const {error}=await sb.from('votes').upsert({id:uid,name:myName,picks});
  if(error)throw error;setStatus('saved')}
 catch(e){console.warn(e);setStatus('sFail')}
 saving=false;if(dirty)flush()}
function picksText(){
 const lines=[];for(const m of M){const ks=Object.keys(mine).filter(k=>k.startsWith(m.id+'|')&&VALID.has(k));if(!ks.length)continue;
  if(m.upcoming){lines.push(m.title+': '+t('cpIn'));continue}
  const ss=ks.map(k=>SH[k]).sort((a,b)=>a.d.localeCompare(b.d)||a.t.localeCompare(b.t)),lab=s=>sLabel(s)+(fullFmt(s)?' ('+fullFmt(s)+')':'');
  const can=ss.filter(s=>mine[s.k]<3).sort((a,b)=>mine[b.k]-mine[a.k]).map(s=>(mine[s.k]===2?'★ ':'')+lab(s)),cant=ss.filter(s=>mine[s.k]===3).map(lab);
  lines.push(m.title+': '+[...can,...(cant.length?[t('cpCant')+' '+cant.join(', ')]:[])].join('; '))}
 return lines.length?lines.join('\n'):t('cpNone')}
function copyPicks(){
 outText=picksText();
 try{navigator.clipboard.writeText(outText).then(()=>{setStatus('copied');renderSide()},()=>renderSide())}catch(e){renderSide()}}

/* ---------- loading shared data ---------- */
async function loadVotes(){
 const {data,error}=await sb.from('votes').select('id,name,picks').limit(1000);
 if(error)throw error;
 votes=(data||[]).map(r=>({id:r.id,name:typeof r.name==='string'?r.name.slice(0,40):'',p:clean(r.picks),seat:seatOf(r.picks)}));
 const own=uid&&votes.find(v=>v.id===uid);
 if(own&&!dirty&&!saving){mine={...own.p};mySeat=own.seat;if(own.name&&!myName){myName=own.name;renderMe()}}}
async function loadRatings(){
 const {data,error}=await sb.from('ratings').select('user_id,movie,title,name,stars,note,updated_at').limit(5000);
 if(error)throw error;
 ratings=(data||[]).filter(r=>typeof r.movie==='string'&&Number.isInteger(r.stars)&&r.stars>=0&&r.stars<=5).map(r=>({uid:r.user_id,movie:r.movie,title:String(r.title||'').slice(0,120),name:String(r.name||'').slice(0,40),stars:r.stars,note:typeof r.note==='string'?r.note.slice(0,300):'',at:Date.parse(r.updated_at)||0}))}
async function loadReqs(){
 const {data,error}=await sb.from('requests').select('id,user_id,title,url,created_at').order('created_at',{ascending:false}).limit(100);
 if(error)throw error;
 reqs=(data||[]).filter(r=>typeof r.title==='string').map(r=>({id:r.id,user_id:r.user_id,title:r.title.slice(0,120),at:Date.parse(r.created_at)||0}))}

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
   if(s.state==='added'&&mv)setMsg('msgAdded',mv.title);else if(typeof s.note==='string')setMsg('note',s.note);else setMsg('msgChecked');return}
  if(Date.now()<until)watchT=setTimeout(tick,15000);
  else setMsg('msgLater')};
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
  render();setStatus(isRate()?'hiRate':'hiVote',v);
  if(uid&&votes.some(x=>x.id===uid))queueSave();
  if(uid&&ratings.some(r=>r.uid===uid&&r.name!==v)){for(const r of ratings)if(r.uid===uid)r.name=v;renderRate();sb.from('ratings').update({name:v}).eq('user_id',uid).then(({error})=>{if(error)console.warn(error)})}
  return}
 if(e.target.id!=='rqf')return;
 e.preventDefault();
 const title=$('rq-title').value.trim(),url=$('rq-url').value.trim();
 if(!title){setMsg('mTitle');return}
 if(url&&!/^https:\/\/(www\.)?pathe\.nl\//.test(url)){setMsg('mLink');return}
 const dup=M.find(m=>norm(m.title)===norm(title));
 if(dup){setMsg('mDup',dup.title);cur=dup.id;location.hash=dup.id;render();return}
 if(!sb){setMsg('mNoSetup');return}
 if(!myName){setMsg('mName');askName();return}
 if(reqs.some(r=>r.user_id===uid&&norm(r.title)===norm(title))){setMsg('mAlready');return}
 setMsg('sending');
 try{await ensureUser();
  const {data,error}=await sb.from('requests').insert({title:title.slice(0,120),url:url.slice(0,300)||null,name:myName}).select('id').single();
  if(error)throw error;
  setMsg('mDone');
  e.target.reset();await loadReqs();renderAllButMe();if(data&&data.id!=null)watchRequest(String(data.id))}
 catch(err){if(/10 open requests|full/.test(err&&err.message||''))setMsg('note',err.message+'.');else setMsg('mFail')}});

/* ---------- language switch ---------- */
function applyLang(){
 document.documentElement.lang=lang;
 const each=(a,f)=>{for(const el of document.querySelectorAll('['+a+']'))f(el,t(el.getAttribute(a)))};
 each('data-t',(el,v)=>{el.textContent=v});each('data-th',(el,v)=>{el.innerHTML=v});each('data-tp',(el,v)=>{el.placeholder=v});each('data-ta',(el,v)=>{el.setAttribute('aria-label',v)});
 for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',b.dataset.lang===lang);
 setStatus(stat[0],...stat[1]);if(rqm)setMsg(rqm[0],...rqm[1])}
function setLang(l){
 if(!LANGS.includes(l)||l===lang)return;
 lang=l;try{localStorage.setItem('poll-lang',l)}catch(e){}
 if(outText)outText=picksText();
 const ni=$('nm'),typed=ni?ni.value:null;  // a half-typed name survives the switch
 applyLang();render();
 if(typed!=null&&$('nm'))$('nm').value=typed}

document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-k],[data-tab],[data-f],[data-day],[data-mode],[data-lang],[data-seat],#seat-start,[data-rm],[data-rate],[data-savenote],[data-unrate],[data-show],[data-back],#clear,#copy,#nm-edit');if(!t)return;
 if(t.dataset.lang){setLang(t.dataset.lang);return}
 if(t.id==='seat-start'){startGame();return}
 if(t.dataset.seat){const [i,j]=t.dataset.seat.split(',').map(Number);pickSeat(i,j);return}
 if(t.dataset.mode){cantM=t.dataset.mode==='cant'?cur:null;renderPanel();const b=$('panel').querySelector('[data-mode="'+t.dataset.mode+'"]');if(b)b.focus({preventScroll:true});return}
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
 if(t.dataset.rm){try{const {error}=await sb.from('requests').delete().eq('id',t.dataset.rm);if(error)throw error;await loadReqs();renderAllButMe()}catch(err){setMsg('mRmFail')}return}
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
 if(isRate()||isSeats())window.scrollTo({top:0});
 if(isIdle())setStatus(idleStatus());
 const ni=$('nm');if(!ni||(document.activeElement!==ni&&ni.value===myName))renderMe()});

/* ---------- boot ---------- */
applyLang();render();
(async()=>{
 try{await loadPoll(false);loaded=true}
 catch(e){console.warn(e);loaded=true;setStatus('loadMoviesFail')}
 if(!sb){rateReady=true;render();setStatus(configured?'':'showOnly');return}
 try{const {data:{session}}=await sb.auth.getSession();if(session)uid=session.user.id}catch(e){}
 try{await Promise.all([loadVotes(),loadReqs()]);
  setStatus(idleStatus())}
 catch(e){console.warn(e);setStatus('loadVotesFail')}
 try{await loadRatings()}catch(e){console.warn(e)}
 rateReady=true;render();
 sb.channel('poll')
  .on('postgres_changes',{event:'*',schema:'public',table:'votes'},()=>reloadSoon('votes'))
  .on('postgres_changes',{event:'*',schema:'public',table:'requests'},()=>reloadSoon('reqs'))
  .on('postgres_changes',{event:'*',schema:'public',table:'ratings'},()=>reloadSoon('ratings'))
  .subscribe();
})();
}
