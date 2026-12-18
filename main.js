'use strict';
const $ = s=>document.querySelector(s);
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
// Cached copies of the original HTML still use separate files.
const artSrc = file => window.quizArt ? window.quizArt[file] : 'art/'+file;
const faceFile = id => (id===7 ? 'p7' : 'cast'+id)+'.webp';
const avatar = id => {
 const file=faceFile(id);
 return '<img alt="" class="avatar" data-art="'+file+'" src="'+artSrc(file)+'">';
};
const main=$('#main'), dialog=$('#modal'), sound=$('#sound');
$('#start span').textContent='开始测试';
for (const button of document.querySelectorAll('button[disabled]')) button.disabled=false;
const home=main.innerHTML;

// All screens work from the inline previews. Upgrade at most two visible or
// upcoming pictures at once, without making navigation wait for the network.
const sources=window.quizSources || {};
const inFlight=new Set(), retryAt=new Map();
let wanted=[];
function refreshArt(){
 const next=new Set();
 const collect=root=>root.querySelectorAll('img[data-art]').forEach(el=>next.add(el.dataset.art));
 if(dialog.open)collect(dialog);
 collect(main);
 if(document.body.dataset.screen==='quiz' && step+1<scenes.length){
  next.add(faceFile(scenes[step+1].art));
 }
 if(document.body.dataset.screen==='result')next.add('cover.jpg');
 wanted=[...next];
 pumpArt();
}
function pumpArt(){
 while(inFlight.size<2 && wanted.length){
  const file=wanted.shift();
  if(!sources[file] || inFlight.has(file) || retryAt.get(file)>Date.now())continue;
  inFlight.add(file);
  upgradeArt(file).catch(()=>{
   retryAt.set(file,Date.now()+15000);
  }).finally(()=>{
   inFlight.delete(file);
   pumpArt();
  });
 }
}
async function upgradeArt(file){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),file==='cover.jpg'?45000:15000);
 try{
  for(const url of sources[file]){
   let src;
   try{
    const response=await fetch(url,{signal:controller.signal,priority:'low'});
    if(!response.ok)continue;
    src=URL.createObjectURL(await response.blob());
    await decodeArt(src);
   }catch(error){
    if(src)URL.revokeObjectURL(src);
    if(controller.signal.aborted)throw error;
    continue; // The next candidate can still work if AVIF failed.
   }
   // Keep one decoded source per file for navigation and offline canvas export.
   window.quizArt[file]=src;
   delete sources[file];
   document.querySelectorAll('img[data-art]').forEach(el=>{
    if(el.dataset.art===file)el.src=src;
   });
   return;
  }
  throw new Error('No compatible image');
 }finally{clearTimeout(timer)}
}
window.addEventListener('online',()=>{retryAt.clear();refreshArt()});
dialog.addEventListener('close',refreshArt);
let picks=[], step=0, busy=false, hideToast;
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
const preferenceKey='wolf-s4-session-v1';
const nameCodes = 'ABCDEFGH';
function notify(s){
 const toast=$('.toast');toast.textContent=s;toast.classList.add('visible');
 clearTimeout(hideToast);hideToast=setTimeout(()=>toast.classList.remove('visible'),2050);
}
// Keep one player across question changes. Don't fetch any audio until the user opts in.
const music = new Audio();
music.preload = 'none';
music.loop = true;
let musicOn = false, playId = 0;
function setMusicButton(on) {
 musicOn = on;
 sound.setAttribute('aria-pressed',String(on));
 sound.title = on ? '关闭背景音乐' : '开启背景音乐';
 sound.setAttribute('aria-label',sound.title);
 sound.innerHTML = icon(on?'speaker':'mute');
}
function pauseMusic(){
 ++playId;
 music.pause();
}
function musicFailed(){
 if(!musicOn)return;
 pauseMusic();
 setMusicButton(false);
 notify('音乐暂时无法播放，轻点右上角可重试');
}
async function playMusic(){
 if(!musicOn || document.hidden || !music.paused)return;
 const id = ++playId;
 try{
  if(!music.src || music.error) music.src = 'music/night-shuffle.mp3';
  await music.play();
 }catch{
  if(id === playId)musicFailed();
 }
}
sound.onclick=()=>{
 setMusicButton(!musicOn);
 if(musicOn)playMusic();
 else pauseMusic();
};
music.addEventListener('error',musicFailed);
document.addEventListener('visibilitychange',()=>document.hidden ? pauseMusic() : playMusic());
window.addEventListener('pagehide',pauseMusic);
window.addEventListener('pageshow',playMusic);
function render(screen,html){
 document.body.dataset.screen=screen;
 main.innerHTML=html;
 window.scrollTo(0,0);
 const heading=main.querySelector('[tabindex="-1"]');
 if(heading) heading.focus({preventScroll:true});
 refreshArt();
 try{
 if(screen==='home'){
  if($('.hero'))$('.hero').src=artSrc('cover.jpg');
  sessionStorage.removeItem(preferenceKey);
 }
 else sessionStorage.setItem(preferenceKey,JSON.stringify({screen,step,picks}));
 }catch{}
}
function start(){
 picks=[];step=0;busy=false;question();
}
function question(){
 const s=scenes[step];
 render('quiz',`<section class="stage"><div class="test">
 <div class="qNav"><button id="undo" class="mini">${icon('back')}${step?'上一题':'首页'}</button>
 <div class="progress" aria-hidden="true">${scenes.map((_,i)=>'<i class="'+(i<=step?'lit':'')+'"></i>').join('')}</div>
 <div class="count"><strong>0${step+1}</strong> / 08</div></div>
 <div class="paper question">
 <div class="ribbon">${icon('paw')}${s.chapter}</div>${avatar(s.art)}
 <h1 tabindex="-1"><span class="sr">第${step+1}题，共8题。</span>${s.q}</h1>
 <div class="options">${s.options.map(([label],i)=>`<button class="option${picks[step]===i?' prior':''}" data-choice="${i}"><b>${nameCodes[i]}</b><span>${label}</span></button>`).join('')}</div>
 </div></div></section>`);
 $('#undo').onclick=()=>{
  if(busy)return;
  if(!step){render('home',home);$('#start').focus({preventScroll:true});return}
  step--;question();
 };
 main.querySelectorAll('.option').forEach(b=>b.onclick=()=>{
  if(busy)return;
  busy=true;
  main.querySelectorAll('.option').forEach(opt=>{opt.disabled=true;opt.classList.remove('prior')});
  b.classList.add('chosen');picks[step]=Number(b.dataset.choice);
  setTimeout(()=>{
   busy=false;step++;
   if(step<scenes.length) question();
   else result();
  },reduced.matches?80:320);
 });
}
function result(){
 const r=assess(picks), p=people[r.id];
 render('result',`<section class="stage"><div class="results">
 <article class="paper result">
 <div class="stamp">${icon('paw')}你的狼人杀人格</div>
 <div class="reveal">${avatar(r.id)}
 <div><h1 tabindex="-1">${p.type}</h1><p><b>${p.name}</b> 同款</p></div></div>
 <h2>“${p.line}”</h2><p class="bio">${p.bio}</p>
 <div class="moment"><span>你的名场面 · ${r.chapter}</span><p>${r.highlight}</p></div>
 <div class="mate">${avatar(p.buddy)}<span>最佳搭子</span><strong>${people[p.buddy].name}</strong><button class="why">查看锦囊</button></div>
 </article>
 <div class="actions"><button class="gold" id="poster">${icon('save')}保存人格卡</button></div>
 <button id="again" class="ghost">${icon('replay')}再测一次</button>
 <p class="note">粉丝自制 · 仅供娱乐</p></div></section>`);
 $('#again').onclick=start;
 $('.why').onclick=()=>profile(r.id,false);
 $('#poster').onclick=()=>poster(r);
}
function popup(title,html,extra=''){
 dialog.className=extra;
 dialog.innerHTML=`<div class="modalHead"><h2 id="modal-title">${title}</h2><button class="close" aria-label="关闭">${icon('close')}</button></div>${html}`;
 $('.close').onclick=()=>dialog.close();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 refreshArt();
}
dialog.onclick=e=>{
 const box=dialog.getBoundingClientRect();
 if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close();
};
function album(){
 popup('人格图鉴',`<div class="gallery">${people.map((p,i)=>`<button class="person" data-id="${i}">${avatar(i)}<span><b>${p.type}</b>${p.name}</span></button>`).join('')}</div>
 <p class="foot">点击头像看搭子 · 粉丝自制，纯属娱乐</p>`);
 dialog.querySelectorAll('.person').forEach(el=>el.onclick=()=>profile(+el.dataset.id,true));
}
function profile(id,isAlbum){
 const p=people[id];
 popup(isAlbum?'人格图鉴':'本局锦囊',`<div class="detail">${avatar(id)}<h3>${p.name} · ${p.type}</h3>
 <b>${p.style}　/　最佳搭子 · ${people[p.buddy].name}</b><p>${p.bio}</p>
 <div class="moment"><span>下局小提示</span><p>${p.tip}</p></div>
 <button class="gold return">${isAlbum?'返回图鉴':'知道了'}</button></div>`);
 $('.return').onclick=isAlbum?album:()=>dialog.close();
}
$('#album').onclick=album;
main.addEventListener('click',e=>{if(e.target.closest('#start'))start()});
document.addEventListener('keydown',e=>{
 if(dialog.open||busy||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(document.body.dataset.screen==='quiz'){
  if(/^[1-4]$/.test(e.key))main.querySelectorAll('.option')[Number(e.key)-1].click();
  else if(e.key==='ArrowLeft')$('#undo').click();
 }
});
function init(){
 const coords=[[7,17],[16,8],[23,74],[40,10],[42,30],[60,6],[72,14],[85,12],[97,25],[5,38],[69,29],[92,34],[35,8],[94,19]];
 $('.sparks').innerHTML=coords.map(([x,y],i)=>`<i style="left:${x}%;top:${y}%;--s:${i%3*4+7}px;--delay:-${i*.41}s"></i>`).join('');
 try{
  const old=JSON.parse(sessionStorage.getItem(preferenceKey));
  if(!old||!Array.isArray(old.picks)||!old.picks.every(n=>Number.isInteger(n)&&n>=0&&n<4)||old.picks.length>8)return;
  picks=old.picks;
  if(old.screen==='quiz'&&Number.isInteger(old.step)&&old.step>=0&&old.step<8&&old.step<=picks.length){step=old.step;question()}
  else if(old.screen==='result'&&picks.length===8){step=8;result()}
 }catch{}
}
init();
refreshArt();

function decodeArt(src){
 return new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;
 });
}
async function poster(r){
 const p=people[r.id], file=p.name+'同款-'+p.type+'.png';
 const button=$('#poster');
 if(button.disabled)return;
 button.disabled=true;
 try{
  const [cover,face,mate]=await Promise.all(['cover.jpg',faceFile(r.id),faceFile(p.buddy)].map(path=>decodeArt(artSrc(path))));
  const c=document.createElement('canvas');c.width=1080;c.height=1536;
  const g=c.getContext('2d'), ink='#141232', paper='#fff4d8';
  function box(x,y,w,h,r,color){
   g.fillStyle=color;g.beginPath();g.moveTo(x+r,y);
   g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
   g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill();
  }
  function style(size,weight,align,color){
   g.font=weight+' '+size+'px system-ui, "PingFang SC","Microsoft YaHei", sans-serif';
   g.fillStyle=color;g.textAlign=align;
  }
  function words(s,x,y,size,weight=700,align='center',color=ink,limit=900){
   style(size,weight,align,color);g.fillText(s,x,y,limit);
  }
  function para(s,x,y,size,limit,lineHeight){
   style(size,550,'left',ink);
   let line='';
   for(const ch of s){
    if(g.measureText(line+ch).width>limit&&!/[。，？！、”]/.test(ch)){
     g.fillText(line,x,y);line='';y+=lineHeight;
    }
    line+=ch;
   }
   g.fillText(line,x,y);
  }
  g.fillStyle='#0d155f';g.fillRect(0,0,1080,1536);
  const band=cover.naturalHeight*.333;
  // The heading occupies the upper third of the supplied poster.
  g.drawImage(cover,0,0,cover.naturalWidth,band,60,0,960,426);
  const edges=g.createLinearGradient(60,0,1020,0);
  edges.addColorStop(0,'#0d155f');edges.addColorStop(.08,'rgba(13,21,95,0)');
  edges.addColorStop(.92,'rgba(13,21,95,0)');edges.addColorStop(1,'#0d155f');
  g.fillStyle=edges;g.fillRect(60,0,960,426);
  const shade=g.createLinearGradient(0,410,0,426);
  shade.addColorStop(0,'rgba(13,21,95,0)');shade.addColorStop(1,'#0d155f');
  g.fillStyle=shade;g.fillRect(0,410,1080,16);
  box(62,446,956,1028,64,ink);box(68,452,944,1014,58,'#d89445');box(68,452,944,998,58,paper);
  g.drawImage(face,106,437,330,330);
  words('我的狼人杀人格',708,539,36,750,'center','#4e4594');
  words(p.type,711,668,115,1000,'center','#ffcd31',520);
  words(p.type,708,658,115,1000,'center',ink,520);
  words(p.name+' 同款',708,731,48,850,'center','#473897');
  words('“'+p.line+'”',540,831,49,850,'center',ink,844);
  para(p.bio,126,914,38,810,57);
  box(121,1124,838,126,26,'#ffe39a');
  words('我的名场面 · '+r.chapter,148,1172,32,800,'left','#754415');
  words(r.highlight,148,1225,36,750,'left',ink,776);
  g.drawImage(mate,132,1274,144,144);
  words('最佳搭子',310,1335,32,750,'left','#4a3d88');
  words(people[p.buddy].name+'  ·  '+people[p.buddy].style,310,1390,39,850,'left',ink,630);
  words('粉丝自制  ·  仅供娱乐',540,1512,24,600,'center','#fff9ee');
  const src=c.toDataURL('image/png');
  if(!button.isConnected)return;
  popup('我的人格卡','<img class="cardImg" src="'+src+'" alt="'+p.name+'同款 · '+p.type+'"><p class="foot">长按图片即可保存到相册</p><a class="gold download" href="'+src+'" download="'+file+'">'+icon('save')+'下载图片</a>','preview');
 }catch{notify('人格卡生成失败，请重试')}
 finally{button.disabled=false}
}
