const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plant=id=>allPlants.find(p=>p.id===id);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const today=()=>{let d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)};
const storageKey='herbarium.training.v1';
const initial=()=>({passed:{},studied:{},review:{},deck:null});
let progress=initial();
try{const saved=JSON.parse(localStorage.getItem(storageKey));if(saved)progress={...progress,...saved}}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(progress))}catch{}}
const btn=(label,act,id='',primary=true)=>'<button class="'+(primary?'btn':'secondary')+'" data-act="'+act+'" data-id="'+esc(id)+'">'+label+'</button>';
const link=(label,hash,primary=true)=>'<a class="'+(primary?'btn':'secondary')+'" href="#'+hash+'">'+label+'</a>';
const list=items=>'<ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const photo=(id,n=0)=>'assets/'+gallery[id].views[n%gallery[id].views.length].file+'?v=4';
const credit=(id,n=0)=>{let v=gallery[id].views[n%gallery[id].views.length];return '<p class="credit"><a href="'+esc(v.photo)+'" target="_blank" rel="noopener">'+esc(v.attribution)+'</a> · '+esc(v.license)+'</p>'};
const refs=p=>'<a class="ref" href="'+p.source+'" target="_blank" rel="noopener">'+esc(p.sourceName)+' ↗</a>';
const studied=i=>progress.studied[i]||[];
const unlocked=i=>i===0||i>=4||!!progress.passed[i-1];
const due=()=>allPlants.filter(p=>progress.review[p.id]&&progress.review[p.id].due<=today()).sort((a,b)=>progress.review[a.id].due-progress.review[b.id].due);
function recordReview(id,correct){
 const old=progress.review[id]||{level:0,last:0};
 if(correct&&old.last===today())return;
 const level=correct?Math.min(5,old.level+1):0;
 progress.review[id]={level,due:today()+[1,1,3,7,14,30][level],last:today()};
}
function dashboard(){
 let count=modules.filter((m,i)=>progress.passed[i]).length,next=modules.findIndex((m,i)=>!progress.passed[i]);
 const dueCount=due().length,reviewed=Object.keys(progress.review).filter(plant).length;
 return '<section class="hero"><div><div class="eyebrow">Personal learning program</div><h1>Your botanical training</h1><p>Learn '+allPlants.length+' plants through evidence, growing guidance, visual identification and spaced review.</p>'+link(next<0?'Review your training':'Continue training',next<0?'review':'lesson/'+next)+'<p class="hero-credit"><a href="'+gallery.cocoa.views[1].photo+'" target="_blank" rel="noopener">Cacao flower photo</a></p></div></section>'+
 '<div class="stats"><div class="stat"><b>'+count+'/'+modules.length+'</b><span>Levels passed</span></div><div class="stat"><b>'+reviewed+'/'+allPlants.length+'</b><span>Plants reviewed</span></div><div class="stat"><b>'+dueCount+'</b><span>Reviews due</span></div></div>'+
 '<div class="section-head section"><div><div class="eyebrow">Your curriculum</div><h2>Training path</h2></div></div><div class="modules">'+modules.map((m,i)=>{
 let done=!!progress.passed[i],open=unlocked(i);
 return '<article class="module"><span class="pill">LEVEL '+(i+1)+' · '+(done?'PASSED':open?'AVAILABLE':'LOCKED')+'</span><h3>'+esc(m.title)+'</h3><p>'+esc(m.desc)+'</p><div class="track"><div style="width:'+(done?100:100*m.ids.filter(x=>studied(i).includes(x)).length/m.ids.length)+'%"></div></div>'+(open?link(done?'Revisit level':'Study level','lesson/'+i,!done):'<span class="muted">Pass the previous level to unlock.</span>')+'</article>'
 }).join('')+'</div><section class="section panel"><div class="eyebrow">Evidence standards</div><h3>What makes the cut?</h3><p>Medicinal lessons link to research or clinical evidence summaries for a specific preparation and outcome. Houseplant lessons link to growing and pet-safety guides. Findings are often modest and do not establish a cure or guarantee benefit.</p><p class="note">This is a curated educational selection, not a formal clinical guideline. Wild identification requires a qualified local expert. Discuss medical use with a clinician.</p><div class="actions">'+link('Explore evidence gaps','evidence',false)+'</div></section>';
}
function galleryHTML(p,n=0){
 return '<button class="photo-button" data-act="zoom" data-id="'+p.id+'" data-n="'+n+'" aria-label="Enlarge '+esc(p.name)+' photograph"><img class="photo-main" src="'+photo(p.id,n)+'" alt="'+esc(p.name)+' view '+(n+1)+'"><span>Enlarge photo ↗</span></button><div class="thumbs">'+gallery[p.id].views.map((v,i)=>'<button class="'+(i===n?'active':'')+'" data-act="photo" data-id="'+p.id+'" data-n="'+i+'" aria-label="View photo '+(i+1)+'"><img src="'+photo(p.id,i)+'" alt=""></button>').join('')+'</div>'+credit(p.id,n);
}
function facts(p){
 const house=p.kind==='house',benefits=p.benefits||benefitsById[p.id]||[p.outcome];
 return '<div class="facts"><span class="pill">'+esc(p.status||'Human trial review')+'</span>'+
 (p.restricted?'<p class="note warn"><b>Clinical guidance needed.</b> Do not make or use a homemade preparation for this purpose.</p>':'')+
 '<h4>Identification</h4>'+list([p.cue,'Plant part or product: '+p.part,'Photos may show different parts of the plant.'])+
 '<h4>Benefits</h4>'+list(benefits)+
 (house?'<h4>Care</h4>'+list(p.care):'<h4>Evidence</h4>'+list(p.finding.split(/(?<=\.) /))+'<h4>Preparation studied</h4>'+list([p.form,p.practice]))+
 '<h4>'+(house?'Air quality':'Limitations')+'</h4>'+list([p.limit])+
 '<h4>Safety</h4>'+list([p.safety])+'<p>'+refs(p)+' · <a class="ref" href="'+p.safetySource+'" target="_blank" rel="noopener">Safety reference ↗</a></p></div>';
}
function profileHTML(p,n=0){
 return '<div class="study-layout"><div id="profileGallery">'+galleryHTML(p,n)+'</div><div><div class="eyebrow">Plant profile</div><h2>'+esc(p.name)+'</h2><p><i>'+esc(p.latin)+'</i></p>'+facts(p)+'</div></div>';
}
function openProfile(id){let p=plant(id);if(!p)return;$('profileBody').innerHTML=profileHTML(p);$('profileDialog').showModal()}
function updatePhoto(id,n){
 if($('profileDialog').open&&$('profileGallery'))$('profileGallery').innerHTML=galleryHTML(plant(id),n);
 else if($('lessonGallery'))$('lessonGallery').innerHTML=galleryHTML(plant(id),n);
}
let zoomId=null,zoomN=0,zoomScale=1;
function showZoom(id,n){zoomId=id;zoomN=n;zoomScale=1;renderZoom();if(!$('zoomDialog').open)$('zoomDialog').showModal()}
function renderZoom(){
 let views=gallery[zoomId].views;zoomN=(zoomN+views.length)%views.length;
 $('zoomImage').src=photo(zoomId,zoomN);$('zoomImage').alt=plant(zoomId).name+' photo '+(zoomN+1);
 $('zoomImage').style.width=zoomScale*100+'%';$('zoomLabel').textContent='Photo '+(zoomN+1)+' / '+views.length+' · '+Math.round(zoomScale*100)+'%';
 $('zoomCredit').innerHTML=credit(zoomId,zoomN);$('zoomOut').disabled=zoomScale<=1;$('zoomIn').disabled=zoomScale>=4;
}
$('zoomPrev').onclick=()=>{zoomN--;zoomScale=1;renderZoom()};
$('zoomNext').onclick=()=>{zoomN++;zoomScale=1;renderZoom()};
$('zoomIn').onclick=()=>{zoomScale=Math.min(4,zoomScale+.5);renderZoom()};
$('zoomOut').onclick=()=>{zoomScale=Math.max(1,zoomScale-.5);renderZoom()};
$('zoomClose').onclick=()=>$('zoomDialog').close();
$('closeProfile').onclick=()=>$('profileDialog').close();
let lessonIndex=0,lessonPos=0;
function lessonView(i){
 if(!modules[i]||!unlocked(i))return dashboard();
 lessonIndex=i;let m=modules[i];lessonPos=Math.min(lessonPos,m.ids.length-1);
 let id=m.ids[lessonPos],p=plant(id),done=studied(i);
 return '<div class="eyebrow">Level '+(i+1)+' · Study '+(lessonPos+1)+' of '+m.ids.length+'</div><h2>'+esc(m.title)+'</h2><p>'+esc(m.desc)+'</p><div class="steps">'+m.ids.map((x,j)=>'<span class="'+(j===lessonPos?'active':'')+'">'+(done.includes(x)?'✓ ':'')+esc(plant(x).name)+'</span>').join('')+'<span>Knowledge check</span></div>'+
 '<div class="panel study-layout"><div id="lessonGallery">'+galleryHTML(p)+'</div><div><h3>'+esc(p.name)+'</h3><p><i>'+esc(p.latin)+'</i></p>'+facts(p)+'</div></div>'+
 '<div class="actions">'+btn('← Previous','lessonPrev',i,false)+(lessonPos<m.ids.length-1?btn('Mark studied & next →','lessonNext',i):btn('Mark studied','markStudied',i))+ (m.ids.every(x=>done.includes(x))?link('Take level quiz','quiz/'+i):'')+link('Training path','training',false)+'</div>';
}
function markStudied(i){let id=modules[i].ids[lessonPos];progress.studied[i]=[...new Set([...studied(i),id])];save()}
let quiz=null;
function makeQuiz(ids,kind,level=null){
 let qs=[];
 for(let id of ids){
  let p=plant(id),others=shuffle(allPlants.filter(x=>x.id!==id)).slice(0,3);
  let view=gallery[id].views.length>1?1+Math.floor(Math.random()*(gallery[id].views.length-1)):0;
  qs.push({id,type:'photo',view,question:'Which plant is shown?',options:shuffle([p.name,...others.map(x=>x.name)]),answer:p.name,explain:p.cue});
  let peers=shuffle(allPlants.filter(x=>x.id!==id&&x.form!==p.form&&(x.kind==='house')===(p.kind==='house'))).slice(0,3);
  qs.push({id,type:'evidence',question:p.kind==='house'?'Which care tip fits '+p.name+'?':'Which preparation was studied for '+p.name+'?',options:shuffle([p.form,...peers.map(x=>x.form)]),answer:p.form,explain:(p.kind==='house'?p.care.join(' '):p.finding)+' '+p.limit});
 }
 quiz={kind,level,questions:shuffle(qs),index:0,answers:[],selected:null,finished:false};
 location.hash='quiz-run';render();
}
function quizView(){
 if(!quiz)return '<div class="panel"><h2>No active quiz</h2>'+link('Training path','training')+'</div>';
 if(quiz.finished){
  let score=quiz.answers.filter(a=>a.correct).length,total=quiz.questions.length,pass=score>=Math.ceil(total*.75);
  return '<div class="quiz-box panel"><div class="eyebrow">Knowledge check complete</div><h2>'+score+' / '+total+' correct</h2><p>'+(quiz.kind==='level'?(pass?'Level passed. Continue with any available lesson.':'Review the lesson and try again. A score of at least 75% passes the level.'):'Your review schedule has been updated.')+'</p>'+quiz.answers.map((a,i)=>!a.correct?'<div class="note warn"><b>'+esc(plant(quiz.questions[i].id).name)+'</b><br>'+esc(quiz.questions[i].explain)+'</div>':'').join('')+
 '<div class="actions">'+link('Training path','training')+(quiz.kind==='level'&&!pass?link('Review lesson','lesson/'+quiz.level,false):'')+link('Review queue','review',false)+'</div></div>';
 }
 let q=quiz.questions[quiz.index],p=plant(q.id),answered=quiz.selected!==null;
 return '<div class="quiz-box panel"><div class="eyebrow">Knowledge check · '+(quiz.index+1)+' of '+quiz.questions.length+'</div><div class="track"><div style="width:'+100*quiz.index/quiz.questions.length+'%"></div></div><h3>'+esc(q.question)+'</h3>'+
 (q.type==='photo'?'<img class="quiz-photo" src="'+photo(q.id,q.view)+'" alt="Unknown plant for identification"><div '+(answered?'':'hidden')+'>'+credit(q.id,q.view)+'</div>':'')+
 '<div class="choices">'+q.options.map((o,i)=>'<button class="choice '+(answered?(o===q.answer?'correct':o===quiz.selected?'wrong':''):'')+'" data-act="answer" data-id="'+i+'" '+(answered?'disabled':'')+'>'+esc(o)+'</button>').join('')+'</div>'+
 (answered?'<div class="note '+(quiz.selected===q.answer?'':'warn')+'" role="status"><b>'+(quiz.selected===q.answer?'Correct':'Correct answer · '+esc(q.answer))+'</b><p>'+esc(q.explain)+'</p></div><div class="actions">'+btn('Continue →','quizNext')+'</div>':'<p class="muted">Choose one answer to see the explanation.</p>')+'</div>';
}
function answer(i){
 if(!quiz||quiz.selected!==null)return;
 let q=quiz.questions[quiz.index];quiz.selected=q.options[i];quiz.answers.push({correct:quiz.selected===q.answer});render();
}
function nextQuestion(){
 if(!quiz||quiz.selected===null)return;
 quiz.index++;quiz.selected=null;
 if(quiz.index>=quiz.questions.length){
  quiz.finished=true;
  let score=quiz.answers.filter(a=>a.correct).length;
  if(quiz.kind==='level'&&score>=Math.ceil(quiz.questions.length*.75))progress.passed[quiz.level]=true;
  for(let id of new Set(quiz.questions.map(q=>q.id))){
   let ok=quiz.questions.every((q,i)=>q.id!==id||quiz.answers[i].correct);recordReview(id,ok);
  }
  save();
 }
 render();
}
const purposes=[
 ['cholesterol','Cholesterol',['psyllium','oats','barley','flax','garlic','soy']],
 ['bowel','Constipation and IBS',['psyllium','peppermint']],
 ['urinary','Urinary prevention',['cranberry']],
 ['pressure','Blood pressure',['cocoa']],
 ['pain','Nerve pain',['chili']],
 ['veins','Vein symptoms',['horsechestnut']],
 ['mood','Mood',['hypericum']],
 ['oxidation','Oxidative stress',['greentea']],
 ['nausea','Nausea',['ginger']],
 ['skin','Skin studies',['aloe','teatree','greentea']],
 ['house','Indoor growing',['spider','parlor','areca','castiron']]
];
function library(){
 return '<div class="eyebrow">Evidence and care library</div><h2>Plant profiles</h2><p>Explore '+allPlants.length+' plants. Benefits, evidence and safety appear in separate sections.</p><div class="library-filters"><input type="search" id="search" placeholder="Search plants or purposes" aria-label="Search plants"><select id="purpose" aria-label="Filter by purpose"><option value="">All purposes</option>'+purposes.map(([id,label])=>'<option value="'+id+'">'+esc(label)+'</option>').join('')+'</select><select id="kind" aria-label="Filter by plant category"><option value="">All categories</option><option value="medicinal">Medicinal plants</option><option value="house">Houseplants</option></select></div><p><a class="ref" href="#evidence">Explore uses with uncertain evidence →</a></p><div class="tiles section" id="tiles">'+tiles(allPlants)+'</div>';
}
function tiles(ps){return ps.map(p=>'<button class="plant-tile" data-act="profile" data-id="'+p.id+'"><img loading="lazy" src="'+photo(p.id)+'" alt=""><div class="tile-copy"><span class="pill">'+esc(p.status||'Human trial review')+'</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.outcome)+'</p></div></button>').join('')}
function evidenceView(){
 const gaps=[
  {title:'Turmeric and knee arthritis',status:'Uncertain benefit',text:'A recent Cochrane review found little or no improvement in pain, function or quality of life compared with placebo. The studies used different supplements and were small.',url:'https://www.cochrane.org/evidence/CD014683_what-are-benefits-and-risks-turmeric-curcuma-longa-supplements-people-osteoarthritis',source:'Cochrane turmeric review'},
  {title:'Boswellia and knee arthritis',status:'Mixed findings',text:'A systematic review found no significant overall effect across comparisons. Some placebo subgroups favored the extracts. More high-quality studies are needed.',url:'https://pubmed.ncbi.nlm.nih.gov/39314013/',source:'Boswellia systematic review'},
  {title:'Lavender and anxiety or sleep',status:'Insufficient certainty',text:'Some studies of oral lavender products suggest anxiety relief. Study limitations prevent firm conclusions. Evidence for aromatherapy and sleep is unclear.',url:'https://www.nccih.nih.gov/health/lavender',source:'NCCIH lavender evidence summary'},
  {title:'Dandelion and common daisy',status:'Insufficient human evidence',text:'Traditional uses and laboratory studies do not establish clinical benefits. Dandelion has a small amount of human research; common daisy lacks convincing clinical evidence.',url:'https://www.nccih.nih.gov/health/dandelion/',source:'NCCIH dandelion summary'}
 ];
 return '<div class="eyebrow">Research literacy</div><h2>Evidence gaps</h2><p>These uses have been studied, but findings remain uncertain. An absence of convincing evidence does not prove a treatment cannot work.</p><div class="modules">'+gaps.map(g=>'<article class="module"><span class="pill">'+esc(g.status)+'</span><h3>'+esc(g.title)+'</h3><p>'+esc(g.text)+'</p><a class="ref" href="'+g.url+'" target="_blank" rel="noopener">'+esc(g.source)+' ↗</a></article>').join('')+'</div><div class="actions">'+link('Training path','training',false)+'</div>';
}
function reviewView(){
 let d=due();
 return '<div class="eyebrow">Spaced repetition</div><h2>Review queue</h2><p>Reviews return after 1, 3, 7, 14 and 30 days as you answer correctly. Missed plants return the next day.</p><div class="panel"><h3>'+d.length+' due today</h3>'+
 (d.length?list(d.map(p=>p.name))+btn('Start due review','reviewStart','due'):'<p>No scheduled reviews are due. Complete a level to build your queue.</p>')+
 '<div class="actions">'+btn('Practice four plants','reviewStart','practice',false)+link('Training path','training',false)+'</div></div>';
}
function startReview(type){
 let ids=type==='due'?due().slice(0,4).map(p=>p.id):shuffle(allPlants).slice(0,4).map(p=>p.id);
 if(ids.length)makeQuiz(ids,'review');
}
function freshDeck(cycle){return {cycle,queue:shuffle(allPlants).map(p=>p.id),counts:{}}}
if(!progress.deck||!Array.isArray(progress.deck.queue)||!progress.deck.counts||progress.deck.queue.some(id=>!plant(id)))progress.deck=freshDeck(1);
else {
 let d=progress.deck,missing=allPlants.filter(p=>!d.queue.includes(p.id)&&(d.counts[p.id]||0)<3).map(p=>p.id);
 if(missing.length){d.queue.push(...shuffle(missing));save()}
}
let flipped=false;
function deckView(){
 let d=progress.deck,id=d.queue[0],p=plant(id),retired=allPlants.length-d.queue.length;
 return '<div class="eyebrow">Active recall</div><h2>Study deck</h2><p>Tap to reveal. Swipe right if you know the plant and left if you need another look. Three right swipes retire a card for this cycle.</p><div class="center"><div class="steps"><span>Cycle '+d.cycle+'</span><span>'+retired+' / '+allPlants.length+' retired</span></div><div class="track"><div style="width:'+100*retired/allPlants.length+'%"></div></div>'+
 (p?'<div class="deck-card" id="deckCard" role="button" tabindex="0" aria-label="Flip study card">'+(flipped?'<div class="facts"><span class="pill">Answer</span><h3>'+esc(p.name)+'</h3><p><i>'+esc(p.latin)+'</i></p><h4>Benefits</h4>'+list(p.benefits||benefitsById[p.id]||[p.outcome])+'<h4>Evidence and limits</h4>'+list([p.finding,p.limit])+'<h4>'+(p.kind==='house'?'Care':'Studied form')+'</h4>'+list(p.care||[p.form])+ '<h4>Safety</h4>'+list([p.safety])+'</div>':'<img src="'+photo(id)+'" alt="Unknown plant"><div class="hint">Tap to reveal · '+(d.counts[id]||0)+'/3 known</div>')+'</div><div class="actions">'+btn('← Need practice','deckNo','',false)+btn(flipped?'Show photo':'Flip card','flip','',false)+btn('Know it →','deckYes')+'</div>':'<div class="panel"><h3>Deck complete</h3><p>All plants reached three right swipes.</p></div>')+
 '<div class="actions">'+btn(p?'Recycle deck':'Start next cycle','recycle','',false)+'</div><p id="deckMessage" class="feedback" role="status"></p></div>';
}
function gradeDeck(known){
 let d=progress.deck,id=d.queue.shift();if(!id)return;
 if(known){d.counts[id]=(d.counts[id]||0)+1;if(d.counts[id]<3)d.queue.push(id)}
 else d.queue.splice(Math.min(2,d.queue.length),0,id);
 flipped=false;save();render();
 if($('deckMessage'))$('deckMessage').textContent=known?(d.counts[id]>=3?'Card retired for this cycle.':'Known once more. It will return later.'):'Card will return after a few others.';
}
function flip(){if(!progress.deck.queue.length)return;flipped=!flipped;render();$('deckCard')?.focus()}
let recyclePending=false;
function recycle(){
 if(progress.deck.queue.length&&!recyclePending){recyclePending=true;$('deckMessage').textContent='Tap Recycle deck again to reset this cycle.';return}
 progress.deck=freshDeck(progress.deck.cycle+1);flipped=false;recyclePending=false;save();render();
}
function render(){
 let route=(location.hash.slice(1)||'training').split('/'),page=route[0],i=Number(route[1]);
 let html;
 if(page==='lesson'){html=lessonView(Number.isInteger(i)?i:0)}
 else if(page==='library')html=library();
 else if(page==='review')html=reviewView();
 else if(page==='evidence')html=evidenceView();
 else if(page==='deck')html=deckView();
 else if(page==='quiz-run')html=quizView();
 else html=dashboard();
 $('main').innerHTML=html;
 let nav=page==='lesson'||page==='quiz-run'?(page==='quiz-run'&&quiz?.kind==='review'?'review':'training'):page;
 document.querySelectorAll('.nav a').forEach(a=>{a.classList.toggle('active',a.getAttribute('href')==='#'+nav);if(a.classList.contains('active'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if($('search')){
  const filter=()=>{let q=$('search').value.toLowerCase(),purpose=purposes.find(x=>x[0]===$('purpose').value),kind=$('kind').value;
   $('tiles').innerHTML=tiles(allPlants.filter(p=>(!purpose||purpose[2].includes(p.id))&&(!kind||(p.kind||'medicinal')===kind)&&[p.name,p.latin,p.outcome].join(' ').toLowerCase().includes(q)))||'<p>No plants found.</p>'};
  $('search').oninput=filter;$('purpose').onchange=filter;$('kind').onchange=filter;
 }
 if(page==='deck')bindSwipe();
}
function bindSwipe(){
 let el=$('deckCard');if(!el)return;
 let start=null,skip=0;
 el.onpointerdown=e=>{if(!e.isPrimary||e.pointerType==='mouse'&&e.button!==0)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};try{el.setPointerCapture(e.pointerId)}catch{}};
 el.onpointerup=e=>{if(!start||start.id!==e.pointerId)return;let dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4){skip=Date.now()+500;gradeDeck(dx>0)}};
 el.onpointercancel=()=>{start=null};
 el.onclick=()=>{if(Date.now()>skip)flip()};
 el.onkeydown=e=>{if(['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')gradeDeck(e.key==='ArrowRight');else flip()}};
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 let a=b.dataset.act,id=b.dataset.id,n=Number(b.dataset.n)||0;
 if(a==='profile')openProfile(id);
 else if(a==='photo')updatePhoto(id,n);
 else if(a==='zoom')showZoom(id,n);
 else if(a==='lessonPrev'){lessonPos=Math.max(0,lessonPos-1);render()}
 else if(a==='lessonNext'){markStudied(Number(id));lessonPos=Math.min(modules[id].ids.length-1,lessonPos+1);render()}
 else if(a==='markStudied'){markStudied(Number(id));render()}
 else if(a==='answer')answer(Number(id));
 else if(a==='quizNext')nextQuestion();
 else if(a==='reviewStart')startReview(id);
 else if(a==='flip')flip();
 else if(a==='deckNo'||a==='deckYes')gradeDeck(a==='deckYes');
 else if(a==='recycle')recycle();
});
window.addEventListener('hashchange',()=>{
 let route=location.hash.slice(1);
 if(route.startsWith('lesson/'))lessonPos=0;
 render();window.scrollTo(0,0);
});
document.addEventListener('click',e=>{
 let b=e.target.closest('a[href^="#quiz/"]');if(!b)return;
 e.preventDefault();let i=Number(b.getAttribute('href').split('/')[1]);
 if(unlocked(i)&&modules[i].ids.every(id=>studied(i).includes(id)))makeQuiz(modules[i].ids,'level',i);
});
render();
