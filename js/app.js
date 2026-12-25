const LVL=LV.map((L,li)=>{const pats=[],idx={};L.rows.forEach(([g,c,w,t])=>{const id=g+'¦'+c;let p=idx[id];if(!p){p=idx[id]={id,g:g.includes('|')?g.split('|')[1].trim():g,c,items:[]};pats.push(p)}const f=c+' '+w;p.items.push({w,t,f,k:li+'|'+g+'|'+f,lv:li})});return {...L,pats,total:L.rows.length}});
let CUR=0,PATS=LVL[0].pats;
const setLv=l=>{CUR=l;PATS=LVL[l].pats};
const LANGS={en:{name:'İngilizce',code:'en',voice:'en-US',flag:'usa',on:1},es:{name:'İspanyolca',code:'es',voice:'es-ES',flag:'spain'},fr:{name:'Fransızca',code:'fr',voice:'fr-FR',flag:'fr'},de:{name:'Almanca',code:'de',voice:'de-DE',flag:'de'},it:{name:'İtalyanca',code:'it',voice:'it-IT',flag:'it'},ru:{name:'Rusça',code:'ru',voice:'ru-RU',flag:'rs'},ar:{name:'Arapça',code:'ar',voice:'ar-SA',flag:'arb'},tr:{name:'Türkçe',code:'tr',voice:'tr-TR',flag:'tr'}};
const AVAIL={'tr>en':1};
const flagHTML=k=>k==='de'||k==='it'?`<span class="flag fl-${k}"></span>`:`<img class="flag" src="img/flag-${LANGS[k].flag}.webp" alt="">`;
const SN=['seed','sprout','flower','tree','forest'];
const dstr=d=>d.toLocaleDateString('sv-SE');
function bump(){const t=dstr(new Date()),y=dstr(new Date(Date.now()-864e5)),s=save.streak||{n:0,last:''};if(s.last!==t){s.n=s.last===y?s.n+1:1;s.last=t}save.streak=s}
const STAGES=[['Tohum','🌱',0],['Filiz','🌿',100],['Çiçek','🌸',300],['Ağaç','🌳',600],['Orman','🌲',1000]];
// Dışarıdan gelen kaydı (localStorage, yedek kodu, bulut) yalnızca bilinen alan ve türlerle kabul et:
// sayfaya yazılan değerler bu yüzden güvenli kalır.
function clean(o){const r={xp:0,lang:'en',done:{}};if(!o||typeof o!=='object')return r;
  const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  if(typeof o.xp==='number'&&isFinite(o.xp)&&o.xp>=0)r.xp=Math.floor(o.xp);
  if(o.done&&typeof o.done==='object')for(const k in o.done)if(Object.prototype.hasOwnProperty.call(o.done,k)&&o.done[k])r.done[k]=1;
  if(LANGS.hasOwnProperty(o.lang))r.lang=o.lang;if(LANGS.hasOwnProperty(o.native))r.native=o.native;
  if(o.streak&&int(o.streak.n,0,1e5)&&/^\d{4}-\d{2}-\d{2}$/.test(o.streak.last))r.streak={n:o.streak.n,last:o.streak.last};
  if(o.profile){const c=checkProfile(o.profile);if(c.p)r.profile=c.p}
  if(['reading','writing','listening','speaking'].includes(o.mode))r.mode=o.mode;
  if(o.last&&int(o.last.lv,0,LVL.length-1)&&typeof o.last.k==='number'&&int(o.last.k,0,1e4))r.last={lv:o.last.lv,k:o.last.k};
  if(int(o.placementLevel,0,4))r.placementLevel=o.placementLevel;if(int(o.placementScore,0,10))r.placementScore=o.placementScore;
  if(typeof o.placementAt==='string'&&!isNaN(Date.parse(o.placementAt)))r.placementAt=o.placementAt;
  for(const k of ['guest','seeded','auto'])if(typeof o[k]==='boolean'||o[k]===0||o[k]===1)r[k]=o[k];
  return r}
