const $ = id => document.getElementById(id);
const read = (key, fallback) => {try{return JSON.parse(localStorage.getItem('herbarium.'+key)) ?? fallback}catch{return fallback}};
const write = (key,value) => {try{localStorage.setItem('herbarium.'+key,JSON.stringify(value))}catch{}};
let saved = new Set(read('saved',[])), explored = new Set(read('explored',[])), score = Number(read('score',0)) || 0;
let limit=12;
let filter='All plants', savedOnly=false, mode='Name', selected=null, matched=new Set(), round=[], answerOrder=[];
const image = p => 'assets/'+p.id+'.jpg';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stats(){
 $('savedCount').textContent=saved.size;
 $('learnedCount').textContent=String(explored.size).padStart(2,'0');
 $('scoreCount').textContent=String(score).padStart(2,'0');
 $('plantCount').textContent=String(plants.length).padStart(2,'0');
}
function purposeGroup(p){
 const u=p.use.toLowerCase();
 if(/digest|bowel|fiber|nausea|appetite/.test(u))return 'Digestion';
 if(/sleep|stress|relax|evening|alertness|memory|fatigue/.test(u))return 'Mind & rest';
 if(/skin|throat|cold|cough/.test(u))return 'Skin & seasonal';
 if(/heart|pressure|glucose|joint|inflammation|menopause|urinary|liver|eye|immune|vitamin/.test(u))return 'Health research';
 return 'Culinary & aroma';
}
for(const label of ['Digestion','Mind & rest','Skin & seasonal','Health research','Culinary & aroma']){
 const o=document.createElement('option');o.value=label;o.textContent=label;$('purpose').append(o);
}
$('purpose').onchange=()=>{limit=12;renderLibrary()};
$('loadMore').onclick=()=>{limit+=12;renderLibrary()};
function renderFilters(){
 $('filters').innerHTML=['All plants','Flowers','Leaves','Roots','Seeds','Fruit','Other'].map(f=>'<button class="chip '+(filter===f?'active':'')+'" data-filter="'+f+'" aria-pressed="'+(filter===f)+'">'+f+'</button>').join('');
}
function renderLibrary(){
 renderFilters();
 const q=$('search').value.toLowerCase().trim();
 const purpose=$('purpose').value;
 const partGroup=p=>['Root','Rhizome'].includes(p.part)?'Roots':['Flowers','Flower spikes'].includes(p.part)?'Flowers':['Leaves','Seeds','Fruit'].includes(p.part)?p.part:'Other';
 const list=plants.filter(p=>(purpose==='All'||purposeGroup(p)===purpose)&&(!savedOnly||saved.has(p.id))&&(filter==='All plants'||partGroup(p)===filter)&&[p.name,p.latin,p.use,p.part,p.benefit].join(' ').toLowerCase().includes(q));
 $('plantGrid').innerHTML=list.slice(0,limit).map(p=>'<article class="card"><button class="card-image" data-open="'+p.id+'" aria-label="Study '+esc(p.name)+'"><img loading="lazy" src="'+image(p)+'" alt="'+esc(p.name)+' botanical photograph"></button><button class="fav" data-fav="'+p.id+'" aria-label="'+(saved.has(p.id)?'Remove saved ':'Save ')+p.name+'" aria-pressed="'+saved.has(p.id)+'">'+(saved.has(p.id)?'♥':'♡')+'</button><div class="card-body"><span class="tag">'+p.part+'</span><h3>'+p.name+'</h3><div class="latin">'+p.latin+'</div><p>'+p.clue+'.</p><button class="card-link" data-open="'+p.id+'">Study plant →</button></div></article>').join('');
 $('empty').hidden=!!list.length;
 $('loadMore').hidden=list.length<=limit;
 $('loadMore').textContent='Show more plants ('+Math.max(0,list.length-limit)+' remaining)';
 $('savedBtn').style.background=savedOnly?'#dce5c6':'';
 $('savedBtn').setAttribute('aria-pressed',savedOnly);
 stats();
}
function toggleSave(id){saved.has(id)?saved.delete(id):saved.add(id);write('saved',[...saved]);renderLibrary()}
let mastered=new Set(read('mastered',[])), currentId=null, viewIndex=0, zoomLevel=1;
function viewsFor(id){return (typeof galleryData!=='undefined'&&galleryData[id]?.views)||[{file:id+'.jpg',...credits[id]}]}
function viewSrc(v){return typeof galleryImages!=='undefined'?galleryImages[v.file]:'assets/'+v.file}
function bullet(text){return '<ul>'+String(text).split(/(?<=[.!?])\s+(?=[A-Z])/).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'}
function openDetail(id){
 const p=plants.find(x=>x.id===id);if(!p)return;
 currentId=id;viewIndex=0;explored.add(id);write('explored',[...explored]);stats();renderDetail();
 if(!$('detail').open)$('detail').showModal();
 $('detail').scrollTop=0;
}
function renderDetail(){
 const p=plants.find(x=>x.id===currentId),views=viewsFor(p.id),v=views[viewIndex],family=typeof galleryData!=='undefined'?galleryData[p.id]?.family:'';
 const index=plants.findIndex(x=>x.id===p.id);
 $('detailContent').innerHTML='<div class="profile-layout"><div class="profile-gallery"><button class="main-photo" id="expandPhoto" aria-label="Enlarge plant photograph"><img src="'+viewSrc(v)+'" alt="'+esc(p.name)+' view '+(viewIndex+1)+'"><span>⤢ Enlarge & zoom</span></button><div class="thumbs">'+views.map((w,i)=>'<button class="thumb '+(i===viewIndex?'active':'')+'" data-view="'+i+'" aria-label="View photograph '+(i+1)+'" aria-pressed="'+(i===viewIndex)+'"><img src="'+viewSrc(w)+'" alt=""></button>').join('')+'</div><p class="image-credit"><a href="'+v.photo+'" target="_blank" rel="noopener">'+esc(v.attribution)+'</a> · '+esc(v.license)+'</p></div><div class="profile-info"><div class="eyebrow"><i></i> PLANT '+String(index+1).padStart(2,'0')+' / '+plants.length+'</div><h2>'+esc(p.name)+'</h2><div class="latin">'+esc(p.latin)+'</div><div class="profile-tags"><span class="tag">'+esc(p.part)+'</span><span class="tag">'+esc(p.use)+'</span></div><div class="profile-tabs" id="profileTabs"><button data-tab="Identify" class="active">Identify</button><button data-tab="Uses">Health uses</button><button data-tab="Safety">Use & safety</button></div><div id="profilePanel"></div><div class="profile-actions"><button class="outline" id="masterBtn">'+(mastered.has(p.id)?'✓ Learned':'Mark as learned')+'</button><button class="outline" id="nextPlant">Next plant →</button></div></div></div>';
 $('expandPhoto').onclick=()=>openZoom();
 $('profileTabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)renderPanel(b.dataset.tab)};
 $('masterBtn').onclick=()=>{mastered.has(p.id)?mastered.delete(p.id):mastered.add(p.id);write('mastered',[...mastered]);$('masterBtn').textContent=mastered.has(p.id)?'✓ Learned':'Mark as learned'};
 $('nextPlant').onclick=()=>openDetail(plants[(index+1)%plants.length].id);
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{viewIndex=Number(b.dataset.view);const tab=document.querySelector('#profileTabs .active')?.dataset.tab||'Identify';renderDetail();renderPanel(tab)});
 renderPanel('Identify');
}
const familyNotes={
 Lamiaceae:'Many members have opposite leaves and square stems. Compare the flowers and leaf shape to distinguish species.',
 Asteraceae:'A flower head often contains many tiny individual florets. Look at the whole head and surrounding leaves.',
 Apiaceae:'Flowers often form umbrella-shaped clusters called umbels. Similar-looking wild members can be poisonous.',
 Zingiberaceae:'Members often grow from underground rhizomes and have long, sheathing leaves.',
 Rosaceae:'Flowers often have five petals. Leaf shape and fruit help distinguish species.',
 Plantaginaceae:'Some members have narrow flower spikes. Examine leaf veins and the plant base.',
 Fabaceae:'Many members have compound leaves and pea-like flowers. Look for the shape of the pods.',
 Ericaceae:'Many members have small bell-shaped flowers and woody stems.',
 Ranunculaceae:'Flowers and leaf arrangement vary widely. Some members are poisonous.',
 Asphodelaceae:'Many members have narrow leaves and flower stalks. Compare bulbs and flowers carefully.',
 Malvaceae:'Flowers often have a conspicuous central column of stamens.',
 Poaceae:'Grasses often have jointed stems and narrow leaves with parallel veins.'
};
function renderPanel(tab){
 const p=plants.find(x=>x.id===currentId),family=typeof galleryData!=='undefined'?galleryData[p.id]?.family:'';
 document.querySelectorAll('#profileTabs button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',b.dataset.tab===tab)});
 if(tab==='Identify'){
  $('profilePanel').innerHTML='<h3>Identification clues</h3>'+p.traits.map(t=>'<li>'+esc(t)+'</li>').join('').replace(/^/,'<ul>')+'</ul><h3>Field notes</h3><ul><li>Scientific name: '+esc(p.latin)+'</li>'+(family?'<li>Botanical family: '+esc(family)+'</li>':'')+'<li>Commonly used part: '+esc(p.part)+'</li></ul>'+(familyNotes[family]?'<h3>Family context</h3><p>'+esc(familyNotes[family])+'</p>':'')+'<p class="note">Compare several views. A photograph alone cannot confirm a wild plant is safe.</p>';
 }else if(tab==='Uses'){
  $('profilePanel').innerHTML='<h3>Health benefits & evidence</h3>'+bullet(p.benefit)+'<p class="note">Traditional uses and research findings vary by preparation. These are educational notes.</p><a class="ref" href="'+p.health+'" target="_blank" rel="noopener">'+(p.health.includes('pubmed')?'Search research on this plant':'Read health evidence')+' ↗</a>';
 }else{
  $('profilePanel').innerHTML='<h3>Preparation & use</h3>'+bullet(p.prep)+'<h3>Safety considerations</h3>'+bullet(p.caution)+'<p class="note">Check medicines, pregnancy and allergies with a healthcare professional before medicinal use.</p><a class="ref" href="'+p.bot+'" target="_blank" rel="noopener">Botanical reference ↗</a>';
 }
}
function openZoom(){zoomLevel=1;renderZoom();$('zoomDialog').showModal()}
function renderZoom(){
 const views=viewsFor(currentId),v=views[viewIndex],p=plants.find(x=>x.id===currentId);
 $('zoomImage').src=viewSrc(v);$('zoomImage').alt=p.name+' enlarged view';
 $('zoomImage').style.width=(zoomLevel*100)+'%';
 $('zoomLabel').textContent='View '+(viewIndex+1)+' / '+views.length+' · '+Math.round(zoomLevel*100)+'%';
 $('zoomCredit').innerHTML='<a href="'+v.photo+'" target="_blank" rel="noopener">'+esc(v.attribution)+'</a> · '+esc(v.license);
 $('zoomPrev').disabled=$('zoomNext').disabled=views.length<2;
 $('zoomOut').disabled=zoomLevel<=1;$('zoomIn').disabled=zoomLevel>=4;
}
function zoomStep(n){viewIndex=(viewIndex+n+viewsFor(currentId).length)%viewsFor(currentId).length;zoomLevel=1;renderZoom()}
$('zoomPrev').onclick=()=>zoomStep(-1);$('zoomNext').onclick=()=>zoomStep(1);
$('zoomIn').onclick=()=>{zoomLevel=Math.min(4,zoomLevel+.5);renderZoom()};
$('zoomOut').onclick=()=>{zoomLevel=Math.max(1,zoomLevel-.5);renderZoom()};
$('zoomClose').onclick=()=>$('zoomDialog').close();
$('zoomDialog').addEventListener('close',()=>renderDetail());
$('zoomDialog').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')zoomStep(-1);if(e.key==='ArrowRight')zoomStep(1)});
$('closeDetail').onclick=()=>$('detail').close();
$('detail').addEventListener('click',e=>{if(e.target===$('detail')){const r=$('detail').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('detail').close()}});
$('plantGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.fav)toggleSave(b.dataset.fav);if(b.dataset.open)openDetail(b.dataset.open)});
$('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=b.dataset.filter;limit=12;renderLibrary()}};
$('search').oninput=()=>{limit=12;renderLibrary()};
$('savedBtn').onclick=()=>{savedOnly=!savedOnly;limit=12;$('purpose').value='All';filter='All plants';$('search').value='';renderLibrary();location.hash='library'};
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newRound(){
 round=shuffle(plants).slice(0,4);answerOrder=shuffle(round);matched=new Set();selected=null;
 $('gameStatus').textContent='Select a photo to begin.';renderGame();
}
function renderGame(){
 $('modes').innerHTML=['Name','Description','Health use'].map(m=>'<button class="tab '+(mode===m?'active':'')+'" data-mode="'+m+'" aria-pressed="'+(mode===m)+'">'+m+'</button>').join('');
 $('photos').innerHTML=round.map((p,i)=>'<button class="photo-choice '+(selected===p.id?'selected ':'')+(matched.has(p.id)?'matched':'')+'" data-photo="'+p.id+'" aria-label="Photo '+(i+1)+'" '+(matched.has(p.id)?'disabled':'')+'><img src="'+image(p)+'" alt="Plant identification photo '+(i+1)+'"><span>Photo '+(i+1)+(matched.has(p.id)?' ✓':'')+'</span></button>').join('');
 $('answers').innerHTML=answerOrder.map(p=>'<button class="answer '+(matched.has(p.id)?'matched':'')+'" data-answer="'+p.id+'" '+(matched.has(p.id)?'disabled':'')+'>'+(mode==='Name'?p.name:mode==='Description'?p.clue:p.benefit)+(matched.has(p.id)?' ✓':'')+'</button>').join('');
 $('roundCount').textContent=matched.size+' / '+round.length+' matched';
}
$('modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(b&&b.dataset.mode!==mode){mode=b.dataset.mode;newRound()}};
$('newGame').onclick=newRound;
$('hintBtn').onclick=()=>{
 const p=round.find(x=>x.id===selected);
 $('gameStatus').textContent=p?'Hint: '+p.clue+'.':'Select a photo first to get a clue.';
};
$('photos').onclick=e=>{const b=e.target.closest('[data-photo]');if(!b||b.disabled)return;selected=b.dataset.photo;$('gameStatus').textContent='Now choose the matching '+mode.toLowerCase()+'.';renderGame()};
$('answers').onclick=e=>{
 const b=e.target.closest('[data-answer]');if(!b||b.disabled)return;
 if(!selected){$('gameStatus').textContent='Select a photo first.';return}
 if(b.dataset.answer===selected){
  matched.add(selected);selected=null;score++;write('score',score);stats();
  $('gameStatus').textContent=matched.size===round.length?'Round complete! Start a new round to keep practicing.':'Correct match. Choose another photo.';
  renderGame();
 }else{
  $('gameStatus').textContent='That match is incorrect. Look at the photo and try again.';
  b.classList.add('wrong');setTimeout(()=>b.classList.remove('wrong'),800);
 }
};
renderLibrary();newRound();

let flashQueue=shuffle(plants),flashIndex=0,flashShown=false;
function renderFlash(){
 const p=flashQueue[flashIndex];
 $('flashCard').innerHTML='<div class="flash-layout"><img src="'+image(p)+'" alt="Study card plant photograph"><div>'+(flashShown?'<h3>'+esc(p.name)+'</h3><p class="latin">'+esc(p.latin)+'</p><b>Health uses</b>'+bullet(p.benefit)+'<button class="card-link" id="flashProfile">Open full profile →</button>':'<h3>What plant is this?</h3><p>Recall its name, identifying features and a possible use.</p>')+'</div></div>';
 $('flashReveal').disabled=flashShown;$('flashAgain').disabled=!flashShown;$('flashKnown').disabled=!flashShown;
 $('flashStatus').textContent='Card '+(flashIndex+1)+' of '+flashQueue.length+' · '+mastered.size+' learned';
 if(flashShown)$('flashProfile').onclick=()=>openDetail(p.id);
}
function nextFlash(){flashIndex++;if(flashIndex>=flashQueue.length){flashQueue=shuffle(plants);flashIndex=0}flashShown=false;renderFlash()}
$('flashReveal').onclick=()=>{flashShown=true;renderFlash()};
$('flashAgain').onclick=()=>{flashQueue.push(flashQueue[flashIndex]);nextFlash()};
$('flashKnown').onclick=()=>{mastered.add(flashQueue[flashIndex].id);write('mastered',[...mastered]);nextFlash()};
$('flashNext').onclick=nextFlash;
renderFlash();

/* Guided lessons and review scheduling */
const dayNumber=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)};
let review=read('reviewSchedule',{}), lesson=read('dailyLesson',null);
const saveLesson=()=>{write('dailyLesson',lesson);write('reviewSchedule',review)};
function makeLesson(extra=false){
 const today=dayNumber(),previous=extra?(lesson?.queue||[]):[];
 const due=plants.filter(p=>review[p.id]&&review[p.id].due<=today&&!previous.includes(p.id)).sort((a,b)=>review[a.id].due-review[b.id].due);
 const fresh=plants.filter(p=>!review[p.id]&&!previous.includes(p.id));
 const other=plants.filter(p=>!due.includes(p)&&!fresh.includes(p)&&!previous.includes(p.id));
 const queue=[...due,...fresh,...other].slice(0,3).map(p=>p.id);
 lesson={day:today,queue,index:0,step:'identify',extra,missed:{},options:null};
 saveLesson();
}
if(!lesson||lesson.day!==dayNumber()||!Array.isArray(lesson.queue)||!lesson.queue.every(id=>plants.some(p=>p.id===id)))makeLesson();
function lessonAction(label,action,primary=true){return '<button class="'+(primary?'daily-action':'outline')+'" data-lesson="'+action+'">'+label+'</button>'}
function renderDaily(){
 const total=lesson.queue.length,finished=lesson.index>=total;
 $('dailyProgressLabel').textContent=finished?'Lesson complete':'Plant '+(lesson.index+1)+' of '+total;
 $('dailyMastered').textContent=Object.keys(review).length+' of '+plants.length+' studied';
 $('dailyProgress').style.width=(finished?100:100*lesson.index/Math.max(total,1))+'%';
 $('dailyFeedback').textContent='';
 if(finished){
  const due=plants.filter(p=>review[p.id]?.due<=dayNumber()).length;
  $('dailyContent').innerHTML='<div class="daily-result"><h3>Nicely done</h3><p>Your lesson is saved on this device. Reviews return as they become due.</p><p>'+(due?due+' plants are ready for review.':'You can practice more plants whenever you like.')+'</p></div>';
  $('dailyActions').innerHTML=lessonAction('Practice three more','extra')+'<a class="outline" href="#library">Browse library</a>';
  return;
 }
 const p=plants.find(x=>x.id===lesson.queue[lesson.index]);
 const views=viewsFor(p.id),quiz=lesson.step==='quiz'||lesson.step==='correct';
 const v=views[quiz&&views.length>1?1:0];
 let steps='<div class="daily-steps">'+['Identify','Health & safety','Quick check'].map((x,i)=>'<span class="'+((lesson.step==='identify'?0:lesson.step==='uses'?1:2)===i?'now':'')+'">'+(i+1)+' · '+x+'</span>').join('')+'</div>';
 let copy='',actions='';
 if(lesson.step==='identify'){
  copy='<h3>'+esc(p.name)+'</h3><div class="latin">'+esc(p.latin)+'</div><h4>Look for these features</h4><ul>'+p.traits.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><p class="note">Study the shape and arrangement of the plant parts.</p>';
  actions=lessonAction('Next · Health & safety','uses')+lessonAction('Full profile','profile',false);
 }else if(lesson.step==='uses'){
  copy='<h3>'+esc(p.name)+'</h3><h4>Health uses</h4>'+bullet(p.benefit)+'<h4>Safety</h4>'+bullet(p.caution);
  actions=lessonAction('Take the quick check','quiz')+lessonAction('Back','identify',false);
 }else{
  copy='<h3>Which plant is this?</h3><p>Try recognizing it from this view.</p><div class="daily-choices">'+(lesson.options||[]).map(id=>{const q=plants.find(x=>x.id===id);return '<button class="daily-choice '+(lesson.step==='correct'&&id===p.id?'correct':'')+'" data-choice="'+id+'" '+(lesson.step==='correct'?'disabled':'')+'>'+esc(q.name)+'</button>'}).join('')+'</div>';
  actions=lesson.step==='correct'?lessonAction('Continue →','next'):lessonAction('Show a clue','hint',false)+lessonAction('Review uses','uses',false);
 }
 $('dailyContent').innerHTML=steps+'<div class="daily-layout"><div><img class="daily-image" src="'+viewSrc(v)+'" alt="'+(quiz?'Plant identification challenge':esc(p.name))+'"><p class="image-credit"><a href="'+v.photo+'" target="_blank" rel="noopener">'+esc(v.attribution)+'</a> · '+esc(v.license)+'</p></div><div class="daily-copy">'+copy+'</div></div>';
 $('dailyActions').innerHTML=actions;
 if(lesson.step==='correct')$('dailyFeedback').textContent='Correct! Your review schedule has been updated.';
}
function startCheck(){
 const id=lesson.queue[lesson.index];
 if(!lesson.options)lesson.options=shuffle([id,...shuffle(plants.filter(p=>p.id!==id)).slice(0,3).map(p=>p.id)]);
 lesson.step='quiz';
}
$('dailyActions').onclick=e=>{
 const b=e.target.closest('[data-lesson]');if(!b)return;
 const action=b.dataset.lesson;
 if(action==='profile'){openDetail(lesson.queue[lesson.index]);return}
 if(action==='hint'){$('dailyFeedback').textContent='Clue: '+plants.find(p=>p.id===lesson.queue[lesson.index]).clue;return}
 if(action==='extra')makeLesson(true);
 else if(action==='quiz')startCheck();
 else if(action==='next'){lesson.index++;lesson.step='identify';lesson.options=null}
 else lesson.step=action;
 saveLesson();renderDaily();
};
$('dailyContent').onclick=e=>{
 const b=e.target.closest('[data-choice]');if(!b||lesson.step!=='quiz')return;
 const id=lesson.queue[lesson.index];
 if(b.dataset.choice!==id){
  lesson.missed[id]=true;b.classList.add('incorrect');b.disabled=true;
  $('dailyFeedback').textContent='Try again. Use the clue button if you need help.';
  saveLesson();return;
 }
 const old=review[id]||{level:0},level=lesson.missed[id]?0:Math.min(5,old.level+1);
 const intervals=[1,1,3,7,14,30];
 review[id]={level,due:dayNumber()+intervals[level],last:dayNumber()};
 mastered.add(id);write('mastered',[...mastered]);
 lesson.step='correct';saveLesson();renderDaily();
};
renderDaily();

/* Swipeable learning gallery and recall deck */
let learnIndex=Number(read('learnIndex',0))||0;
learnIndex=((learnIndex%plants.length)+plants.length)%plants.length;
function renderLearn(){
 const p=plants[learnIndex];
 $('learnPosition').textContent='Plant '+(learnIndex+1)+' of '+plants.length;
 $('learnSwipe').innerHTML='<img class="swipe-photo" src="'+image(p)+'" alt="'+esc(p.name)+' photograph" draggable="false"><div class="swipe-copy"><span class="tag">'+esc(p.part)+'</span><h3>'+esc(p.name)+'</h3><div class="latin">'+esc(p.latin)+'</div><h4>Health uses</h4>'+bullet(p.benefit)+'<h4>Identify it</h4><p>'+esc(p.clue)+'.</p><h4>Safety</h4>'+bullet(p.caution)+'</div>';
 $('learnStatus').textContent='Swipe left to continue, or right to revisit a plant.';
}
function moveLearn(n){
 learnIndex=(learnIndex+n+plants.length)%plants.length;write('learnIndex',learnIndex);renderLearn();
}
$('learnNext').onclick=()=>moveLearn(1);
$('learnPrev').onclick=()=>moveLearn(-1);
$('learnProfile').onclick=()=>openDetail(plants[learnIndex].id);

function freshDeck(cycle){return {cycle,queue:shuffle(plants).map(p=>p.id),counts:{}}}
let deck=read('swipeDeck',null),flipped=false;
const validIds=new Set(plants.map(p=>p.id));
if(!deck||!Array.isArray(deck.queue)||!deck.counts||deck.queue.some(id=>!validIds.has(id))||new Set(deck.queue).size!==deck.queue.length)deck=freshDeck(1);
const saveDeck=()=>write('swipeDeck',deck);
function renderDeck(message=''){
 const left=deck.queue.length,retired=plants.length-left;
 $('deckPosition').textContent='Deck cycle '+deck.cycle;
 $('deckProgress').textContent=retired+' of '+plants.length+' retired';
 $('deckBar').style.width=(100*retired/plants.length)+'%';
 $('deckControls').hidden=!left;
 $('deckCard').setAttribute('aria-pressed',String(flipped));
 if(!left){
  $('deckCard').innerHTML='<div class="daily-result"><h3>Deck complete</h3><p>Every plant reached three right swipes. Recycle the deck to begin another cycle.</p></div>';
  $('deckCard').setAttribute('aria-label','Deck complete');
  $('deckStatus').textContent='All cards retired for this cycle.';
  $('deckReset').textContent='Start next cycle';
  return;
 }
 const p=plants.find(x=>x.id===deck.queue[0]),known=deck.counts[p.id]||0;
 $('deckCard').setAttribute('aria-label',flipped?'Flip card to front':'Flip plant card to reveal answer');
 $('deckCard').innerHTML=flipped?
  '<div class="swipe-copy"><span class="tag">Answer · '+known+' / 3 known</span><h3>'+esc(p.name)+'</h3><div class="latin">'+esc(p.latin)+'</div><h4>Health uses</h4>'+bullet(p.benefit)+'<h4>Safety</h4>'+bullet(p.caution)+'<p class="flip-prompt">Tap to see the photo</p></div>':
  '<img class="swipe-photo" src="'+image(p)+'" alt="Unknown plant for identification practice" draggable="false"><div class="flip-prompt">Tap to reveal · '+known+' / 3 known</div>';
 $('deckStatus').textContent=message||'Swipe right if you know it, or left to see it again soon.';
 $('deckReset').textContent='Recycle deck';
 $('deckFlip').textContent=flipped?'Show photo':'Flip card';
}
function flipDeck(){if(!deck.queue.length)return;flipped=!flipped;renderDeck()}
function gradeDeck(known){
 if(!deck.queue.length)return;
 const id=deck.queue.shift(),p=plants.find(x=>x.id===id);
 let count=deck.counts[id]||0,message;
 if(known){
  count=Math.min(3,count+1);deck.counts[id]=count;
  if(count<3){deck.queue.push(id);message=p.name+' · '+count+'/3 known. It will return later.'}
  else{mastered.add(id);write('mastered',[...mastered]);message=p.name+' retired for this cycle.'}
 }else{
  deck.queue.splice(Math.min(3,deck.queue.length),0,id);
  message=p.name+' will return after a few cards.';
 }
 flipped=false;saveDeck();renderDeck(message);
}
function recycleDeck(){deck=freshDeck(deck.cycle+1);flipped=false;saveDeck();renderDeck('New cycle started.')}
$('deckFlip').onclick=flipDeck;
$('deckNo').onclick=()=>gradeDeck(false);
$('deckYes').onclick=()=>gradeDeck(true);
$('deckReset').onclick=()=>{
 if(!deck.queue.length){recycleDeck();return}
 const b=$('deckReset');
 if(b.dataset.confirm==='yes'){b.dataset.confirm='';recycleDeck();return}
 b.dataset.confirm='yes';b.textContent='Confirm recycle';$('deckStatus').textContent='Recycling resets right-swipe counts for this cycle. Tap Confirm recycle to continue.';
 setTimeout(()=>{if(b.dataset.confirm==='yes'){b.dataset.confirm='';b.textContent='Recycle deck'}},6000);
};

function enableSwipe(element,onSwipe,onTap){
 let start=null,dragging=false,ignoreClickUntil=0,locked=false;
 const clear=()=>{start=null;dragging=false;element.style.transform='';element.style.opacity='';element.style.transition=''};
 element.addEventListener('pointerdown',e=>{
  if(locked||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
  start={x:e.clientX,y:e.clientY,id:e.pointerId};
  try{element.setPointerCapture(e.pointerId)}catch{}
 });
 element.addEventListener('pointermove',e=>{
  if(!start||e.pointerId!==start.id)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(!dragging&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3)dragging=true;
  if(dragging){element.style.transition='none';element.style.transform='translateX('+dx*.55+'px) rotate('+dx*.015+'deg)'}
 });
 element.addEventListener('pointerup',e=>{
  if(!start||e.pointerId!==start.id)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(dragging&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)){
   ignoreClickUntil=Date.now()+450;locked=true;
   element.style.transition='transform .18s ease, opacity .18s ease';
   element.style.transform='translateX('+Math.sign(dx)*55+'px)';element.style.opacity='.35';
   setTimeout(()=>{clear();locked=false;onSwipe(Math.sign(dx))},180);
  }else{if(dragging)ignoreClickUntil=Date.now()+450;clear()}
 });
 element.addEventListener('pointercancel',clear);
 element.addEventListener('lostpointercapture',()=>{if(start&&!locked)clear()});
 element.addEventListener('click',e=>{
  if(Date.now()<ignoreClickUntil){e.preventDefault();e.stopPropagation();return}
  if(onTap&&!locked)onTap();
 });
}
enableSwipe($('learnSwipe'),direction=>moveLearn(direction<0?1:-1));
enableSwipe($('deckCard'),direction=>gradeDeck(direction>0),flipDeck);
$('learnSwipe').addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveLearn(e.key==='ArrowRight'?1:-1)}
});
$('deckCard').addEventListener('keydown',e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();flipDeck()}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();gradeDeck(e.key==='ArrowRight')}
});
renderLearn();renderDeck();saveDeck();