let save={xp:0,lang:'en',done:{}};
try{save=clean(JSON.parse(localStorage.getItem('pollangu')||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem('pollangu',JSON.stringify(save))}catch(e){}if(fb&&user){clearTimeout(_t);_t=setTimeout(flush,4000)}};
// Buluta yalnızca Firestore kuralının (platform/firestore.rules) tanıdığı alanlar gider.
const CLOUD=['xp','done','lang','native','streak','profile','mode','last','placementLevel','placementScore','placementAt','guest','seeded','auto'];
const cloud=()=>{const o={};CLOUD.forEach(k=>{if(save[k]!==undefined)o[k]=save[k]});o.xp=Math.max(0,Math.round(+o.xp||0));return o};
let _t=null;const flush=()=>{clearTimeout(_t);_t=null;if(fb&&user)fb.d.doc('users/'+user.uid).set(cloud()).catch(()=>{})};
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});addEventListener('pagehide',flush);
const stage=()=>[...STAGES].reverse().find(s=>save.xp>=s[2]);
const $=s=>document.querySelector(s),app=$('#app');
const LCODE=()=>(LANGS[save.lang]||{}).code||'en';
let PLAYCTX0=null;const set=h=>{PLAYCTX=null;document.body.classList.remove('light');app.innerHTML=h+(h.includes('class="flower"')?'<img class="grass" src="img/grass.webp" alt="">':'');app.querySelectorAll('.core,.petal,.o2,.en,#in,#answer,.gpt').forEach(e=>e.setAttribute('lang',LCODE()));chrome();window.scrollTo(0,0)};
const say=(t,lang)=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=lang;u.rate=.9;speechSynthesis.speak(u)}catch(e){}};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const isDone=i=>save.done[i.k]||(i.lv===0&&save.done[i.f]);const cnt=p=>p.items.filter(isDone).length;
const lvDone=l=>LVL[l].pats.reduce((s,p)=>s+cnt(p),0),lvOpen=l=>l==0||(Number.isInteger(save.placementLevel)&&l<=save.placementLevel)||lvDone(l-1)>=Math.ceil(LVL[l-1].total*.7);
const open=k=>k==0||cnt(PATS[k-1])>=Math.ceil(PATS[k-1].items.length/2);
// Yazım/konuşma toleransı: büyük-küçük harf, noktalama, aksan ve küçük yazım hataları kabul
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘`]/g,"'").replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim();
const lev=(a,b)=>{const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]};
const same=(a,b,extra=0)=>{a=norm(a);b=norm(b);return a===b||a.replace(/'/g,'')===b.replace(/'/g,'')||lev(a,b)<=Math.max(1,Math.floor(b.length/8))+extra};

const isLong=p=>p.items.some(i=>i.w.length>12);
function flower(p,mid){
  const n=p.items.length,r=34,L=isLong(p),cl=p.c.length,cf=L?(cl>34?3.2:cl>20?4:cl>12?5:6.5):9;
  return `<div class="flower"><div class="core" id="core" style="font-size:${cf}cqw">${mid||p.c}</div>`+p.items.map((it,k)=>{const a=-Math.PI/2+k*2*Math.PI/n,l=it.w.length;
    return `<button class="petal" data-k="${k}" aria-label="${it.w}" style="left:${50+r*Math.cos(a)}%;top:${50+r*Math.sin(a)}%;font-size:${L?7:l>12?4.2:l>7?5.4:7.5}cqw">${L?k+1:it.w}</button>`}).join('')+`</div>`+(L?`<div class="o2s">`+p.items.map((it,k)=>`<button class="o2" data-k="${k}"><b>${k+1}</b> ${it.w}</button>`).join('')+`</div>`:'');
}
const fill=(p,it)=>{if(isLong(p))return;const c=$('#core');c.innerHTML=`${p.c}<br>${it.w}`;c.style.fontSize='6cqw'};

// ---------- Hesap (Firebase) ----------
// Giriş için Firebase ayarını buraya yapıştır: {apiKey:"...",authDomain:"...",projectId:"...",appId:"..."}
const FB={apiKey:"AIzaSyByQMkhfg_sZThBPrKSEM0U9nP2XvgWoVQ",authDomain:"pollangu-397ec.firebaseapp.com",projectId:"pollangu-397ec",messagingSenderId:"205086310735",appId:"1:205086310735:web:ed9e2b955507a37abe453a"};
let fb=null,user=null;
const loadJS=s=>new Promise(r=>{const e=document.createElement('script');e.src=s;e.onload=r;e.onerror=r;document.head.appendChild(e);setTimeout(r,8000)});
async function loadFB(){
  if(!FB)return;const b='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  await loadJS(b+'app-compat.js');await Promise.all([loadJS(b+'auth-compat.js'),loadJS(b+'firestore-compat.js')]);
  if(!window.firebase)return;firebase.initializeApp(FB);fb={a:firebase.auth(),d:firebase.firestore()};
  await new Promise(r=>{let f=0;fb.a.onAuthStateChanged(async u=>{
    // Şifreyle açılan hesap e-postası doğrulanmadan giriş sayılmaz (bulut senkronu da yapılmaz).
    if(u&&unverified(u))u=null;
    user=u;
    if(u){try{const s=await fb.d.doc('users/'+u.uid).get();if(s.exists){const c=clean(s.data());save=Object.assign({},save,c,{done:Object.assign({},c.done||{},save.done||{}),xp:Math.max(save.xp||0,c.xp||0)});store()}else store()}catch(e){}}
    if(!f){f=1;r()}else if(u)afterLogin()})});
}
// ---------- Doğrulama (platform/src/lib/dogrulama/dogrulama.ts ile aynı kurallar) ----------
const unverified=u=>u.providerData.some(p=>p.providerId==='password')&&!u.emailVerified;
const TYPO={'gm.com':'gmail.com','gmal.com':'gmail.com','gmial.com':'gmail.com','gmai.com':'gmail.com','gamil.com':'gmail.com','gnail.com':'gmail.com','gmaill.com':'gmail.com','gmail.co':'gmail.com','gmail.con':'gmail.com','gmail.cm':'gmail.com','gmail.om':'gmail.com','gmail.com.tr':'gmail.com','hotmial.com':'hotmail.com','hotmal.com':'hotmail.com','hotmai.com':'hotmail.com','hotmail.co':'hotmail.com','hotmail.con':'hotmail.com','hotmail.com.tr':'hotmail.com','outlok.com':'outlook.com','outlook.co':'outlook.com','outlook.con':'outlook.com','yaho.com':'yahoo.com','yahoo.co':'yahoo.com','yahoo.con':'yahoo.com','icloud.co':'icloud.com','icloud.con':'icloud.com','yandex.co':'yandex.com'};
function checkEmail(raw){const e=raw.trim();if(!e)return{err:'E-posta adresini yaz.'};if(e.length>254)return{err:'E-posta adresi çok uzun.'};
  const at=e.lastIndexOf('@'),l=e.slice(0,at),d=e.slice(at+1).toLowerCase();
  if(at<1||l.includes('@')||l.length>64||!/^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*$/i.test(l)||!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i.test(d))return{err:'Geçerli bir e-posta adresi yaz (ör. ad@gmail.com).'};
  if(TYPO[d]){const s=l+'@'+TYPO[d];return{err:'Bunu mu demek istedin: '+s+'?',sug:s}}return{ok:l+'@'+d}}
function checkPw(pw,em){if(pw.length<8)return'Şifre en az 8 karakter olmalı.';if(pw.length>128)return'Şifre en fazla 128 karakter olabilir.';
  if(!/\p{L}/u.test(pw)||!/\p{N}/u.test(pw))return'Şifrede en az bir harf ve bir rakam olmalı.';if(/^\s|\s$/.test(pw))return'Şifre boşlukla başlayamaz ya da bitemez.';
  const l=(em||'').split('@')[0].toLowerCase();if(l.length>=3&&pw.toLowerCase().includes(l))return'Şifre e-posta adını içermesin.';return''}
function sp(s){return String(s||'').trim().replace(/\s+/g,' ')}
function cl(s){return [...s].length}
function checkProfile(r){const u=sp(r.u),a=String(r.a||'').trim(),j=sp(r.j),e={};
  if(!u)e.u='Kullanıcı adını yaz.';else if(cl(u)<2)e.u='Kullanıcı adı en az 2 karakter olmalı.';else if(cl(u)>24)e.u='Kullanıcı adı en fazla 24 karakter olabilir.';
  else if(!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(u))e.u='Kullanıcı adında yalnızca harf, rakam, boşluk ve . _ - olabilir.';else if(!/\p{L}/u.test(u))e.u='Kullanıcı adında en az bir harf olmalı.';
  if(a){if(!/^\d{1,3}$/.test(a))e.a='Yaş yalnızca rakamla yazılmalı (ör. 25).';else if(+a<13)e.a='Pollangu 13 yaş ve üzeri içindir. 13 yaşından küçüksen hesap açamazsın; giriş yapmadan çalışmaya devam edebilirsin.';else if(+a>120)e.a='Yaş 13 ile 120 arasında olmalı.'}
  if(j){if(cl(j)<2)e.j='Meslek en az 2 harf olmalı.';else if(cl(j)>40)e.j='Meslek en fazla 40 karakter olabilir.';else if(/\p{N}/u.test(j))e.j='Meslekte rakam olamaz.';
    else if(!/^\p{L}[\p{L}\p{M} .'’&/-]*$/u.test(j))e.j="Meslekte yalnızca harf, boşluk ve . ' - / & olabilir."}
  if(Object.keys(e).length)return{e};const p={u};if(a)p.a=String(+a);if(j)p.j=j;return{p}}
const emsg=e=>({'auth/invalid-credential':'E-posta veya şifre hatalı.','auth/wrong-password':'E-posta veya şifre hatalı.','auth/user-not-found':'E-posta veya şifre hatalı.','auth/email-already-in-use':'Bu e-posta zaten kayıtlı.','auth/weak-password':'Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.','auth/password-does-not-meet-requirements':'Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.','auth/too-many-requests':'Çok fazla deneme oldu. Biraz sonra tekrar dene.','auth/missing-password':'Şifreni yaz.','auth/invalid-email':'E-posta adresi geçersiz.','auth/popup-closed-by-user':''}[e.code]??'Bir sorun oldu. Tekrar dene.');
const afterLogin=()=>save.profile||save.seeded?story():pickLang();
const wire=()=>document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>({story,garden,profile})[b.dataset.n]());

// ---------- Sayfalar ----------
function flowerLogo(){return '<img class="brand-flower" src="img/pp.webp" alt="Pollangu">'}
function splash(){set(`<div style="margin:auto 0;display:grid;place-items:center"><img class="wordmark" src="img/logo.webp" alt="pollangu — Learn Naturally"></div>`);document.body.classList.add('light')}
function welcome(){
  set(`<div class="scene"><img class="sc-top" src="img/scene-top.webp" alt=""><div class="paper"><div class="tag2">hoş geldin</div><h1>en güzel ormanımız</h1><p>Bir cümle kalıbı, sekiz yeni kullanım. Çiçek Yöntemi ile dili ezberlemeden, kullanarak öğren.</p></div><img class="sc-bot" src="img/scene-bot.webp" alt=""><img class="pine" src="img/pine.webp" alt=""></div>
  <button class="btn" id="go">Hemen başla →</button><button class="btn ghost" id="guest">Misafir olarak keşfet</button>`);
  $('#go').onclick=()=>onb(0);
  $('#guest').onclick=()=>{save.guest=1;store();afterLogin()};
}
function onb(i){
  const S=[['onb-1','Keşfet','#c8509b','Yeni kalıplar ve kelimeler keşfet, bir tohumdan orman yetiştir.'],['onb-2','Öğren','#fd7a9b','Kısa ve tekrarlı derslerle cümle kurmayı doğal yoldan öğren.'],['onb-3','Yarat','#5aaeae','Yazarak, dinleyerek ve konuşarak kendi cümlelerini kur.']],[im,t,c,d]=S[i];
  set(`<img class="onbimg" src="img/${im}.webp" alt=""><h1 style="color:${c}">${t}</h1><p>${d}</p><div class="dots">${S.map((_,k)=>`<i class="${k==i?'on':''}"></i>`).join('')}</div>
  <button class="btn" id="n">${i<2?'Devam':'Başla'} →</button><button class="btn ghost" id="s">Atla</button>`);
  document.body.classList.add('light');
  $('#n').onclick=()=>i<2?onb(i+1):toLogin();$('#s').onclick=toLogin;
}
let reg=false;
function login(){
  set(`<div class="logo" style="width:110px;height:110px">${flowerLogo(105)}</div>
  <div class="row"><button class="btn sm pink" id="g">Google</button><button class="btn sm" id="ap">Apple</button></div><p class="sub">veya</p>
  <input id="em" class="in" type="email" placeholder="E-posta" autocomplete="email"><input id="pw" class="in" type="password" placeholder="Şifre" autocomplete="${reg?'new-password':'current-password'}">${reg?'<input id="pw2" class="in" type="password" placeholder="Şifre (tekrar)" autocomplete="new-password"><p class="sub">En az 8 karakter; en az bir harf ve bir rakam.</p>':''}
  <div class="fb" id="fb"></div><button class="btn" id="ok">${reg?'Kayıt ol':'Giriş yap'}</button>${reg?'':'<button class="btn ghost" id="fg">Şifremi unuttum</button>'}
  <button class="btn ghost" id="tg">${reg?'Hesabım var: Giriş yap':'Hesabın yok mu? Kayıt ol'}</button><button class="btn ghost" id="gu">Misafir olarak devam et</button>`);
  const run=async f=>{if(!fb){$('#fb').textContent='Hesapla giriş henüz etkin değil. Misafir olarak devam edebilirsin.';return}
    try{$('#fb').textContent='';await f()}catch(e){if(e&&e.msg){$('#fb').innerHTML=e.msg;wireFb();return}$('#fb').textContent=emsg(e)}};
  const em=()=>$('#em').value.trim(),pw=()=>$('#pw').value,vurl={url:location.origin+location.pathname};
  const fail=m=>{throw{msg:m}};
  const wireFb=()=>{const s=$('#sug');if(s)s.onclick=()=>{$('#em').value=s.dataset.v;$('#fb').textContent=''};const r=$('#rv');if(r)r.onclick=()=>run(resend)};
  const notVerified=()=>fail(escH('E-postan henüz doğrulanmadı. Gelen kutundaki bağlantıya tıkla, sonra tekrar giriş yap.')+'<br><button class="btn ghost" id="rv">Doğrulama e-postasını tekrar gönder</button>');
  async function signup(){const c=checkEmail(em());if(!c.ok)fail(escH(c.err)+(c.sug?`<br><button class="btn ghost" id="sug" data-v="${escH(c.sug)}">${escH(c.sug)} adresini kullan</button>`:''));
    const pe=checkPw(pw(),c.ok);if(pe)fail(escH(pe));if(pw()!==$('#pw2').value)fail('Şifreler aynı değil.');
    const r=await fb.a.createUserWithEmailAndPassword(c.ok,pw());await r.user.sendEmailVerification(vurl);await fb.a.signOut();
    reg=false;login();$('#em').value=c.ok;$('#fb').textContent=c.ok+' adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra buradan giriş yap. Gelmezse gereksiz (spam) klasörüne bak.'}
  async function signin(){const c=checkEmail(em());if(!c.ok&&!c.sug)fail(escH(c.err));if(!pw())fail('Şifreni yaz.');
    const r=await fb.a.signInWithEmailAndPassword(em(),pw());if(unverified(r.user)){await fb.a.signOut();notVerified()}}
  async function resend(){const r=await fb.a.signInWithEmailAndPassword(em(),pw());const v=r.user.emailVerified;if(!v)await r.user.sendEmailVerification(vurl);await fb.a.signOut();
    $('#fb').textContent=v?'E-postan zaten doğrulanmış. Giriş yapabilirsin.':'Doğrulama bağlantısını yeniden gönderdik.'}
  fb&&(fb.a.languageCode='tr');
  $('#g').onclick=()=>run(()=>fb.a.signInWithPopup(new firebase.auth.GoogleAuthProvider()));
  $('#ap').onclick=()=>run(()=>fb.a.signInWithPopup(new firebase.auth.OAuthProvider('apple.com')));
  $('#ok').onclick=()=>run(reg?signup:signin);
  if($('#fg'))$('#fg').onclick=()=>run(async()=>{const c=checkEmail(em());if(!c.ok&&!c.sug)fail('Şifre sıfırlama için önce e-posta adresini yaz.');
    try{await fb.a.sendPasswordResetEmail(em(),vurl)}catch(e){if(e.code!=='auth/user-not-found')throw e}$('#fb').textContent='Bu adresle bir hesap varsa şifre sıfırlama bağlantısı gönderildi.'});
  $('#tg').onclick=()=>{reg=!reg;login()};
  $('#gu').onclick=()=>{save.guest=1;store();afterLogin()};
}
function pickLang(){
  let nat=save.native||'tr',tgt=save.lang||'en',op=null;
  const row=(k,sel)=>`<button class="lrow${sel?' sel':''}" data-k="${k}">${flagHTML(k)}<span>${LANGS[k].name}</span></button>`;
  const pill=(r,k,label)=>`<div class="lbl">${label}</div><button class="pill" data-r="${r}" aria-expanded="${op===r}"><span class="chev">${op===r?'⌃':'⌄'}</span>${flagHTML(k)}<span>${LANGS[k].name}</span><img class="ico dk" src="img/i_o.webp" alt=""></button>`+(op===r?`<div class="llist">${Object.keys(LANGS).filter(x=>r==='n'||x!==nat).map(x=>row(x,x===(r==='n'?nat:tgt))).join('')}</div>`:'');
  const draw=()=>{const ok=AVAIL[nat+'>'+tgt];
    set(`<img class="pp" src="img/pp.webp" alt=""><h2>Dilini seç</h2>${pill('n',nat,'Ana dilim')}${pill('t',tgt,'Öğrenmek istediğim dil')}${ok?'':'<p class="sub">Bu dil çifti yakında geliyor. Şimdilik Türkçe → İngilizce hazır.</p>'}<button class="btn" id="go"${ok?'':' disabled'}>Devam et</button>`);
    document.querySelectorAll('.pill').forEach(b=>b.onclick=()=>{op=op===b.dataset.r?null:b.dataset.r;draw()});
    document.querySelectorAll('.lrow').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(op==='n'){nat=k;if(tgt===nat)tgt=Object.keys(LANGS).find(x=>x!==nat)}else tgt=k;op=null;draw()});
    $('#go').onclick=()=>{if(!ok)return;save.native=nat;save.lang=tgt;store();save.profile||save.seeded?story():dive()};
  };draw();
}
function dive(){
 set(`<div class="logo">${flowerLogo(130)}</div><div class="tag">Kendi yolunu seç</div><h2>Ormana dalmaya hazır mısın?</h2><div class="list">
 <button class="opt" id="sd"><img class="stg" src="img/stage-seed-3.webp" alt=""><span>Tohum olarak başla<small>İlk kez mi öğreniyorsun? Sıfırdan başla.</small></span></button>
 <button class="opt" id="forest"><img class="stg" src="img/stage-forest-3.webp" alt=""><span>Ormana gir<small>10 soruluk testle seviyeni keşfet.</small></span></button></div><button class="btn ghost" id="back">Geri</button>`);
 $('#sd').onclick=()=>{set(`<div class="bigcircle"><img src="img/stage-seed-3.webp" alt=""></div><h2>Tohum olarak başla</h2><p>İlk kez öğreniyorsan en baştan başlayalım.</p><div class="row"><button class="btn sm pink" id="c">İptal</button><button class="btn sm mint" id="b">Başla</button></div>`);
 $('#c').onclick=dive;$('#b').onclick=()=>{setLv(0);const k=PATS.findIndex(p=>p.c==='I will');play(k<0?0:k,true)}};
 $('#forest').onclick=placementIntro;$('#back').onclick=pickLang;
}
const PLACEMENT=[
 {c:'I usually …',tr:'Genellikle erken uyanırım.',o:['wake up early','wakes up early','waking up early','am wake up early','wake early up','to wake up early','woke up early','is waking up early'],a:0},
 {c:'She doesn’t …',tr:'O kahve içmez.',o:['drinks coffee','drink coffee','drinking coffee','drank coffee','to drink coffee','is drink coffee','drinks coffees','drunk coffee'],a:1},
 {c:'Yesterday, we …',tr:'Dün arkadaşlarımızı ziyaret ettik.',o:['visit our friends','visits our friends','visited our friends','are visiting our friends','will visit our friends','visiting our friends','has visit our friends','did visited our friends'],a:2},
 {c:'I have to …',tr:'Bu raporu bitirmek zorundayım.',o:['finishes this report','finished this report','finishing this report','finish this report','to finishing this report','am finish this report','finished the reports','finish to this report'],a:3},
 {c:'If I have time, …',tr:'Vaktim olursa seni arayacağım.',o:['I called you','I call you yesterday','I will call you','I am call you','I calling you','I calls you','I would called you','I have call you'],a:2},
 {c:'Could you …?',tr:'Bana yardım edebilir misin?',o:['help me','helps me','helping me','helped me','to help me','are help me','helped to me','help me to'],a:0},
 {c:'I’m interested …',tr:'Sanatla ilgileniyorum.',o:['on art','at art','for art','about art','in art','with art','by art','to art'],a:4},
 {c:'They have lived here …',tr:'Beş yıldır burada yaşıyorlar.',o:['since five years','for five years','during five years ago','from five years','five years last','at five years','in five years ago','by five years'],a:1},
 {type:'write',c:'I want to …',tr:'Bu akşam evde kalmak istiyorum.',a:'I want to stay at home tonight'},
 {type:'speak',c:'I’m going to …',tr:'Yarın erken kalkacağım.',a:'I am going to wake up early tomorrow'}
];
function placementIntro(){
 set(`<div class="logo">${flowerLogo(130)}</div><div class="tag">Seviye testi</div><h2>Seviyeni keşfet</h2><p>10 soruda kalıp bilgini, gramerini ve cümle kurma becerini ölçelim.</p>
 <div class="list"><div class="opt"><span class="em">🌸</span><span>Flower Method<small>Merkezde bir kalıp, çevresinde farklı kullanımlar.</small></span></div><div class="opt"><span class="em">✍️</span><span>Cümle kurma<small>Son iki soruda kendi cümleni oluştur.</small></span></div><div class="opt"><span class="em">🎙️</span><span>Konuşma denemesi<small>Son soruda sesli söyle veya yaz.</small></span></div></div>
 <p class="sub">Süre sınırı yok. Elinden geleni yap.</p><button class="btn" id="starttest">Teste başla →</button><button class="btn ghost" id="canceltest">Geri</button>`);
 $('#starttest').onclick=()=>placementTest(0,0);$('#canceltest').onclick=dive;
}
function placementTest(n,score){
 if(n===10)return placementResult(score);
 const q=PLACEMENT[n],head=`<div class="top"><button class="btn ghost" id="quit">✕</button><div class="bar"><i style="width:${n*10}%"></i></div><span class="chip">${n+1}/10</span></div>`;
 if(!q.type){
  const order=q.o.map((v,k)=>({v,k})).sort(()=>Math.random()-.5);
  set(`${head}<div class="tag">Flower ${String(n+1).padStart(2,'0')}</div><h2>Çiçeği doldur</h2><p class="sub">Merkezdeki kalıba uygun ifadeyi seç.</p><div class="flower"><div class="core">${q.c}</div>${order.map(({v,k})=>`<button class="petal" data-a="${k}" style="left:${50+34*Math.cos(-Math.PI/2+k*Math.PI/4)}%;top:${50+34*Math.sin(-Math.PI/2+k*Math.PI/4)}%;font-size:${v.length>16?3.5:v.length>10?4.5:6}cqw">${v}</button>`).join('')}</div><h2 class="big sm">${q.tr}</h2><div class="fb" id="fb"></div>`);
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.a===q.a;document.querySelectorAll('[data-a]').forEach(x=>x.disabled=true);b.classList.add(ok?'ok':'no');$('#fb').textContent=ok?'Doğru! +1 puan.':'Doğru cevap: '+q.o[q.a];setTimeout(()=>placementTest(n+1,score+(ok?1:0)),1100)});
 }else{
  set(`${head}<div class="tag">Flower ${String(n+1).padStart(2,'0')}</div><h2>${q.type==='speak'?'Sesli cümle kur':'Cümle kur'}</h2><div class="flower"><div class="core">${q.c}</div>${['tonight','tomorrow','at home','early','with you','every day','after work','this week'].map((v,k)=>`<div class="petal" style="left:${50+34*Math.cos(-Math.PI/2+k*Math.PI/4)}%;top:${50+34*Math.sin(-Math.PI/2+k*Math.PI/4)}%;font-size:5cqw">${k+1}</div>`).join('')}</div><h2 class="big sm">${q.tr}</h2><p class="sub">İngilizce cümleyi yaz veya mikrofonla söyle.</p><input class="in" id="answer" placeholder="Write your sentence…"><div class="row"><button class="btn sm pink" id="mic">🎙️ Söyle</button><button class="btn sm" id="check">Kontrol et</button></div><div class="fb" id="fb"></div>`);
  $('#mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('#fb').textContent='Tarayıcı ses tanımayı desteklemiyor; cümleni yazabilirsin.';return}const r=new SR();r.lang='en-US';r.onresult=e=>$('#answer').value=e.results[0][0].transcript;r.onerror=()=>$('#fb').textContent='Ses alınamadı. Cümleni yazabilirsin.';$('#fb').textContent='Dinliyorum…';r.start()};
  $('#check').onclick=()=>{const val=$('#answer').value.trim();if(!val){$('#fb').textContent='Cümleni yaz veya söyle.';return}const ok=same(val,q.a,2);$('#fb').textContent=ok?'Güzel cümle! +1 puan.':'Örnek cevap: '+q.a;setTimeout(()=>placementTest(n+1,score+(ok?1:0)),1400)};
 }
 $('#quit').onclick=placementIntro;
}
function placementResult(score){
 const level=score<=2?0:score<=4?1:score<=6?2:score<=8?3:4;
 const names=['Tohum','Filiz','Çiçek','Ağaç','Orman'],icons=['🌱','🌿','🌸','🌳','🌲'];
 save.placementScore=score;save.placementLevel=Math.max(Number.isInteger(save.placementLevel)?save.placementLevel:0,level);save.placementAt=new Date().toISOString();store();
 set(`<div class="logo">${flowerLogo(130)}</div><div class="tag">Test tamamlandı</div><h1>${score}/10</h1><h2>${icons[level]} ${names[level]} seviyesindesin!</h2><p>${['Temelleri birlikte sağlamlaştıralım.','Güzel başlangıç! Temel kalıpları pekiştirelim.','İyi gidiyorsun! Daha çeşitli kalıplara hazırsın.','Çok iyi! Daha karmaşık yapıları keşfedebilirsin.','Harika! İleri düzey kalıplara hazırsın.'][level]}</p><div class="opt"><span class="em">🔓</span><span>Açılan seviyeler<small>${names.slice(0,level+1).join(' · ')}</small></span></div><p class="sub">Seviyen kaydedildi. İlerledikçe diğer seviyeleri de açabilirsin.</p><button class="btn" id="goStory">Yolculuğuma başla →</button><button class="btn ghost" id="retry">Testi tekrar çöz</button>`);
 $('#goStory').onclick=story;$('#retry').onclick=()=>placementTest(0,0);
}
function congrats(){
  set(`<h2 style="margin-top:20px">Tebrikler!</h2><div class="bigcircle"><img src="img/stage-seed-3.webp" alt=""></div><h2>Sen bir tohumsun</h2>
  <button class="btn" id="p">Profil oluştur</button><button class="btn mint" id="l">Sonra</button>`);
  $('#p').onclick=()=>pform();$('#l').onclick=story;
}
function pform(edit){
  const p=save.profile||{};
  set(`<h2 style="margin-top:20px">${edit?'Profilini düzenle':'Tohumlarını sula'}</h2><div class="logo" style="width:110px;height:110px">${flowerLogo(105)}</div><p>Merhaba! Ben Pollangu. Senin adın ne?</p>
  <input id="u" class="in" placeholder="Kullanıcı adı" maxlength="24" autocomplete="nickname" value="${escH(p.u||'')}"><input id="a" class="in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" placeholder="Yaş (isteğe bağlı)" value="${escH(p.a||'')}"><input id="j" class="in" placeholder="Meslek (isteğe bağlı)" maxlength="40" value="${escH(p.j||'')}">
  <div class="fb" id="fb"></div><button class="btn" id="ok">${edit?'Kaydet':'Hoş geldin!'}</button>`);
  $('#a').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'')};
  $('#ok').onclick=()=>{const r=checkProfile({u:$('#u').value,a:$('#a').value,j:$('#j').value});
    ['u','a','j'].forEach(k=>$('#'+k).classList.toggle('bad',!!(r.e&&r.e[k])));
    if(r.e){$('#fb').textContent=Object.values(r.e).join(' ');return}
    save.profile=r.p;store();edit?profile():story()};
}
function profile(){
  const p=save.profile,dn=LVL.reduce((s,_,k)=>s+lvDone(k),0),tot=LVL.reduce((s,L)=>s+L.total,0);
  set(`<div class="logo">${flowerLogo()}</div><h2>${p?escH(p.u):'Misafir'}</h2><p class="sub">${escH(p&&(p.a||p.j)?[p.a&&p.a+' yaş',p.j].filter(Boolean).join(' · '):(user?user.email:'Profilini oluştur'))}</p>
  <div class="row"><span class="chip">${stage()[1]} ${stage()[0]}</span><span class="chip">${save.xp} XP</span><span class="chip">${dn}/${tot}</span>${save.streak&&save.streak.n?`<span class="chip">🔥 ${save.streak.n} gün</span>`:''}</div>
  <div class="row"><button class="btn sm" id="ed">${p?'Profili düzenle':'Profil oluştur'}</button><button class="btn sm pink" id="lg">Dil değiştir</button></div>
  ${user?'':`<div class="opt note"><span><b>Misafir modundasın</b><small>İlerlemen bu tarayıcıda saklanır. Tarayıcı verisini silersen kaybolur. Yedek koduyla başka cihaza taşıyabilirsin.</small></span></div><div class="row"><button class="btn sm mint" id="bk">Yedek kodu al</button><button class="btn sm" id="rs">Yedekten yükle</button></div><textarea id="code" class="in" rows="3" hidden placeholder="Yedek kodunu buraya yapıştır"></textarea><div class="fb" id="fb"></div>`}
  <button class="btn ghost" id="lo">${user?'Çıkış yap':'İlerlemeyi sıfırla'}</button>`+NAV('profile'));wire();
  $('#ed').onclick=()=>pform(!!p);$('#lg').onclick=pickLang;
  if(!user){
    $('#bk').onclick=()=>{const c=btoa(unescape(encodeURIComponent(JSON.stringify(save))));const t=$('#code');t.hidden=false;t.value=c;t.select();try{navigator.clipboard.writeText(c);$('#fb').textContent='Kod kopyalandı. Güvenli bir yere kaydet.'}catch(e){$('#fb').textContent='Kodu seçip kopyala.'}};
    $('#rs').onclick=()=>{const t=$('#code');if(t.hidden){t.hidden=false;t.value='';t.focus();$('#fb').textContent='Kodu yapıştırıp tekrar "Yedekten yükle"ye bas.';return}
      try{const o=JSON.parse(decodeURIComponent(escape(atob(t.value.trim()))));if(!o||typeof o!=='object'||typeof o.xp!=='number'||!isFinite(o.xp)||!o.done||typeof o.done!=='object')throw 0;save=clean(o);store();profile()}catch(e){$('#fb').textContent='Kod geçersiz. Eksiksiz yapıştırdığından emin ol.'}};
  }
  $('#lo').onclick=async()=>{if(!user&&!confirm('Tüm ilerleme bu cihazdan silinecek. Emin misin?'))return;if(fb&&user)await fb.a.signOut();user=null;save={xp:0,lang:'en',done:{}};try{localStorage.removeItem('pollangu')}catch(e){}welcome()};
}
// Açılış: ekran Firebase'i beklemez. Kayıtlı ilerleme varsa bahçe hemen açılır, yoksa karşılama.
// Firebase SDK'ları (~500 KB) boşta yüklenir; gelince bulut ilerlemesi birleşir ve ekran tazelenir.
// Daha önce giriş yapmış ama yerelde ilerlemesi olmayan kullanıcı için (HINT) en çok 4 sn beklenir.
async function boot(){
  let hint=null;try{hint=localStorage.getItem(HINT)}catch(e){}
  const was=inApp();
  if(was)enter();
  else if(hint){splash();await within(fbReady(),4000);user||inApp()?enter():welcome()}
  else welcome();
  if(!fbP)await new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:1500}):setTimeout(r,300));
  const early=!!fb;await fbReady();if(!fb)return;
  fb.a.onAuthStateChanged(()=>{try{user?localStorage.setItem(HINT,'1'):localStorage.removeItem(HINT)}catch(e){}});
  if(early||!user)return;
  if(!was)return afterLogin();
  if(RT&&RT.f!==play&&app.contains(RT.n))RT.f(...RT.a);else{const x=$('#hud-xp');if(x)x.textContent=save.xp}
}
function mode(k){
  set(`<div class="logo" style="width:120px;height:120px">${flowerLogo()}</div><h2>Merhaba!</h2><p>Benimle hem eğlenip hem de öğrenmek ister misin?</p>
  <button class="btn pink" id="l">Öğren</button><button class="btn" id="p">Oyna</button><button class="btn ghost" id="b">‹ Geri</button>`);
  $('#l').onclick=()=>learn(k);$('#p').onclick=()=>play(k);$('#b').onclick=home;
}
function learn(k){
  const p=PATS[k],V=LANGS[save.lang].voice;let cur='';
  set(`<div class="top"><button class="btn ghost" id="b">‹</button></div><h2>Çiçeği doldur</h2><p class="sub">Bir kelimeye dokun</p>${flower(p)}<div class="en" id="en">&nbsp;</div><div class="big" id="tr">&nbsp;</div><button class="btn hide" id="ls">Dinle <img class="ico" src="img/i_s.webp" alt=""></button>`);
  $('#b').onclick=()=>mode(k);
  document.querySelectorAll('.petal,.o2').forEach(b=>b.onclick=()=>{const it=p.items[+b.dataset.k];cur=it.f;fill(p,it);document.querySelectorAll('.sel').forEach(e=>e.classList.remove('sel'));document.querySelectorAll('[data-k="'+b.dataset.k+'"]').forEach(e=>e.classList.add('sel'));$('#en').textContent=it.f;const tr=$('#tr');tr.textContent=it.t;tr.className='big'+(it.t.length>36?' sm':'');$('#ls').classList.remove('hide');say(cur,V)});
  $('#ls').onclick=()=>say(cur,V);
}
/* ================= Pollangu bahçe tasarımı ================= */
let _nav=null;
const NAV=a=>{_nav=a;return ''};
const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function chrome(){
  const on=!!_nav;$('#hud').hidden=!on;$('#bnav').hidden=!on;document.body.classList.toggle('chrome',on);
  if(on){const L=LVL[CUR],d=lvDone(CUR);
    $('#hud-sub').textContent=L.n+' • '+L.cef;$('#hud-xp').textContent=save.xp;$('#hud-streak').textContent=(save.streak&&save.streak.n)||0;
    $('#hud-bar').style.width=(d/L.total*100)+'%';$('#hud-audio').textContent=save.auto===false?'🔇':'🔊';
    document.querySelectorAll('#bnav button').forEach(b=>b.classList.toggle('on',b.dataset.n===_nav))}
  _nav=null;
}
function continuePlay(){
  setLv(0);let l=save.last;
  if(!l||!LVL[l.lv]||!lvOpen(l.lv)||!LVL[l.lv].pats[l.k]){l={lv:0,k:Math.max(0,PATS.findIndex((p,i)=>open(i)&&cnt(p)<p.items.length))}}
  setLv(l.lv);play(l.k);
}
const DESC=['Temel kalıplar: I am, I can, I will ve günlük fiiller.','Günlük konuşma kalıpları: istek, gereklilik ve öneri.','Akıcı cümleler: bağlaçlar, zaman ve ilişki yapıları.','Koşul cümleleri ve daha karmaşık yapılar.','İleri düzey: ters çevrilmiş yapılar ve resmî anlatım.'];
const LOCK='<img class="ico dk" src="img/i_l.webp" alt="">';
function story(){
  const flowers=LVL.reduce((s,L)=>s+L.pats.filter(p=>cnt(p)===p.items.length).length,0),ft=LVL.reduce((s,L)=>s+L.pats.length,0),pf=save.profile;
  set(`<div class="gwrap"><div class="scard"><img class="spp" src="img/pp.webp" alt=""><div class="eyebrow">YOUR STORY • SENİN BAHÇEN</div><h2>Merhaba${pf?', '+escH(pf.u):''}! Tohumlarını sulamaya hazır mısın?</h2><p>Her doğru seçim çiçeğinin yapraklarını açar ve seni Tohum aşamasından Orman seviyesine taşır.</p>
  <div class="stats"><div class="st t1"><small>TOPLAM XP</small><b>${save.xp}</b></div><div class="st t2"><small>SULAMA SERİSİ</small><b>${(save.streak&&save.streak.n)||0}</b></div><div class="st t3"><small>AÇILAN ÇİÇEK</small><b>${flowers} / ${ft}</b></div></div></div>`+
  LVL.map((L,k)=>{const ok=lvOpen(k),d=lvDone(k),r=d/L.total,v=r<.34?1:r<.67?2:3,fl=L.pats.filter(p=>cnt(p)===p.items.length).length;
    return `<button class="stcard${k===CUR&&ok?' act':''}${ok?'':' lock'}" data-k="${k}" ${ok?'':'disabled'}><img class="stg" src="img/stage-${SN[k]}-${ok?v:1}.webp" alt=""><div class="sbody"><div class="sname">${L.n}<small> • ${L.cef}</small>${k===CUR&&ok?'<span class="badge">AKTİF</span>':''}</div><p>${ok?DESC[k]:'Önceki seviyenin %70\'i bitince açılır'}</p>${ok?`<div class="sbar"><i style="width:${r*100}%"></i></div><span class="scnt">${fl}/${L.pats.length} Çiçek</span>`:''}</div>${ok?'':LOCK}</button>`}).join('')+`</div>`+NAV('story'));
  document.querySelectorAll('.stcard:not([disabled])').forEach(b=>b.onclick=()=>home(+b.dataset.k));
}
function garden(){story()}
function home(l){
  if(typeof l==='number')setLv(l);
  const L=LVL[CUR];let h=`<div class="gwrap"><button class="gback" id="back">‹ Bahçe</button><h2 class="lvh">${L.n} • ${L.cef}</h2>`,g='';
  PATS.forEach((p,k)=>{if(p.g!==g){g=p.g;h+=`<h3 class="grp">${escH(g)}</h3>`}
    const ok=open(k),c=cnt(p),full=c===p.items.length;
    h+=`<button class="gpcard${ok?'':' lock'}" data-k="${k}" ${ok?'':'disabled'}><span class="gpe">${ok?(full?'🌸':'🌼'):LOCK}</span><span class="gpt">${escH(p.c)} …<small>${c}/${p.items.length} yaprak</small></span><span class="gpbar"><i style="width:${c/p.items.length*100}%"></i></span></button>`});
  set(h+'</div>'+NAV('story'));
  $('#back').onclick=story;document.querySelectorAll('.gpcard:not([disabled])').forEach(b=>b.onclick=()=>play(+b.dataset.k));
}
let PLAYCTX=null;
const slotOrder=n=>{const o=[0];for(let i=1;o.length<n;i++){o.push(i);if(o.length<n)o.push(n-i)}return o};
const wrapTxt=(t,max)=>{const out=[];let line='';t.split(' ').forEach(w=>{if((line+' '+w).trim().length>max&&line){out.push(line);line=w}else line=(line+' '+w).trim()});if(line)out.push(line);return out};
function play(k,first){
  const p=PATS[k],V=LANGS[save.lang].voice,LC=LANGS[save.lang].code,LG=isLong(p),SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  save.last={lv:CUR,k};store();
  const order=shuffle(p.items),N=order.length,slot=slotOrder(N),topic=(p.g.length>22?p.g.slice(0,21)+'…':p.g).toUpperCase();
  let idx=0,mode=save.mode||'reading',bloom=[],lock=false,fb=null,tries=0,gain=0;
  if(mode==='speaking'&&!SR)mode='reading';
  const cur=()=>order[Math.min(idx,N-1)],listen=()=>say(cur().f,V);
  const fbHTML=f=>f?`<div class="fbox ${f.ok?'ok':'no'}"><div><p class="ft" lang="${LC}">${escH(f.s||'')}</p><p class="fs">${escH(f.m)}</p></div>${f.xp?`<span class="xpp">+${f.xp} XP</span>`:''}</div>`:'';
  const showFb=f=>{fb=f;const el=$('#fb');if(el)el.innerHTML=fbHTML(f)};
  const flowerSVG=()=>{
    const nx=idx<N?slot[idx]:-1,by={};bloom.forEach((b,i)=>by[slot[i]]=b);
    const path='M 180 180 C 135 125, 132 34, 180 34 C 228 34, 225 125, 180 180 Z';let g='';
    for(let s=0;s<N;s++){const a=360/N*s,b=by[s],t=s===nx,rad=(a-90)*Math.PI/180,lx=180+112*Math.cos(rad),ly=180+112*Math.sin(rad),lab=b?(LG?String(b.n):b.w):'';
      g+=`<g class="${b?'bloomed':''}${t?' tg':''}"><path d="${path}" transform="rotate(${a} 180 180)" fill="${b?'#F5829D':t?'#fbb5c8':s%2?'#fce5e9':'#FBD4DE'}" ${t?'stroke="#fff6be" stroke-width="3"':''}/>${b?`<text lang="${LC}" x="${lx}" y="${ly}" class="pt-t" font-size="${lab.length>7?15:20}">${escH(lab)}</text>`:t?`<text x="${lx}" y="${ly}" class="pt-q">?</text>`:''}</g>`}
    const c=p.c,sz=c.length<=8?36:c.length<=14?28:c.length<=24?21:c.length<=36?16:13,ls=wrapTxt(c,Math.floor(118/(sz*.5))),lh=sz*1.08,y0=172-(ls.length-1)*lh/2;
    return `<svg id="flsvg" viewBox="0 0 360 360" role="img" aria-label="${escH(p.c)}">${g}<circle cx="180" cy="180" r="76" fill="#fff6be" stroke="#FDF0AA" stroke-width="4"/><text lang="${LC}" text-anchor="middle" class="core-t" font-size="${sz}">${ls.map((l,i)=>`<tspan x="180" y="${(y0+i*lh).toFixed(1)}">${escH(l)}</tspan>`).join('')}</text><text lang="${LC}" x="180" y="${Math.max(y0+ls.length*lh+4,208).toFixed(1)}" text-anchor="middle" class="core-s">${escH(topic)}</text></svg>`;
  };
  const crowns=()=>LG?`<div class="ccards">${p.items.map((c,i)=>{const u=bloom.some(b=>b.n===i+1);return `<button class="ccard${u?' used':''}" data-i="${i}" ${u?'disabled':''} lang="${LC}"><b>${i+1}</b>${escH(c.w)}</button>`}).join('')}</div>`
    :`<div class="crowns">${p.items.map((c,i)=>{const u=bloom.some(b=>b.n===i+1),w=c.w.length;return `<button class="crown-pin${u?' used':''}" draggable="${!u}" data-i="${i}" ${u?'disabled':''} lang="${LC}"><span class="cw" style="font-size:${w>8?'.85rem':w>5?'1.1rem':'1.35rem'}">${escH(c.w)}</span><span class="cn">${i+1}</span></button>`}).join('')}</div>`;
  const panel=()=>{
    if(idx>=N)return '';
    if(mode==='writing')return `<div class="wpanel"><small>YAZMA BECERİSİ • CÜMLENİ YAZ</small><p>Kalıp: <b lang="${LC}">${escH(p.c)}</b></p><input id="in" class="in" lang="${LC}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${escH(p.c)} …"><button class="btn" id="ck">Kontrol et</button></div>`;
    if(mode==='speaking')return `<div class="wpanel"><small>KONUŞMA BECERİSİ • CÜMLENİ SÖYLE</small><p>Mikrofona dokun ve cümleyi sesli söyle.</p><button class="btn pink" id="mic">🎤 Söyle</button><button class="btn ghost" id="sk">Atla</button></div>`;
    return crowns();
  };
  const bloomNow=(it,ok)=>{bloom.push({w:it.w,n:p.items.indexOf(it)+1});idx++;tries=0;lock=false;
    if(ok){save.done[it.k]=1;save.xp+=10;gain+=10;bump();store();if(save.auto!==false)say(it.f,V);showFb({ok:true,s:it.f,m:it.t,xp:10})}
    else showFb({ok:false,s:it.f,m:'Doğrusu bu. Bir sonraki yaprağa geçelim.'});
    draw();if(idx>=N)setTimeout(done,1700)};
  const pick=i=>{if(lock||idx>=N||mode==='writing'||mode==='speaking')return;const c=p.items[i];if(!c||bloom.some(b=>b.n===i+1))return;
    if(c===cur())bloomNow(c,true);else{showFb({ok:false,s:'',m:'Bu değil, tekrar dene.'});const b=document.querySelector(`[data-i="${i}"]`);if(b){b.classList.add('wrong');setTimeout(()=>b.classList.remove('wrong'),400)}}};
  const wrong=()=>{if(++tries>=2)return bloomNow(cur(),false);showFb({ok:false,s:'',m:'Neredeyse! Bir kez daha dene.'})};
  const draw=()=>{
    const it=cur(),over=idx>=N,hide=mode==='listening'&&!over;
    set(`<div class="gp"><div class="rbadge">${LVL[CUR].n} • Çiçek ${k+1} / ${PATS.length} <i>•</i> ${bloom.length} / ${N} Yaprak Doldu</div>
    <h1 class="gtitle">Fill the flower</h1><p class="gsub">${mode==='reading'?'Yaprağı sürükleyip çiçeğe bırak veya dokunarak seç':mode==='listening'?'Cümleyi dinle, doğru kelimeyi seç':mode==='writing'?'Türkçesini görüp cümleyi kendin yaz':'Türkçesini görüp cümleyi sesli söyle'}</p>
    <div class="tcard"><div><small>${hide?'DİNLE':'HEDEF ANLAM (TÜRKÇE)'}</small><p class="${it.t.length>38?'sm':''}">${over?'Tüm yapraklar açıldı! 🌸':hide?'Cümleyi dinle ve seç':escH(it.t)}</p></div><button class="lbtn" id="lis" aria-label="Dinle"><span class="bars"><i></i><i></i><i></i></span>Listen</button></div>
    <div class="segm" role="tablist">${[['reading','Okuma'],['listening','Dinleme'],['writing','Yazma'],['speaking','Konuşma']].map(([m,t])=>`<button data-m="${m}" class="${m===mode?'on':''}" role="tab">${t}</button>`).join('')}</div>
    <div class="flwr">${flowerSVG()}</div><div class="fcard" id="fb">${fbHTML(fb)}</div>
    <div class="meadow"><img class="gedge" src="img/grass.webp" alt="">${panel()}</div></div>`+NAV('play'));
    PLAYCTX={pick,listen};
    $('#lis').onclick=listen;
    document.querySelectorAll('.segm button').forEach(b=>b.onclick=()=>{const m=b.dataset.m;if(m==='speaking'&&!SR){showFb({ok:false,s:'',m:'Bu tarayıcı konuşma tanımayı desteklemiyor. Chrome veya Edge dene.'});return}mode=m;save.mode=m;store();draw()});
    document.querySelectorAll('.crown-pin,.ccard').forEach(b=>{b.onclick=()=>pick(+b.dataset.i);b.ondragstart=e=>{e.dataTransfer.setData('text/plain',b.dataset.i);b.classList.add('dragging')};b.ondragend=()=>b.classList.remove('dragging')});
    const sv=$('#flsvg');if(sv){sv.ondragover=e=>e.preventDefault();sv.ondrop=e=>{e.preventDefault();pick(+e.dataTransfer.getData('text/plain'))}}
    if($('#ck')){const chk=()=>{if(lock)return;const ok=same($('#in').value,cur().f);if(ok){lock=true;bloomNow(cur(),true)}else wrong()};$('#ck').onclick=chk;$('#in').onkeydown=e=>{if(e.key==='Enter')chk()};$('#in').focus()}
    if($('#mic')){$('#sk').onclick=()=>bloomNow(cur(),false);$('#mic').onclick=()=>{if(lock)return;const r=new SR();r.lang=V;r.maxAlternatives=3;showFb({ok:true,s:'',m:'Dinliyorum…'});
      r.onresult=e=>{const alts=[...e.results[0]].map(a=>a.transcript);if(alts.some(a=>same(a,cur().f,1))){lock=true;bloomNow(cur(),true)}else{showFb({ok:false,s:'',m:'Duyduğum: '+alts[0]});wrong()}};
      r.onerror=()=>showFb({ok:false,s:'',m:'Mikrofon kullanılamadı. Atla\'yı dene.'});r.start()}}
    if(hide)setTimeout(listen,350);
  };
  const done=()=>{
    if(first){save.seeded=1;store();return congrats()}
    try{window.confetti&&confetti({particleCount:130,spread:80,origin:{y:.6},colors:['#F5829D','#FFCC4D','#80c1aa','#fff6be']})}catch(e){}
    const nx=k+1<PATS.length&&open(k+1);
    set(`<div class="gwrap"><div class="scard"><div class="bigcircle" style="margin:0 auto 8px"><img src="img/stage-flower-3.webp" alt=""></div><div class="eyebrow">TEBRİKLER</div><h2>Çiçek açtı!</h2><p lang="${LC}"><b>${escH(p.c)} …</b> kalıbındaki ${N} yaprağı tamamladın.</p><div class="stats" style="grid-template-columns:1fr 1fr"><div class="st t1"><small>KAZANILAN XP</small><b>+${gain}</b></div><div class="st t2"><small>TOPLAM XP</small><b>${save.xp}</b></div></div>
    ${nx?'<button class="btn" id="nx">Sonraki çiçek →</button>':''}<button class="btn pink" id="rp">Tekrar oyna</button><button class="btn ghost" id="bk">Bahçeye dön</button></div></div>`+NAV('play'));
    if($('#nx'))$('#nx').onclick=()=>play(k+1);$('#rp').onclick=()=>play(k);$('#bk').onclick=()=>home(CUR);
  };
  draw();
}
document.addEventListener('keydown',e=>{if(!PLAYCTX||/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))return;if(/^[1-9]$/.test(e.key))PLAYCTX.pick(+e.key-1);else if(e.key.toLowerCase()==='r')PLAYCTX.listen()});
$('#bnav').onclick=e=>{const b=e.target.closest('button');if(!b)return;({play:continuePlay,story,profile})[b.dataset.n]()};
$('.hud-brand').onclick=()=>story();
$('#hud-audio').onclick=()=>{save.auto=save.auto===false;store();$('#hud-audio').textContent=save.auto===false?'🔇':'🔊'};
$('#hud-help').onclick=()=>{$('#modal').hidden=false};$('#modal').onclick=e=>{if(e.target.id==='modal'||e.target.closest('[data-x]'))$('#modal').hidden=true};

// ---------- Firebase'i gerektiğinde yükle ----------
let fbP=null;const HINT='pollangu_giris';
const fbReady=()=>fbP||(fbP=loadFB().catch(()=>{}));
const within=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
const inApp=()=>!!(save.guest||save.profile||save.seeded);
async function toLogin(){if(!fb){splash();await within(fbReady(),6000)}login()}

// ---------- Adres (#) rotaları: geri tuşu ve yenileme siteden atmasın ----------
// #/bahce, #/profil, #/seviye/<seviye>, #/cicek/<seviye>/<çiçek>. Kilitli ya da bozuk adres bahçeye düşer.
let RT=null,_pop=false,_first=true;
const _o={story,home,play,profile,welcome};
const mark=(h,f,a)=>{RT={n:app.firstElementChild,f,a};if(location.hash!==h)history[_pop||_first?'replaceState':'pushState'](null,'',h);_first=false};
story=function(){_o.story();mark('#/bahce',story,[])};
home=function(l){_o.home(l);mark('#/seviye/'+CUR,home,[CUR])};
play=function(k,first){_o.play(k,first);mark('#/cicek/'+CUR+'/'+k,play,[k])};
profile=function(){_o.profile();mark('#/profil',profile,[])};
welcome=function(){_o.welcome();RT=null;_first=true;if(location.hash)history.replaceState(null,'',location.pathname+location.search)};
function go(h){
  const m=/^#\/(?:(bahce)|(profil)|seviye\/(\d+)|cicek\/(\d+)\/(\d+))$/.exec(h||''),ok=l=>l!=null&&LVL[+l]&&lvOpen(+l);
  _pop=true;
  try{if(m&&m[2])profile();else if(m&&ok(m[3]))home(+m[3]);
    else if(m&&ok(m[4])){setLv(+m[4]);const k=+m[5];PATS[k]&&open(k)?play(k):home()}
    else story()}finally{_pop=false}
}
const enter=()=>save.profile||save.seeded?go(location.hash):afterLogin();
addEventListener('popstate',()=>{if(!(save.profile||save.seeded))return;try{speechSynthesis.cancel()}catch(e){}go(location.hash)});

boot();
