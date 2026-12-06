/* ===== واجهة العمدة ===== */
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ar=E.ar, fmt=E.fmt;
const U={}; window.U=U; U.esc=esc; U.$=$;
E.load();
const S=()=>E.get();
const markHTML=()=>$('#markT').innerHTML;
const ICON={ // أيقونات خطية من الهوية
 grid:'<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>', city:'<path d="M3 20h18"/><path d="M4.5 20V11h4v9M8.5 20V5h6v15M14.5 20v-7h5v7"/>',
 word:'<path d="M4 5h16v11H10l-4 3.5V16H4z"/><path d="M10 9.2c.3-1.2 1.2-1.7 2.2-1.7 1.3 0 2.1.8 2.1 1.8 0 1.5-2.1 1.6-2.1 3"/>', trophy:'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 5.5H5c0 2.8 1.3 4.5 3.4 4.8M16 5.5h3c0 2.8-1.3 4.5-3.4 4.8"/><path d="M12 13v4M8.5 20.5h7"/>',
 user:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>' };
const ic=(n,c='currentColor')=>'<svg viewBox="0 0 24 24" fill="none" stroke="'+c+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICON[n]+'</svg>';
const coinSVG='<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="10" fill="#C47E4A"/><circle cx="12" cy="12" r="7" fill="#E8A86C"/><rect x="11" y="8" width="2" height="8" fill="#9C5A2B"/></svg>';

// ---------- أدوات العرض ----------
// زر لا يمكن تنفيذه: يبقى قابلاً للضغط ويشرح السبب (data-why) بدل أن يكون مقفلاً صامتاً
U.no=w=>w?' data-why="'+String(w).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'" aria-disabled="true"':'';
document.addEventListener('pointerdown',e=>{ const b=e.target.closest&&e.target.closest('[data-why]'); if(b&&/^(SELECT|INPUT)$/.test(b.tagName)) e.preventDefault(); },true);
U.whyNote=(b,why)=>{ // ملاحظة ظاهرة تحت الزر نفسه + اهتزاز + تنبيه أسفل الشاشة
  if(b.closest('#placeBar')){ const t=$('#placeTxt'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); t.style.color='#9C3A2B'; U.toast('⚠️ ما يمكن الآن: '+why,4200); return; }
  const at=b.classList.contains('bc')&&b.closest('.grid-cards')?b.closest('.grid-cards'):(b.parentElement&&b.parentElement.matches('.tabs,.row,td')?b.parentElement:b); // في صف أزرار: الملاحظة تحت الصف
  let n=at.previousElementSibling; if(!n||!n.classList.contains('whyNote')){ n=document.createElement('div'); n.className='whyNote'; at.insertAdjacentElement('beforebegin',n); }
  n.innerHTML='<b>⚠️ ما يمكن الآن</b><span></span>'; n.querySelector('span').textContent=why; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop');
  b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); n.scrollIntoView({block:'nearest',behavior:'smooth'}); };
// تعذّر إجراء بعد الضغط: يظهر السبب في صندوق فوق الزر المضغوط (إن كان في بطاقة)، وإلا تنبيه
let lastBtn=null; document.addEventListener('click',e=>{ lastBtn=e.target.closest&&e.target.closest('button'); },true);
U.fail=why=>{ if(lastBtn&&lastBtn.isConnected&&lastBtn.closest('#sheet,#modal,.wrap,.cityTop')) U.whyNote(lastBtn,why); else U.toast('⚠️ ما يمكن الآن: '+why,4200); };
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-why]'); if(!b) return; e.preventDefault(); e.stopImmediatePropagation(); U.whyNote(b,b.dataset.why); },true);
document.addEventListener('keydown',e=>{ const b=e.target.closest&&e.target.closest('[data-why]'); if(b&&b.tagName==='SELECT'){ e.preventDefault(); U.toast('⚠️ '+b.dataset.why,3400); } },true);
U.toast=(t,ms=2600)=>{ const el=$('#toast'); el.textContent=t; el.style.display='block'; clearTimeout(U._tt); U._tt=setTimeout(()=>el.style.display='none',ms); };
U.sheet=(title,html,after)=>{ $('#shT').textContent=title; $('#shB').innerHTML=html; $('#sheet').classList.add('on'); $('#scrim').style.display='block'; after&&after($('#shB')); };
U.close=()=>{ $('#sheet').classList.remove('on'); $('#scrim').style.display='none'; };
$('#shX').onclick=U.close; $('#scrim').onclick=U.close;
const me=()=>E.me();
let tab='hay', visit=null, aminMode=false, moveMode=false, plantMode=null, fieldMode=null, decoMode=null;

// ---------- التنقّل ----------
const NAV=[['hay','grid','حيّي'],['city','city','المدينة'],['chal','word','التحدي'],['rank','trophy','الترتيب'],['me','user','حسابي']];
$('#nav').innerHTML=NAV.map(([k,i,n])=>'<button data-tab="'+k+'">'+ic(i)+'<span>'+n+'</span></button>').join('');
$('#nav').onclick=e=>{ const b=e.target.closest('button'); if(b) go(b.dataset.tab); };
let cityNewsUntil=0;
function go(t){ watchCity=null; if(decoMode) endDeco(); if(t==='city'&&tab!=='city') cityNewsUntil=Date.now()+9000; tab=t; visit=null; if(t!=='city') aminMode=false; cancelPlace(); U.close(); render(); }
U.go=go;
$('#hudMk').innerHTML=markHTML(); $('#loginMk').innerHTML=markHTML(); $('#coinI').innerHTML=coinSVG;

// ---------- الدخول ----------
function showLogin(){ const s=me(); $('#lgU').value='omda'+s.hay; $('#lgP').value=s.pass; $('#login').classList.add('on'); }
if(window.OMDA_MODE==='teacher'){ const lf=$('#loginF'), ps=lf.querySelectorAll('p'); ps[1].textContent='نسخة المعلمين — جرّب المسابقة كعمدة حي وأمين مدينة معاً، من أول البناء'; lf.querySelector('button').textContent='ابدأ التجربة'; ps[2].textContent='الحقول معبأة: اضغط «ابدأ التجربة». أدوات السرعة في الشريط العلوي، والتجربة محفوظة في جهازك فقط.'; const lb=document.querySelector('.lab'); if(lb) lb.textContent='نسخة المعلمين'; }
$('#loginF').onsubmit=e=>{ e.preventDefault(); const s=me(); if($('#lgU').value.trim()!=='omda'+s.hay||$('#lgP').value!==s.pass){ U.toast('اسم الدخول أو كلمة المرور غير صحيحة'); return; }
  $('#login').classList.remove('on'); s.ai=false; if(!s.loggedOnce){ s.loggedOnce=true; } dailyLogin(); render(); };
function dailyLogin(){ const s=me(); if(E.restricted(s)&&E.restricted(s).type==='stop') return; if(E.loginToday(s)) U.toast('نقطتا الدخول اليومي +'+ar(E.val('login',E.today()).p)); }

// ---------- الرأس ----------
function hud(){
  const s=visit!=null?E.st(visit):me(); const L=E.lvlOf(s); const lv=E.LEVELS; const a=lv[L].p, b=lv[L+1]?lv[L+1].p:a+1;
  $('#hudName').textContent=(visit!=null?'زيارة · ':'')+'حي '+(s.hayName?s.hayName+' ':'')+ar(s.hay);
  $('#hudLvl').textContent=lv[L].n; $('#hudBar').style.width=(lv[L+1]?Math.min(100,100*(s.pts-a)/(b-a)):100)+'%';
  $('#hudPts').textContent=ar(s.pts)+(lv[L+1]?' / '+ar(b):'')+' نقطة';
  $('#hudBal').textContent=fmt(me().bal);
  const m=me(); const left=Math.max(0,E.limitOf(m)-Math.floor(m.used/60));
  const c=E.city(m.city); const isAmin=c.amin===m.id&&!!c.woke;
  $('#hudTime').textContent=aminMode?'وقت مدينتك: '+ar(Math.max(0,S().set.aminLimit-Math.floor(m.usedAmin/60)))+' د':'باقي لك اليوم '+ar(left)+' د';
  $('#aminBtn').style.display=isAmin&&visit==null?'inline-flex':'none'; $('#aminBtn').textContent=aminMode?'🏠 حيّي':'🔑 الأمانة';
  $('#hud').classList.toggle('woty', c.woty===m.id && visit==null);
  const n=E.unread(m); $('#bellN').hidden=!n; $('#bellN').textContent=ar(Math.min(99,n));
  $$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  const chalDot=S().set.chalOn && !(m.chal.day===E.today()&&m.chal.res); const cbt=$('#nav button[data-tab=chal]'); let dt=cbt.querySelector('.dot'); if(chalDot&&!dt){ dt=document.createElement('i'); dt.className='dot'; cbt.appendChild(dt); } if(!chalDot&&dt) dt.remove();
}
$('#aminBtn').onclick=()=>{ aminMode=!aminMode; tab='city'; render(); if(aminMode) U.toast('وضع الأمانة: تدير مدينتك بوقت مستقل عن وقت حيّك'); };
// صندوق البريد: الحي (إشعارات، رسائل السكان، الدخل، ساهر) والمدينة (دخل الشركات، ساهر، شكاوى وشكر)
let mailTab='hay', mailCat='all';
const MAILCAT={notif:['🔔','إشعار'],res:['💬','السكان'],inc:['💰','الدخل'],saher:['🚨','ساهر'],co:['🏢','الشركات']};
function mailSheet(){ const s=me(), c=E.city(s.city); const seenH=s.mailSeen||-1, seenC=s.cmailSeen||-1;
  const list=mailTab==='hay'?s.inbox:(c.inbox||[]); const seen=mailTab==='hay'?seenH:seenC;
  const cats=mailTab==='hay'?['all','res','inc','saher','notif']:['all','co','saher','res'];
  const uH=s.inbox.filter(m=>m.t>seenH).length, uC=(c.inbox||[]).filter(m=>m.t>seenC).length;
  const items=list.filter(m=>mailCat==='all'||(m.cat||'notif')===mailCat).slice(0,50);
  const html='<div class="mTabs"><button class="'+(mailTab==='hay'?'b-cu':'b-line')+'" data-mt="hay">🏠 حيّي'+(uH?' ('+ar(uH)+')':'')+'</button><button class="'+(mailTab==='city'?'b-cu':'b-line')+'" data-mt="city">🏙️ مدينة '+esc(c.name)+(uC?' ('+ar(uC)+')':'')+'</button></div>'+
    '<div class="mChips">'+cats.map(k=>'<button class="'+(mailCat===k?'b-gr':'b-line')+'" data-mc="'+k+'">'+(k==='all'?'الكل':MAILCAT[k][0]+' '+MAILCAT[k][1])+'</button>').join('')+'</div>'+
    (items.length?items.map(m=>{ const k=MAILCAT[m.cat||'notif']||MAILCAT.notif; return '<div class="mItem'+(m.t>seen?' new':'')+'"><i>'+k[0]+'</i><div style="flex:1"><b>'+esc(m.title)+(m.cat==='res'&&m.kind?'<span class="mTag">'+esc(m.kind)+'</span>':'')+'</b><span class="small muted">'+esc(m.body||'')+'</span><div class="small muted">'+E.dateLabel(E.dayOf(m.t))+' · '+E.clock(m.t)+'</div></div></div>'; }).join(''):'<p class="muted">'+(mailTab==='city'&&!c.woke?'المدينة نائمة — بريدها يبدأ إذا استيقظت.':'لا رسائل هنا بعد.')+'</p>');
  U.sheet('📬 صندوق البريد',html,b=>{ b.querySelectorAll('[data-mt]').forEach(x=>x.onclick=()=>{ markSeen(); mailTab=x.dataset.mt; mailCat='all'; mailSheet(); }); b.querySelectorAll('[data-mc]').forEach(x=>x.onclick=()=>{ mailCat=x.dataset.mc; mailSheet(); }); });
  // يُحسب مقروءاً بعد فتحه
  setTimeout(markSeen,1500); function markSeen(){ if(mailTab==='hay') s.mailSeen=E.now(); else s.cmailSeen=E.now(); E.save(); hud(); } }
$('#bell').onclick=()=>{ mailTab='hay'; mailCat='all'; mailSheet(); };

// ---------- الخطوة التالية + شريط الأخبار ----------
function nextStep(){
  const s=me(); if(visit!=null){ $('#next').innerHTML='<span>تزور حي '+ar(E.st(visit).hay)+' — للمشاهدة فقط</span><button class="b-line" id="greet" style="margin-inline-start:auto">💚 تحية</button><button class="b-ch" id="back">رجوع لحيّي</button>';
    $('#greet').onclick=()=>{ const t=E.st(visit), d=E.today(); if(s.greet[t.id]===d) return U.toast('سلّمت عليه اليوم — مرة واحدة كل يوم'); s.greet[t.id]=d; t.greets=(t.greets||0)+1; E.quest(s,'visit'); U.toast('أرسلت تحية 💚 لحي '+ar(t.hay)); };
    $('#back').onclick=()=>{ visit=null; render(); }; return; }
  const block=E.canAct(s); if(block){ $('#next').innerHTML='<span class="tag t-stop">تنبيه</span><span>'+esc(block)+'</span>'; return; }
  const av=E.available(s).sort((a,b)=>{ const ra=E.reqMissing(s,a).length, rb=E.reqMissing(s,b).length; return ra-rb||a.p-b.p; });
  const ready=s.bld.filter(b=>E.ready(s,b)).length;
  let h='';
  if(ready) h='<b>💰 '+ar(ready)+' مبنى ينتظر التحصيل</b> — اضغط الفقاعات أو «حصّل الكل»';
  else if(av.length){ const d=av[0]; const why=E.canBuild(s,d); h='الخطوة التالية: <b>'+esc(E.bn(d.n))+'</b> — '+(why?esc(why):'جاهز للبناء الآن! ('+fmt(d.p)+' '+E.T('cur')+')'); }
  else h='بنيت كل ما فُتح لك. '+(E.nextLocked(s).length?'في المستوى القادم: '+E.nextLocked(s).join('، '):'');
  const free=E.builders(s)-E.busy(s); if(free>0 && !ready) h+=' <span class="tag t-wait">'+ar(free)+' بنّاء فاضي</span>';
  if(E.inLaunch(s)) h+=' <span class="tag t-ok">أسبوع الانطلاقة: البناء بنصف المدة</span>';
  $('#next').innerHTML=h;
}
function ticker(){ const s=me(); const n=S().news.filter(x=>x.city==null||x.city===s.city).slice(0,10); $('#tickTxt').textContent=n.length?n.map(x=>x.txt).join('   ✦   '):'أهلاً بك في مسابقة العمدة — كل دينار من حلقتك يبني حيّك'; }

// ---------- العرض الرئيسي ----------
function render(){
  const role=S().role; $('#game').style.display=role==='omda'?'flex':'none'; $('#admin').classList.toggle('on',role!=='omda');
  if(role!=='omda'){ window.AD&&AD.render(); return; }
  hud(); nextStep(); ticker();
  const v=$('#views'); v.innerHTML='';
  const showCanvas = tab==='hay' || (tab==='city');
  ['#fBuild','#fHelp','#fMove'].forEach(id=>$(id).style.display=(tab==='hay'&&visit==null)||(tab==='city'&&aminMode)?'flex':'none');
  $('#fHelp').style.display=tab==='hay'&&visit==null?'flex':'none'; $('#fMove').style.display=tab==='hay'&&visit==null?'flex':'none'; $('#fPlant').style.display=tab==='hay'&&visit==null?'flex':'none'; $('#fField').style.display=tab==='hay'&&visit==null?'flex':'none'; if(!(tab==='hay'&&visit==null)&&fieldMode) endField(); if(!(tab==='hay'&&visit==null)&&plantMode) endPlant();
  if(tab==='hay'){ R.setScene({type:'hay',sid:visit??S().me,own:visit==null}); }
  else if(tab==='city'){ const c=E.city(watchCity!=null?watchCity:me().city); R.lotNums=aminMode&&c.id===me().city; R.setScene({type:'city',cid:c.id}); cityOverlay(v,c); }
  else { const d=document.createElement('div'); d.className='view on'; v.appendChild(d); ({chal:chalView,rank:rankView,me:meView})[tab](d); }
  updCollect();
}
U.render=render;
function updCollect(){ const s=me(); const n=tab==='hay'&&visit==null?s.bld.filter(b=>E.ready(s,b)).length+E.ripeFields(s):0; $('#fCollect').style.display=n>1?'flex':'none'; }

// ---------- لمس المشهد ----------
const cv=$('#cv'); R.init(cv); R.onAssets=()=>{ if(tab==='hay'&&!$('#sheet').classList.contains('on')) return; }; R.preload();
let ptrs=new Map(), drag=null, pinch=null, moved=false;
cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,[e.offsetX,e.offsetY]); moved=false;
  if(ptrs.size===1) drag={x:e.offsetX,y:e.offsetY,lx:e.offsetX,ly:e.offsetY}; else if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])}; } });
cv.addEventListener('pointermove',e=>{ if(!ptrs.has(e.pointerId)){ hover(e); return; } ptrs.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(pinch&&ptrs.size===2){ const [a,b]=[...ptrs.values()]; const d=Math.hypot(a[0]-b[0],a[1]-b[1]); R.zoom(d/pinch.d,(a[0]+b[0])/2,(a[1]+b[1])/2); pinch.d=d; moved=true; return; }
  if(drag){ const dx=e.offsetX-drag.x, dy=e.offsetY-drag.y; if(Math.hypot(dx,dy)>6) moved=true; if(moved){ R.pan(e.offsetX-drag.lx,e.offsetY-drag.ly); drag.lx=e.offsetX; drag.ly=e.offsetY; } hover(e); } });
cv.addEventListener('pointerup',e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=null; if(!ptrs.size){ if(!moved) tap(e.offsetX,e.offsetY); drag=null; } });
cv.addEventListener('wheel',e=>{ e.preventDefault(); R.zoom(e.deltaY<0?1.1:.9,e.offsetX,e.offsetY); },{passive:false});
function hover(e){ const g=R.ghost(); if(!g||e.pointerType==='touch'&&!drag) return; const [x,y]=R.inv(e.offsetX,e.offsetY); placeAt(Math.floor(x-g.sz/2+.5),Math.floor(y-g.sz/2+.5)); }
function tap(x,y){
  const sc=R.scene();
  if(R.ghost()){ const [gx,gy]=R.inv(x,y); const g=R.ghost(); placeAt(Math.floor(gx-g.sz/2+.5),Math.floor(gy-g.sz/2+.5)); return; }
  const h=R.hit(x,y);
  if(sc.type==='hay'){
    if(h.kind==='plot'||h.kind==='cbld'||h.kind==='need') return cityTap(h);
    if(visit!=null){ if(h.kind==='bld') bldInfo(E.st(visit),h.b,true); return; }
    const s=me();
    if(fieldMode){ const [gx,gy]=R.inv(x,y), fx=Math.floor(gx), fy=Math.floor(gy); const f=E.fieldAt(s,fx,fy); if(f&&f.k===fieldMode){ E.unplow(s,fx,fy); U.toast('شلت الحقل'); } else { const w=E.plow(s,fieldMode,fx,fy); if(w) return U.toast(w); const p=R.toScreen(fx+.5,fy+.5,4); R.burst(p[0],p[1],8); } E.save(); fieldBanner(); return; }
    if(h.kind==='field'){ const f=h.f; if(E.fieldRipe(f)>=1){ const n=E.harvest(s,f); if(!n) return U.toast('المخزن ممتلئ من هذا المحصول ('+ar(E.STORE_MAX)+') — استعمله أو أرسله للمدينة'); const c=E.CROPS.find(c=>c.k===f.k); R.floatText(x,y-20,'+١ '+c.em); E.save(); render(); return; } return U.toast(E.CROPS.find(c=>c.k===f.k).n+' — ينضج بعد '+E.dur(E.cropHours(f.k)*E.HOUR-(E.now()-f.t0))); }
    if(plantMode){ const [gx,gy]=R.inv(x,y); if(E.unplantAt(s,gx,gy)){ U.toast('شلت النبتة'); } else { const w=E.plant(s,plantMode,gx,gy); if(w) return U.toast(w); const p=R.toScreen(gx,gy,4); R.burst(p[0],p[1],8); } E.save(); plantBanner(); return; }
    if(h.kind==='bubble'){ const why=E.canAct(s); if(why) return U.toast(why); const r=E.collect(s,h.b); if(r.err) return U.toast(r.err); R.fly(x,y,...balPos(),Math.min(6,Math.ceil(r.amt)+1),()=>{},R.PRODUCT[h.b.n]); R.floatText(x,y-20,'+'+ar(r.amt)); U.toast('+'+ar(r.amt)+' '+E.T('curs')+(r.pt?' · +'+ar(r.pt)+' نقطة تحصيل اليوم':'')); E.save(); hud(); updCollect(); nextStep(); return; }
    if(h.kind==='bld'){ if(moveMode) return pickMove(h.b); bldInfo(s,h.b,false); return; }
    if(h.kind==='wsite'){ bldPreview(E.HAYN['مصنع مياه']); return; }
    if(h.kind==='mail'){ mailTab='hay'; mailCat='all'; mailSheet(); return; }
    if(h.kind==='hut'){ U.sheet('كوخ البنّائين', builderList(s)); return; }
    if(h.kind==='road'){ const inf=s.bld.filter(b=>!b.sz); U.sheet('شبكات الحي ومرافقه', inf.length?inf.map(b=>'<div class="card" style="margin-bottom:8px"><b>'+esc(E.bn(b.n))+'</b><span class="small">'+(b.st==='build'?'يُبنى — باقي '+E.dur(b.t1-E.now()):'مكتمل ✓')+'</span><span class="small muted">'+esc(E.HAYN[b.n].why)+'</span></div>').join(''):'<p class="muted">لا شبكات بعد. الطرق والأرصفة والإنارات تُبنى حول حيّك كله وتظهر على الطريق المحيط به.</p>'); return; }
  } else { // المدينة
    if(decoMode){ const c=E.city(me().city), [gx,gz]=R.inv(x,y); if(E.cityDecoDel(c,me(),gx,gz)){ U.toast('أُزيلت القطعة'); E.save(); decoBanner(); render(); return; }
      const w=E.cityDecoAdd(c,me(),decoMode,gx,gz); if(w) return U.toast('⚠️ ما يمكن الآن: '+w,4200); R.burst(x,y,10); E.save(); decoBanner(); render(); return; }
    if(h.kind==='need'){ needSheet(h.c,h.n); return; }
    if(h.kind==='plot'){ if(R.focusId()!==h.s.id) return R.flyHood(h.s); return hoodSheet(h.s); }
    if(h.kind==='cbld'){ const d=E.CITYN[h.b.n]; const cc=E.city(watchCity!=null?watchCity:me().city); if(cc.bld.includes(h.b)&&d.sz) return cityBldSheet(cc,h.b); U.sheet(E.bn(h.b.n), '<div class="card"><img src="'+R.thumb(h.b.n,h.b.sz)+'" alt="" style="max-height:120px;align-self:center"><span>'+esc(d.why)+'</span>'+(d.perk?'<span class="tag t-ok">'+esc(d.perk)+'</span>':'')+'<span class="small muted">'+(h.b.st==='build'?'يُبنى — باقي '+E.dur(h.b.t1-E.now()):'مكتمل')+'</span></div>'); }
  }
}
// بطاقة حي من المدينة: معلوماته وزر دخوله (التكبير وحده لا يدخل الحي)
function hoodSheet(hs){ const mine=hs.id===me().id; const done=hs.bld.filter(b=>b.st==='done').length, bld=hs.bld.filter(b=>b.st==='build'||b.st==='up').length;
  U.sheet('حي '+(hs.hayName||ar(hs.hay)), '<div class="card"><div class="kv"><b>العمدة</b><span>'+esc(hs.name||'')+'</span><b>المستوى</b><span>'+esc(E.LEVELS[E.lvlOf(hs)].n)+'</span><b>المباني</b><span>'+ar(done)+(bld?' — يبني '+ar(bld):'')+'</span><b>النقاط</b><span>'+ar(hs.pts||0)+'</span></div><div class="row"><button class="b-gr" id="hIn">'+(mine?'🏠 ادخل حيّك':'👀 زُر الحي')+'</button></div></div>', x=>{
    x.querySelector('#hIn').onclick=()=>{ U.close(); if(mine){ go('hay'); return; } if(!S().set.showOtherCities&&hs.city!==me().city) return U.toast('زيارة المدن الأخرى مقفلة'); visit=hs.id; tab='hay'; render(); R.introHay(); }; }); }
// الضغط على عناصر المدينة من داخل الحي
function cityTap(h){ if(h.kind==='need') return needSheet(h.c,h.n);
  if(h.kind==='plot'){ if(h.s.id===me().id){ go('hay'); return; } if(!S().set.showOtherCities&&h.s.city!==me().city) return U.toast('زيارة أحياء المدن الأخرى مقفلة من المشرف'); visit=h.s.id; tab='hay'; render(); R.introHay(); return; }
  if(h.kind==='cbld'){ const d=E.CITYN[h.b.n]; U.sheet(E.bn(h.b.n), '<div class="card"><img src="'+R.thumb(h.b.n,h.b.sz)+'" alt="" style="max-height:120px;align-self:center"><span>'+esc(d.why)+'</span>'+(d.perk?'<span class="tag t-ok">'+esc(d.perk)+'</span>':'')+'<span class="small muted">'+(h.b.st==='build'?'يُبنى — باقي '+E.dur(h.b.t1-E.now()):'مكتمل')+'</span></div>'); } }
// تفاصيل احتياجات مشروع المدينة
function needSheet(c,n){ const d=E.CITYN[n]; if(!d) return; const why=E.cityCan(c,d); const done=x=>c.bld.some(b=>b.n===x&&b.st==='done');
  const rows=[]; rows.push('<div class="card" style="margin-bottom:8px"><b>الصندوق</b><span>'+fmt(c.fund)+' من '+fmt(d.p)+' '+E.T('cur')+(c.fund>=d.p?' ✓':' — ينقص '+fmt(d.p-c.fund))+'</span></div>');
  rows.push('<div class="card" style="margin-bottom:8px"><b>المرحلة</b><span>'+(d.st<=E.cityStage(c)?'متاحة ✓':'تُفتح في «'+esc(E.CITY_STAGES[d.st])+'»')+'</span></div>');
  if(d.req.length) rows.push('<div class="card" style="margin-bottom:8px"><b>مباني المدينة المطلوبة</b>'+d.req.map(r=>'<span>'+(done(r)?'✓ ':'✗ ')+esc(E.bn(r))+'</span>').join('')+'</div>');
  if(d.hreq.length) rows.push('<div class="card" style="margin-bottom:8px"><b>من الأحياء</b>'+d.hreq.map(([x,p])=>{ const h=E.hreqInfo(c,x,p); return '<span>'+(h.ok?'✓ ':'✗ ')+esc(E.bn(x))+' في '+ar(p)+'٪ من الأحياء — عند '+ar(h.have)+' من '+ar(h.all)+(h.ok?'':'، ينقص '+ar(h.need-h.have))+'</span>'+(h.ok||!h.miss.length?'':'<span class="small muted">ما عندهم: '+h.miss.map(s=>esc(E.hoodName(s))).join('، ')+'</span>'); }).join('')+'</div>');
  U.sheet('🏗️ '+E.bn(n),'<p class="muted" style="margin-top:0">'+esc(d.why)+(d.perk?' — <b>'+esc(d.perk)+'</b>':'')+'</p>'+rows.join('')+'<p style="font-weight:700;color:'+(why?'#9C3A2B':'#2F6B57')+'">'+(why?'الآن: '+esc(why):'جاهز — بانتظار قرار أمين المدينة')+'</p>'); }
function balPos(){ const r=$('#hudBal').getBoundingClientRect(), c=cv.getBoundingClientRect(); return [r.left-c.left+10, r.top-c.top+10]; }
$('#fCollect').onclick=()=>{ const s=me(); const why=E.canAct(s); if(why) return U.fail(why); const r=E.collectAll(s); if(!r.amt&&!r.h) return U.toast('بلغت حد السوق اليوم أو لا شيء ناضج'); const c=cv.getBoundingClientRect(); if(r.amt) R.fly(c.width/2,c.height/2,...balPos(),6); U.toast((r.amt?'+'+ar(r.amt)+' '+E.T('curs'):'')+(r.h?(r.amt?' · ':'')+'🧺 حصدت '+ar(r.h)+' حقل':'')); E.save(); render(); };

// ---------- قائمة البناء ----------
const CATS=['الكل','موارد','صناعة','بنية','زراعة','سكن','خدمة','مرفق'];
let bcat='الكل';
function buildMenu(){
  const s=me(); const L=E.lvlOf(s);
  const list=E.D.hay.filter(h=>h.lvl-1<=L && !E.hasAny(s,h.n) && (bcat==='الكل'||h.cat===bcat));
  const built=E.D.hay.filter(h=>E.hasAny(s,h.n)).length;
  const html='<div class="tabs">'+CATS.map(c=>'<button data-c="'+c+'" class="'+(c===bcat?'on':'')+'">'+c+'</button>').join('')+'</div>'+
    '<p class="small muted" style="margin:0 0 8px">البنّاؤون: '+ar(E.busy(s))+' من '+ar(E.builders(s))+' مشغولون · بنيت '+ar(built)+' من '+ar(E.D.hay.length)+(E.nextLocked(s).length?' · في المستوى القادم: '+esc(E.nextLocked(s).join('، '))+'…':'')+'</p>'+
    (list.length?'<div class="grid-cards">'+list.map(h=>{ const why=E.canBuild(s,h); const t=E.buildTime(s,h);
      return '<button class="bc'+(why?' off':'')+'" data-n="'+esc(h.n)+'"><div class="im"><img src="'+R.thumb(h.n,h.sz)+'" alt=""></div><div class="tx"><span class="nm">'+esc(E.bn(h.n))+'</span>'+
      '<span class="rw"><span>'+coinSVG.replace('22','16').replace('22','16')+' '+fmt(h.p)+'</span><span>⏱ '+E.dur(t)+'</span></span>'+
      '<span class="rw small muted"><span>+'+ar(h.pts)+' نقطة</span><span>'+(h.inc?'دخل '+ar(h.inc)+'/يوم':(h.infra?'لكل الحي':'مرفق'))+'</span></span><span class="why">'+esc(why)+'</span></div></button>'; }).join('')+'</div>':'<p class="muted">لا مباني متاحة في هذه الفئة الآن.</p>')+
    // حقول الأطراف منتجات زراعية تُحرث (تظهر في «الكل» و«زراعة»)
    ((bcat==='الكل'||bcat==='زراعة')?'<p class="small" style="margin:12px 0 6px"><b>🌾 حقول الأطراف</b> <span class="muted">— حقولك '+ar((s.fields||[]).length)+' من '+ar(E.fieldCap(s))+' · ٤ لكل مبنى زراعي و٢ لكل تطوير</span></p><div class="grid-cards">'+E.CROPS.map(c=>{ const why=E.cropWhy(s,c.k)||((s.fields||[]).length>=E.fieldCap(s)?'بلغت حد حقولك':(s.bal<E.PLOW?'رصيدك لا يكفي':''));
      return '<button class="bc cc'+(why?' off':'')+'" data-k="'+c.k+'"><div class="im" style="font-size:44px;display:grid;place-items:center">'+c.em+'</div><div class="tx"><span class="nm">'+esc(c.title)+'</span><span class="rw"><span>'+coinSVG.replace('22','16').replace('22','16')+' '+fmt(E.PLOW)+'</span><span>🧺 كل '+(c.h===12?'١٢ س':'يوم')+'</span></span><span class="rw small muted"><span>'+esc(c.prod)+'</span></span><span class="why">'+esc(why)+'</span></div></button>'; }).join('')+'</div>':'');
  U.sheet('ابنِ في حيّك',html,b=>{ b.querySelectorAll('.cc').forEach(x=>x.onclick=()=>cropPreview(E.CROPS.find(q=>q.k===x.dataset.k))); b.querySelectorAll('.tabs button').forEach(x=>x.onclick=()=>{ bcat=x.dataset.c; buildMenu(); });
    b.querySelectorAll('.bc:not(.cc)').forEach(x=>x.onclick=()=>bldPreview(E.HAYN[x.dataset.n])); });
}
// بطاقة الحقل مثل بطاقة المبنى: المستوى والمتطلبات وما يفتحه
function cropPreview(c){ const s=me(); const why=E.cropWhy(s,c.k)||((s.fields||[]).length>=E.fieldCap(s)?'بلغت حد حقولك ('+ar(E.fieldCap(s))+')':(s.bal<E.PLOW?'رصيدك لا يكفي':'')); const opens=E.D.hay.filter(h=>h.req.includes(c.title)).map(h=>E.bn(h.n));
  const n=(s.fields||[]).filter(f=>f.k===c.k).length;
  U.sheet(c.title,'<div class="card"><div style="font-size:72px;text-align:center">'+c.em+'</div><p style="margin:0"><b>ليش؟</b> يُحرث في أطراف الحي، وينضج كل '+(c.h===12?'١٢ ساعة':'يوم')+' '+esc(c.n)+' للمخزن: '+esc(c.prod)+'.</p>'+
    '<div class="kv"><b>السعر</b><span>'+fmt(E.PLOW)+' '+E.T('curs')+' للحقل</span><b>مدة البناء</b><span>فوري</span><b>الحصاد</b><span>كل '+(c.h===12?'١٢ ساعة (مرتين في اليوم)':'يوم')+'</span><b>يُفتح في</b><span>'+esc(E.LEVELS[c.lvl-1].n)+'</span><b>يحتاج قبله</b><span>'+c.req.map(r=>(E.has(s,r)?'✓ ':'✗ ')+esc(E.bn(r))).join('، ')+'</span><b>يفتح لك</b><span>'+(opens.length?esc(opens.join('، ')):'—')+'</span><b>عندك</b><span>'+ar(n)+' حقل</span><b>المكان</b><span>مربعان × مربعان في أطراف الحي</span></div>'+
    (why?'<div class="whyNote"><b>⚠️ ما يمكن الآن</b><span>'+esc(why)+'</span></div>':'')+'<button class="b-cu" id="doC"'+U.no(why)+' style="min-height:52px">اختر المربعات واحرث</button></div>', b=>{
    b.querySelector('#doC').onclick=()=>{ U.close(); if(plantMode) endPlant(); fieldMode=c.k; $('#fField').classList.add('on'); fieldBanner(); }; }); }
function bldPreview(def){
  const s=me(); const why=E.canBuild(s,def); const opens=E.D.hay.filter(h=>h.req.includes(def.n)).map(h=>E.bn(h.n)).concat(E.CROPS.filter(c=>c.req.includes(def.n)).map(c=>c.title));
  U.sheet(E.bn(def.n), '<div class="card"><img src="'+R.thumb(def.n,def.sz)+'" alt="" style="max-height:140px;align-self:center">'+
    '<p style="margin:0"><b>ليش؟</b> '+esc(def.why)+'</p>'+(def.perk?'<span class="tag t-ok">'+esc(def.perk)+'</span>':'')+
    '<div class="kv"><b>السعر</b><span>'+fmt(def.p)+' '+E.T('curs')+'</span><b>مدة البناء</b><span>'+E.dur(E.buildTime(s,def))+(E.buildTime(s,def)<def.h*E.HOUR?' (بدل '+E.dur(def.h*E.HOUR)+')':'')+'</span><b>نقاط المستوى</b><span>+'+ar(def.pts)+'</span>'+
    '<b>الدخل اليومي</b><span>'+(def.inc?ar(def.inc)+' '+E.T('curs')+(E.SHOPS.includes(def.n)&&!E.has(s,'بيوت')?' (نصفه حتى تُبنى البيوت)':''):'لا دخل — يفتح لك ما بعده')+'</span><b>يحتاج قبله</b><span>'+(def.req.length?def.req.map(r=>(E.has(s,r)?'✓ ':'✗ ')+esc(E.bn(r))).join('، '):'لا شيء')+'</span>'+
    '<b>يفتح لك</b><span>'+(opens.length?esc(opens.join('، ')):'—')+'</span><b>المكان</b><span>'+(def.sz?(def.sz===2?'مربعان × مربعان':'مربع واحد')+(E.isAgri(def.n)?' — داخل الحي أو في أطرافه':''):(def.n==='مصنع مياه'?'مكان البئر المهجور عند النهر، وأنبوبه يصل الحي':'حول الحي كله (على الطريق المحيط)'))+'</span></div>'+
    (why?'<div class="whyNote"><b>⚠️ ما يمكن الآن</b><span>'+esc(why)+'</span></div>':'')+
    '<button class="b-cu" id="doB"'+U.no(why)+' style="min-height:52px">'+(def.sz?'اختر المكان وابنِ':'ابنِ الآن')+'</button></div>', b=>{
      b.querySelector('#doB').onclick=()=>{ const blk=E.canAct(s); if(blk) return U.fail(blk); if(!def.sz){ const w=E.startBuild(s,def); if(w) return U.fail(w); U.close(); U.toast('بدأ البنّاء: '+E.bn(def.n)); E.save(); render(); return; } U.close(); startPlace(def); }; });
}
$('#fBuild').onclick=()=>{ if(tab==='city'&&aminMode) return cityBuildMenu(); buildMenu(); };

// وضع المكان
function startPlace(def,mv){ if(plantMode) endPlant(); if(fieldMode) endField(); const s=me(); const f=E.freeSpot(s,def.sz,def.n)||[0,0]; const why=E.whyNot(s,f[0],f[1],def.sz,mv,def.n); R.setGhost({def,sz:def.sz,x:f[0],y:f[1],ok:!why,why,move:mv}); updPlace();
  $('#placeBar').style.display='flex'; $('#fBuild').style.display='none'; $('#banner').style.display='block'; $('#banner').textContent=mv?'اختر المكان الجديد للمبنى ثم اضغط ✓':'اضغط على الأرض لتختار مكان '+E.bn(def.n); }
function placeAt(x,y){ const g=R.ghost(); if(!g) return; g.x=x; g.y=y; g.why=E.whyNot(me(),x,y,g.sz,g.move,g.def.n); g.ok=!g.why; updPlace(); }
function updPlace(){ const g=R.ghost(); $('#placeTxt').textContent=g.ok?(g.move?'نقل '+E.bn(g.def.n):E.bn(g.def.n)+' — '+fmt(g.def.p)):(g.why||'المكان مشغول'); const po=$('#placeOk'); $('#placeTxt').style.color=g.ok?'':'#9C3A2B'; if(g.ok){ delete po.dataset.why; po.removeAttribute('aria-disabled'); } else { po.dataset.why=g.why||'المكان مشغول'; po.setAttribute('aria-disabled','true'); } }
function cancelPlace(){ R.setGhost(null); $('#placeBar').style.display='none'; $('#banner').style.display='none'; moveMode=false; }
$('#placeNo').onclick=()=>{ cancelPlace(); render(); };
$('#placeOk').onclick=()=>{ const g=R.ghost(), s=me(); let w;
  if(g.move){ w=E.startMove(s,g.move,g.x,g.y); if(!w) U.toast('فريق النقل يحمل '+E.bn(g.move.n)+' لمكانه الجديد'); }
  else { w=E.startBuild(s,g.def,g.x,g.y); if(!w){ U.toast('بدأ البنّاء: '+E.bn(g.def.n)); const p=R.toScreen(g.x+g.sz/2,g.y+g.sz/2,10); R.burst(p[0],p[1],14); } }
  if(w) return U.fail(w); cancelPlace(); E.save(); render(); };
$('#fMove').onclick=()=>{ if(plantMode) endPlant(); if(fieldMode) endField(); moveMode=!moveMode; $('#banner').style.display=moveMode?'block':'none'; $('#banner').textContent='اضغط المبنى الذي تريد نقله — النقل '+ar(S().set.moveCost)+'٪ من سعره (أقل شيء ٥) وربع مدة بنائه'; };
function pickMove(b){ moveMode=false; if(b.st!=='done') return U.toast('المبنى غير جاهز للنقل'); startPlace(E.HAYN[b.n],b); }

function bldInfo(s,b,ro){
  const def=E.HAYN[b.n]; const first=E.city(s.city).first&&E.city(s.city).first[b.n];
  let st=''; if(b.st==='build') st='<span class="tag t-wait">يُبنى — باقي '+E.dur(b.t1-E.now())+'</span>'; else if(b.st==='move') st='<span class="tag t-wait">يُنقل — باقي '+E.dur(b.t1-E.now())+'</span>'; else if(b.st==='up') st='<span class="tag t-wait">يُطوَّر ويكبَر — باقي '+E.dur(b.t1-E.now())+'</span>';
  else if(def.inc){ const r=E.ripe(s,b); st='<div class="row"><span class="small">الدخل ينضج</span><div class="cbar" style="flex:1"><i style="width:'+Math.round(r*100)+'%;background:var(--gr)"></i></div><span class="small">'+(r>=1?'جاهز!':E.dur(E.DAY-(E.now()-b.cyc)))+'</span></div>'; }
  U.sheet(E.bn(b.n), '<div class="card">'+st+'<p style="margin:0">'+esc(def.why)+'</p>'+(def.perk?'<span class="tag t-ok">'+esc(def.perk)+'</span>':'')+
   '<div class="kv"><b>الدخل</b><span>'+(def.inc?ar(E.incOf(s,b))+' '+E.T('curs')+' كل يوم':'لا دخل')+'</span><b>استهلاك الكهرباء</b><span>'+ar(def.cons)+'</span><b>نقاط</b><span>+'+ar(def.pts)+'</span>'+((b.n==='محل فواكه وخضار'||b.n==='مخبز'||/حضيرة/.test(b.n))?'<b>من المخزن</b><span>'+({'محل فواكه وخضار':'+٢ مقابل ٢ خضار أو فواكه','مخبز':'+١ مقابل ٢ قمح'}[b.n]||'+١ مقابل ١ برسيم')+(E.feedBonus(s,b)?' ✓ متوفر':' — غير متوفر')+'</span>':'')+(E.isAgri(b.n)?'<b>المستوى</b><span>'+['أساسي','مطوَّر','مطوَّر مرتين'][b.up||0]+' ('+ar(b.sz)+'×'+ar(b.sz)+')</span>':'')+(first!=null?'<b>أول من بناه</b><span>حي '+ar(E.st(first).hay)+' في مدينة '+esc(E.city(s.city).name)+'</span>':'')+'</div>'+
   (ro?'':'<div class="row">'+(E.ready(s,b)?'<button class="b-gr" id="bCol">💰 حصّل '+ar(E.incOf(s,b))+'</button>':'')+(b.st==='done'?'<button class="b-line" id="bMv">⇄ انقله ('+fmt(Math.max(5,Math.round(def.p*S().set.moveCost/100)))+')</button>':'')+(E.isAgri(b.n)&&b.st==='done'&&(b.up||0)<2?'<button class="b-line" id="bUp">⬆️ طوّره وكبّره ('+fmt(E.upCost(b))+')</button>':'')+'</div>'+(E.isAgri(b.n)&&b.st==='done'&&(b.up||0)<2?'<p class="small muted" style="margin:6px 0 0">التطوير يكبّره مربعاً ويزيد دخله نصف دخله الأصلي ونقاطه النصف.</p>':''))+'</div>', x=>{
    const c=x.querySelector('#bCol'); if(c) c.onclick=()=>{ const r=E.collect(s,b); U.toast(r.err||('+'+ar(r.amt)+' '+E.T('curs'))); E.save(); U.close(); render(); };
    const u=x.querySelector('#bUp'); if(u) u.onclick=()=>{ const w=E.upgrade(s,b); if(w) return U.fail(w); U.toast('البنّاؤون يطوّرون '+E.bn(b.n)); E.save(); U.close(); render(); };
    const m=x.querySelector('#bMv'); if(m) m.onclick=()=>{ U.close(); if(E.moving(s)>=S().set.movers) return U.toast('فريق النقل مشغول بمبنيين'); startPlace(def,b); }; });
}
function builderList(s){ const act=s.bld.filter(b=>b.st==='build'); const n=E.builders(s); let h='<p class="muted" style="margin-top:0">عندك '+ar(n)+' بنّاء'+(s.helps.extra&&s.helps.extra.until>E.now()?' (مضاعَفون بالبنّاء الإضافي)':'')+'، وفريق نقل لمبنيين.</p>';
  for(let i=0;i<n;i++){ const b=act[i]; h+='<div class="card" style="margin-bottom:8px;flex-direction:row;align-items:center"><span style="font-size:26px">'+(b?'👷':'😴')+'</span><div style="flex:1"><b>البنّاء '+ar(i+1)+'</b><br><span class="small muted">'+(b?'يبني '+esc(E.bn(b.n))+' — باقي '+E.dur(b.t1-E.now()):'نائم بجانب كوخه — عندك بنّاء فاضي')+'</span></div></div>'; }
  return h; }

// ---------- المساعدات ----------
$('#fHelp').onclick=helpsSheet;
// التنقل بالتكبير والتصغير: الحي ⇄ المدينة
R.onEdge=(kind,hs)=>{ cv.style.transition='opacity .25s'; cv.style.opacity='.35'; setTimeout(()=>{ cv.style.opacity='1'; },260);
  if(kind==='out'){ const from=visit!=null?E.st(visit):me(); go('city'); if(from.city===me().city) R.introCity(from); else R.fit(); U.toast('مدينة '+E.city(me().city).name+' — كبّر على أي حي لتدخله',2200); }
  else if(kind==='in'&&hs){ if(hs.id===me().id) go('hay'); else { if(!S().set.showOtherCities&&hs.city!==me().city) return; visit=hs.id; tab='hay'; render(); } R.introHay(); } };
// الزرع الحر: يختار النبتة ثم يضغط على الأرض ليزرعها، والضغط على نبتة يشيلها
function endPlant(){ plantMode=null; $('#fPlant').classList.remove('on'); $('#banner').style.display='none'; }
function plantBanner(){ const p=E.PLANTS.find(x=>x.k===plantMode); if(!p) return; $('#banner').style.display='block'; $('#banner').textContent=p.em+' اضغط على الأرض لتزرع '+p.n+' — باقي '+ar(E.plantLeft(me(),p.k))+' · اضغط النبتة لتشيلها · اضغط 🌷 للإنهاء'; }
$('#fPlant').onclick=()=>{ if(plantMode) return endPlant(); if(fieldMode) endField(); cancelPlace(); const s=me();
  U.sheet('ازرع ووزّع في حيّك','<p class="muted" style="margin-top:0">وزّع الزرع حيث تحب في أرضك (خارج الشوارع والمباني). زينة فقط، ما تغيّر الدخل ولا النقاط.</p>'+E.PLANTS.map(p=>{ const ok=E.has(s,p.by), left=E.plantLeft(s,p.k);
    return '<div class="card" style="margin-bottom:8px;flex-direction:row;align-items:center;gap:10px"><span style="font-size:28px">'+p.em+'</span><span style="flex:1"><b>'+p.n+'</b><span class="small muted" style="display:block">'+(ok?'باقي '+ar(left)+' من '+ar(p.q):'يُفتح بعد بناء «'+esc(E.bn(p.by))+'»')+'</span></span>'+(ok?'<button class="b-gr" data-k="'+p.k+'"'+U.no(left<=0?'زرعت كل المسموح من '+p.n+' ('+ar(p.q)+') — شل نبتة أو ابنِ ما يزيد العدد':'')+'>ازرع</button>':'')+'</div>'; }).join(''),
    b=>b.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{ plantMode=x.dataset.k; U.close(); $('#fPlant').classList.add('on'); plantBanner(); })); };
// حقول الأطراف والمخزن
function endField(){ fieldMode=null; $('#fField').classList.remove('on'); $('#banner').style.display='none'; }
function fieldBanner(){ const c=E.CROPS.find(x=>x.k===fieldMode); if(!c) return; const s=me(); $('#banner').style.display='block'; $('#banner').textContent=c.em+' اضغط في أطراف الحي لتحرث حقلاً ٢×٢ '+c.n+' ('+ar(E.PLOW)+' دينار) — حقولك '+ar((s.fields||[]).length)+' من '+ar(E.fieldCap(s))+' · اضغط حقل '+c.n+' لتشيله · اضغط 🌾 للإنهاء'; }
function fieldSheet(){ const s=me(), st=E.store(s), cap=E.fieldCap(s); const food=E.foodOf(s);
  U.sheet('حقول الأطراف والمخزن','<p class="muted" style="margin-top:0">احرث حقولك حول الحي بطريقتك (خارج الطريق المحيط). كل حقل (٢×٢) يُحصد للمخزن: الخضار والبرسيم كل ١٢ ساعة، والقمح والفواكه كل يوم: الغذاء لمحل الفواكه والمخبز والمدينة، والبرسيم علف للحيوانات.</p>'+
   '<div class="card" style="margin-bottom:8px"><div class="kv"><b>حقولك</b><span>'+ar((s.fields||[]).length)+' من '+ar(cap)+(cap?'':' — ابنِ مبنى زراعياً أولاً')+'</span><b>ناضج الآن</b><span>'+ar(E.ripeFields(s))+'</span></div></div>'+
   E.CROPS.map(c=>{ const ok=E.cropOpen(s,c.k); const use={wheat:'غذاء: للمخبز (+١ لكل ٢) وللمدينة',veg:'غذاء: لمحل الفواكه والخضار (+٢ لكل ٢) وللمدينة',fruit:'غذاء: لمحل الفواكه والخضار وللمدينة',fodder:'علف: للحظائر (+١ لكل وحدة)'}[c.k];
    return '<div class="card" style="margin-bottom:8px;flex-direction:row;align-items:center;gap:10px"><span style="font-size:28px">'+c.em+'</span><span style="flex:1"><b>'+c.n+' — في المخزن '+ar(st[c.k])+'</b><span class="small muted" style="display:block">'+(ok?use:esc(E.cropWhy(s,c.k)))+'</span></span>'+(ok&&cap?'<button class="b-gr" data-k="'+c.k+'">احرث</button>':'')+'</div>'; }).join('')+
   '<div class="row"><button class="b-line" id="fdHarv"'+U.no(E.ripeFields(s)?'':((s.fields||[]).length?'ما فيه حقل ناضج الحين — انتظر لين تطلع علامة المحصول فوقه':'ما عندك حقول — احرث حقلاً أولاً'))+'>🧺 احصد الناضج</button><button class="b-gr" id="fdSend"'+U.no(food?'':'المخزن فاضي — احصد الحقول أولاً ثم أرسل')+'>🚚 أرسل الغذاء للمدينة (+'+ar(food)+' للصندوق)</button></div>',
   b=>{ b.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{ if(plantMode) endPlant(); fieldMode=x.dataset.k; U.close(); $('#fField').classList.add('on'); fieldBanner(); });
     b.querySelector('#fdHarv').onclick=()=>{ const n=E.harvest(s); U.toast(n?'🧺 حصدت '+ar(n)+' حقل':'المخزن ممتلئ'); E.save(); U.close(); render(); };
     b.querySelector('#fdSend').onclick=()=>{ const why=E.canAct(s); if(why) return U.fail(why); const n=E.sendFood(s); U.toast('🚚 وصل '+ar(n)+' '+E.T('curs')+' لصندوق مدينة '+E.city(s.city).name); E.save(); U.close(); render(); }; }); }
$('#fField').onclick=()=>{ if(fieldMode) return endField(); cancelPlace(); fieldSheet(); };
function helpsSheet(){ const s=me(), h=s.helps, now=E.now();
  const sp=h.speed, ex=h.extra;
  const card=(icn,name,desc,state,btn,used)=>'<div class="help'+(used?' used':'')+'"><div class="ic">'+icn+'</div><div style="flex:1;display:flex;flex-direction:column;gap:4px"><b>'+name+'</b><span class="small muted">'+desc+'</span><span class="small">'+state+'</span>'+(btn||'')+'</div></div>';
  let html=card('⚡',E.T('speed'),'كل مبنى تبدؤه خلال ٢٤ ساعة يكتمل في نصف مدته. الذكي يستعملها قبل المباني الطويلة.', sp?(sp.until>now?'مفعّل — باقي '+E.dur(sp.until-now):'استُعملت'):'متاحة مرة واحدة', sp?'':'<button class="b-cu" data-h="speed">فعّل التسريع</button>', sp&&sp.until<=now);
  html+=card('👷',E.T('extra'),'يتضاعف عدد بنّائيك ٤٨ ساعة: من ٢ إلى ٤، ومن ٣ إلى ٦. تُفتح عند «حي ناشئ».', ex?(ex.until>now?'مفعّل — باقي '+E.dur(ex.until-now):'استُعمل'):(E.lvlOf(s)<1?'يُفتح عند «حي ناشئ»':'متاح مرة واحدة'), ex||E.lvlOf(s)<1?'':'<button class="b-cu" data-h="extra">فعّل البنّاء الإضافي</button>', ex&&ex.until<=now);
  const hm=s.helps.himma; const left=S().set.himmaCount-hm.length;
  html+=card('⭐',E.T('himma'),'اختر يوم تحفيظ (الأحد–الأربعاء) واطلبه قبله بيومين: يومها دنانير الحضور والتسميع ×٣ — بشرط تحضر وتسمّع.',
    (hm.length?'أيامك: '+hm.map(x=>E.dateLabel(x.day)+(x.day>E.today()?' (بعد '+ar(x.day-E.today())+' يوم)':'')).join('، ')+'. ':'')+(E.lvlOf(s)<2?'يُفتح عند «حي عامر»':'باقي لك '+ar(left)),
    left>0&&E.lvlOf(s)>=2?'<div class="row">'+E.himmaDays(s).map(d=>'<button class="b-line" data-hd="'+d+'">'+E.dateLabel(d)+'</button>').join('')+'</div>':'', left<=0);
  html+='<p class="small muted">لا تجتمع مساعدتان في يوم واحد، ولا تُشترى ولا تُعوَّض.</p>';
  U.sheet('مساعداتك الثلاث',html,b=>{ b.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>{ const w=x.dataset.h==='speed'?E.useSpeed(s):E.useExtra(s); if(w) return U.fail(w); U.toast('تم التفعيل'); E.save(); helpsSheet(); render(); });
    b.querySelectorAll('[data-hd]').forEach(x=>x.onclick=()=>{ const w=E.useHimma(s,+x.dataset.hd); if(w) return U.fail(w); U.toast((E.T('himma')+': '+E.dateLabel(+x.dataset.hd))); E.save(); helpsSheet(); }); });
}

// ---------- المدينة ----------
let cityOpen=false, watchCity=null; // watchCity: مدينة أخرى يشاهدها العمدة (بدون أزرار الدعم)
function cityOverlay(v,c){
  const s=me(); const st=E.cityStage(c); const box=document.createElement('div'); box.className='cityTop'; v.appendChild(box);
  if(!c.woke){ const n=E.l3Count(c), need=Math.ceil(E.cityHoods(c).length/2);
    box.innerHTML='<div class="pill" style="width:100%;max-width:520px;margin:auto"><b class="k" style="font-size:22px">مدينة '+esc(c.name)+' نائمة 😴</b><br>'+ar(n)+' أحياء من '+ar(E.cityHoods(c).length)+' بلغت «حي عامر» — تستيقظ عند '+ar(need)+'.<div class="cbar" style="margin-top:6px"><i style="width:'+Math.min(100,100*n/need)+'%;background:var(--cu)"></i></div><span class="small muted">المتقدمون لا يفتحونها وحدهم: اسحب إخوانك معك. وأول مدينة تستيقظ: +٥٠ لصندوقها.</span></div>'; return; }
  const amin=c.amin!=null?E.st(c.amin):null; const prog=E.cityDone(c); const nextAt=[5,5,13,21,21][st];
  const cur=c.bld.find(b=>b.st==='build');
  // شريط مختصر: الاسم والصندوق فقط، والتفاصيل عند الضغط
  const det=[E.CITY_STAGES[st]+(S().coty===c.id?' · '+E.T('coty'):''), esc(E.T('amin'))+': '+(amin?'حي '+ar(amin.hay):'لم يُنتخب بعد'), cur?'المقاول يبني '+esc(E.bn(cur.n))+' — '+E.dur(cur.t1-E.now()):'المقاول فاضي', 'المباني '+ar(prog)+(st<4?' — المرحلة التالية عند '+ar(nextAt):''), c.bld.some(b=>b.n==='مطار')?'':'✈️ باقي على المطار: '+ar(D_remaining(c))+' مبنى'].filter(Boolean);
  box.innerHTML='<button class="cMini" id="cMini"><b>مدينة '+esc(c.name)+'</b> · 💰 '+fmt(c.fund)+' <span class="muted">'+(cityOpen?'▴':'▾')+'</span></button>'+(cityOpen?'<div class="cDet">'+det.map(x=>'<div>'+x+'</div>').join('')+'</div>':'');
  box.querySelector('#cMini').onclick=()=>{ cityOpen=!cityOpen; render(); };
  // آخر التطورات: بطاقة قصيرة عند دخول المدينة تختفي وحدها
  if(Date.now()<cityNewsUntil){ const now=E.now(), D2=2*E.DAY; const it=[];
    if(cur) it.push('🏗️ المقاول يبني '+esc(E.bn(cur.n))+' — باقي '+E.dur(cur.t1-now));
    c.bld.filter(b=>b.st==='done'&&b.t1>now-D2).slice(-2).forEach(b=>it.push('✨ اكتمل '+esc(E.bn(b.n))));
    const bh=E.cityHoods(c).filter(h=>h.bld.some(b=>b.st==='build')).length; if(bh) it.push('🔨 '+ar(bh)+' من '+ar(E.cityHoods(c).length)+' أحياء تبني الآن');
    S().news.filter(n=>n.city===c.id&&n.t>now-D2).slice(0,2).forEach(n=>it.push('📣 '+esc(n.txt)));
    const nx=E.D.city.filter(d=>d.sz&&!c.bld.some(b=>b.n===d.n)).sort((a,b)=>(a.st-b.st)||(a.p-b.p))[0]; if(nx) it.push('🎯 المشروع القادم: '+esc(E.bn(nx.n))+' — الصندوق '+fmt(c.fund)+' من '+fmt(nx.p));
    if(it.length){ const card=document.createElement('div'); card.className='cNews'; card.innerHTML='<b>آخر التطورات</b><button class="cX">×</button>'+it.slice(0,5).map(x=>'<div>'+x+'</div>').join(''); box.appendChild(card);
      card.querySelector('.cX').onclick=()=>{ cityNewsUntil=0; card.remove(); }; setTimeout(()=>{ card.style.opacity='0'; setTimeout(()=>card.remove(),400); },Math.max(0,cityNewsUntil-Date.now())); } }
  const act=document.createElement('div'); act.className='cityTop'; act.style.top='auto'; act.style.bottom='14px'; act.style.justifyContent='center'; act.classList.add('cAct'); v.appendChild(act);
  let ah='';
  if(c.vote&&c.id===me().city){ const voted=c.vote.voted[s.id]; ah+='<button class="b-cu" id="cVote">'+(voted?'✓ صوّتّ — النتيجة بعد '+E.dur(c.vote.close-E.now()):'🗳️ صوّت لأمين المدينة')+'</button>'; }
  if(aminMode&&c.id===me().city){ ah+='<button class="b-gr" id="cCol"'+U.no(c.pend?'':'ما فيه دخل للمدينة يُحصَّل الحين — يتجمّع من الكهرباء والشركات مع الوقت')+'>💰 حصّل دخل المدينة ('+fmt(c.pend)+')</button><button class="b-cu" id="cBuild">🔨 ابنِ للمدينة</button><button class="b-ch" id="cDesign">🎨 صمّم المدينة</button><button class="b-gr" id="cDeco">🌷 زيّن</button><button class="b-ch" id="cExp">🏗️ وسّع المدينة</button>'+secBtn(c)+'<button class="b-line" id="cMsg">✉️ رسالة لأهل المدينة</button>'; }
  else ah+=(c.id===me().city?'<button class="b-ch" id="cXfer">حوّل لـ'+esc(E.T('fund'))+'</button>':'')+'<button class="b-line" id="cList">مباني المدينة</button>'+(c.id===me().city?'<button class="b-line" id="cDesign">🎨 تصميم المدينة</button>'+secBtn(c):'')+(c.id===me().city?'<button class="b-line" id="cOther">المدن الأخرى</button>':'<button class="b-gr" id="cBack">↩ ارجع لمدينتي</button>');
  act.innerHTML=ah;
  const q=id=>act.querySelector(id);
  q('#cVote')&&(q('#cVote').onclick=()=>voteSheet(c));
  q('#cCol')&&(q('#cCol').onclick=()=>{ c.fund+=c.pend; U.toast('حُصّل '+fmt(c.pend)+' للصندوق'); c.pend=0; E.save(); render(); });
  q('#cBuild')&&(q('#cBuild').onclick=cityBuildMenu);
  q('#cDesign')&&(q('#cDesign').onclick=()=>designSheet(c));
  q('#cDeco')&&(q('#cDeco').onclick=()=>decoSheet(c));
  q('#cExp')&&(q('#cExp').onclick=()=>expSheet(c));
  q('#cSec')&&(q('#cSec').onclick=()=>secSheet(c));
  q('#cMsg')&&(q('#cMsg').onclick=()=>{ if(!c.bld.some(b=>b.n==='صناديق بريد'&&b.st==='done')) return U.toast('تحتاج «صناديق بريد» لترسل رسالة جماعية'); U.sheet('رسالة لأهل المدينة','<textarea id="msgT" rows="4" style="width:100%" placeholder="مثال: يا أهل النخيل، باقي ٣ أحياء على شبكة المياه — ونفتح النافورة!"></textarea><button class="b-cu" id="msgS" style="margin-top:8px">أرسل</button>',b=>b.querySelector('#msgS').onclick=()=>{ E.news('رسالة الأمين: '+b.querySelector('#msgT').value.slice(0,120),c.id); U.close(); U.toast('وصلت رسالتك لأهل المدينة'); E.save(); }); });
  q('#cXfer')&&(q('#cXfer').onclick=()=>U.sheet('حوّل لـ'+E.T('fund'),'<p class="muted" style="margin-top:0">التحويل يبني مباني المدينة التي يستفيد منها الجميع، ويحسب لك نقطة مستوى لكل ١٠ '+E.T('curs')+'. رصيدك '+fmt(me().bal)+'.</p><div class="row"><input id="xA" type="number" min="1" max="'+me().bal+'" value="10" style="width:120px"><button class="b-ch" id="xG">حوّل</button></div>',b=>b.querySelector('#xG').onclick=()=>{ const w=E.transfer(me(),+b.querySelector('#xA').value); if(w) return U.fail(w); U.toast('شكراً — وصل تحويلك للصندوق'); if(!w){ U.close(); E.save(); render(); } }));
  q('#cBack')&&(q('#cBack').onclick=()=>{ watchCity=null; render(); });
  q('#cList')&&(q('#cList').onclick=()=>cityList(c));
  q('#cOther')&&(q('#cOther').onclick=()=>{ if(!S().set.showOtherCities) return U.toast('المشرف أخفى تفاصيل المدن الأخرى — ترى ترتيبها فقط'); U.sheet('المدن الأخرى',S().cities.filter(x=>x.id!==c.id).map(x=>'<div class="card" style="margin-bottom:8px"><b>مدينة '+esc(x.name)+'</b><span>'+E.CITY_STAGES[E.cityStage(x)]+' · '+ar(E.cityDone(x))+' مبنى · الصندوق '+fmt(x.fund)+'</span><button class="b-line" data-c="'+x.id+'">شاهدها</button></div>').join(''),b=>b.querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{ U.close(); watchCity=+x.dataset.c; render(); U.toast('تشاهد مدينة '+E.city(+x.dataset.c).name); })); });
}
function D_remaining(c){ // مباني على طريق المطار
  const need=new Set(); const add=n=>{ if(need.has(n)||c.bld.some(b=>b.n===n&&b.st==='done')) return; need.add(n); E.CITYN[n].req.forEach(add); }; add('مطار'); return need.size; }
// شريط تقدم المرحلة: كم اكتمل وما الذي يوقف المدينة
function stageCard(c){ const I=E.stageInfo(c); if(!I.next) return '<div class="card" style="margin-bottom:8px"><b>'+esc(E.CITY_STAGES[I.st])+'</b><span>'+(I.st?'آخر مرحلة — كل المباني متاحة':'المدينة نائمة')+'</span></div>';
  const pct=Math.min(100,Math.round(100*I.done/I.next));
  let h='<div class="card" style="margin-bottom:8px"><b>المرحلة الآن: '+esc(E.CITY_STAGES[I.st])+'</b><span>اكتمل '+ar(I.done)+' من '+ar(I.next)+' مبنى لفتح «'+esc(E.CITY_STAGES[I.st+1])+'»</span><div style="height:8px;border-radius:6px;background:#E6DCCD;overflow:hidden"><i style="display:block;height:100%;width:'+pct+'%;background:#2F6B57"></i></div>';
  if(I.stuck.length&&I.done+I.left.length-I.stuck.length<I.next) h+='<span style="color:#9C3A2B;font-weight:700">⚠️ المدينة لن تنتقل للمرحلة القادمة حتى يتحقق:</span>'+I.stuck.map(d=>'<span style="color:#9C3A2B">• '+esc(E.bn(d.n))+' يحتاج '+d.hreq.filter(([n,p])=>!E.hreqInfo(c,n,p).ok).map(([n,p])=>{ const h=E.hreqInfo(c,n,p); return esc(E.bn(n))+' في '+ar(p)+'٪ من الأحياء (عند '+ar(h.have)+' من '+ar(h.all)+')'; }).join(' و')+hreqMiss(c,d)+'</span>').join('');
  return h+'</div>'; }
function hreqMiss(c,d){ return d.hreq.map(([n,p])=>{ const h=E.hreqInfo(c,n,p); return h.ok?'':' (ما عندهم '+esc(E.bn(n))+': '+h.miss.map(s=>esc(E.hoodName(s))).join('، ')+')'; }).join(''); }
function stageGroups(c,list,card){ const st=E.cityStage(c); let h=''; for(let k=1;k<=4;k++){ const g=list.filter(d=>d.st===k); if(!g.length) continue;
  h+='<h3 style="margin:10px 0 6px;font-size:15px">'+(k<=st?'✅ ':'🔒 ')+esc(E.CITY_STAGES[k])+(k>st?' <span class="small muted">— تُفتح عند '+ar([0,0,5,13,21][k])+' مبانٍ مكتملة</span>':'')+'</h3><div class="grid-cards">'+g.map(card).join('')+'</div>'; } return h; }
function cityList(c){ U.sheet('مباني مدينة '+c.name, stageCard(c)+stageGroups(c,E.D.city,d=>{ const b=c.bld.find(x=>x.n===d.n); const why=b?(b.st==='build'?'يُبنى':'مكتمل ✓'):E.cityCan(c,d);
  return '<div class="bc'+(b&&b.st==='done'?'':' off')+'"><div class="im"><img src="'+R.thumb(d.n,d.sz)+'" alt=""></div><div class="tx"><span class="nm">'+esc(E.bn(d.n))+'</span><span class="rw"><span>'+fmt(d.p)+'</span><span>⏱ '+E.dur(d.h*E.HOUR)+'</span></span><span class="why" style="color:'+(b?'var(--gr)':'var(--rd)')+'">'+esc(why)+'</span></div></div>'; })); }
function cityBuildMenu(){ const c=E.city(me().city);
  U.sheet('ابنِ لمدينة '+c.name,'<p class="small muted" style="margin-top:0">الصندوق '+fmt(c.fund)+' · مقاول واحد ومشروع واحد في الوقت نفسه · بعض المباني تشترط نسبة من أحياء المدينة.</p>'+stageCard(c)+stageGroups(c,E.D.city.filter(d=>!c.bld.some(b=>b.n===d.n)),d=>{ const why=E.cityCan(c,d);
    return '<button class="bc'+(why?' off':'')+'" data-n="'+esc(d.n)+'"><div class="im"><img src="'+R.thumb(d.n,d.sz)+'" alt=""></div><div class="tx"><span class="nm">'+esc(E.bn(d.n))+'</span><span class="rw"><span>'+fmt(d.p)+'</span><span>⏱ '+E.dur(d.h*E.HOUR)+'</span></span><span class="small muted">'+esc(d.why)+'</span><span class="why">'+esc(why)+'</span></div></button>'; }),
    b=>b.querySelectorAll('.bc').forEach(x=>x.onclick=()=>{ const d=E.CITYN[x.dataset.n]; if(d.sz&&!E.cityCan(c,d)) return citySetup(c,d); const w=E.cityBuild(c,d); if(w) return U.fail(w); U.toast('بدأ المقاول: '+E.bn(x.dataset.n)); if(!w){ U.close(); E.save(); render(); } })); }
// ---------- تصميم المدينة (أمين المدينة) ----------
const amWhy=c=>c.amin==null?'لا يوجد أمين للمدينة الآن — التصميم بيد الأمين بعد انتخابه':(c.amin!==me().id?'التصميم لأمين المدينة وحده خلال فترته — '+(E.st(c.amin).name||'')+' هو الأمين الآن':'');
const gateTag=(c,st,rq)=>{ const w=E.gateWhy(c,st,rq); return (st||rq)?'<span class="tag '+(w?'':'t-ok')+'" style="font-size:11px;white-space:normal;line-height:1.35;height:auto">'+(w?'🔒 ':'✓ ')+(st?'المرحلة '+ar(st):'')+(rq?(st?' · ':'')+'يشترط '+esc(E.bn(rq)):'')+'</span>':''; };
function swatches(items,cur,attr,why){ return '<div class="swRow">'+items.map(o=>'<button class="sw'+(o.k===cur?' on':'')+'" data-'+attr+'="'+o.k+'"'+U.no(why)+'><i style="background:'+(o.k===''?'repeating-linear-gradient(45deg,#fff 0 6px,#e6dccd 6px 12px)':o.c)+'"></i><span>'+esc(o.n)+'</span></button>').join('')+'</div>'; }
function designSheet(c){ const why=amWhy(c)||E.designWhy(c), d=E.design(c), DS=E.DS;
  const th='<div class="swRow">'+DS.themes.map(t=>'<button class="theme'+(d.theme===t.k?' on':'')+'" data-th="'+t.k+'"'+U.no(why)+'><span class="chips">'+['walk','curb','flower'].map(k=>'<i style="background:'+DS.styles.find(x=>x.k===k).opts.find(o=>o.k===t.v[k]).c+'"></i>').join('')+'</span><b>'+esc(t.n)+'</b></button>').join('')+'</div>';
  U.sheet('🎨 تصميم مدينة '+c.name,'<p class="muted" style="margin-top:0">'+(why?'⚠️ '+esc(why)+'. تقدر تشوف التصميم الحالي.':'أنت أمين المدينة: اختر ذوقها. الأنماط مجانية، وكل تغيير يُعلن في أخبار المدينة باسمك.')+'</p>'+
    '<h3 class="dsH">قوالب جاهزة</h3>'+th+DS.styles.map(st=>'<h3 class="dsH">'+esc(st.n)+' <span class="small muted">— '+esc(E.dOpt(c,st.k).n)+'</span></h3>'+swatches(st.opts,d[st.k],'s-'+st.k,why)).join('')+
    expHtml(c)+'<p class="small muted">الزينة: '+ar((c.deco||[]).length)+' من '+ar(E.decoCap(c))+' قطعة · ألوان المباني ومكانها تختارها عند «ابنِ للمدينة» أو بالضغط على المبنى.</p>', b=>{
    b.querySelectorAll('[data-th]').forEach(x=>x.onclick=()=>{ const w=E.setTheme(c,me(),x.dataset.th); if(w) return U.fail(w); E.save(); render(); designSheet(c); });
    expBind(c,b,()=>designSheet(c));
    DS.styles.forEach(st=>b.querySelectorAll('[data-s-'+st.k+']').forEach(x=>x.onclick=()=>{ const w=E.setStyle(c,me(),st.k,x.getAttribute('data-s-'+st.k)); if(w) return U.fail(w); E.save(); render(); designSheet(c); })); }); }
// توسعات المدينة: شوارع عريضة، جادّات، حديقة، بحيرة، توسعة إلى الضعف (من الصندوق، لا رجعة فيها)
function expSheet(c){ U.sheet('🏗️ توسعات مدينة '+c.name,(amWhy(c)?'<p class="muted">⚠️ '+esc(amWhy(c))+'</p>':'<p class="muted" style="margin-top:0">أنت الأمين: وسّع الشوارع، أنشئ حديقة المدينة ووسّعها، احفر بحيرة، أو ضاعف مساحة المدينة. كل توسعة تُعلن في أخبار المدينة باسمك.</p>')+expHtml(c),b=>expBind(c,b,()=>expSheet(c))); }
function expHtml(c){ const XP=E.cx(c), why=amWhy(c);
  return '<h3 class="dsH">🏗️ توسعات المدينة <span class="small muted">— من الصندوق ('+fmt(c.fund)+')، ولا رجعة فيها</span></h3><div class="grid-cards">'+E.DS.exp.map(e=>{ const arr=Array.isArray(XP[e.k]), done=E.expDone(c,e.k), have=arr?XP[e.k].length:(XP[e.k]?1:0);
    const st=arr?(have?ar(have)+' من '+ar(e.max)+' أراضٍ':'لم تُنشأ بعد'):(have?'✅ تمّت':''); const w=E.expWhy(c,me(),e.k), p=E.expPrice(c,e.k);
    return '<div class="card" style="gap:4px"><b>'+esc(e.n)+'</b><span class="small">'+esc(e.why)+'</span>'+(st?'<span class="tag '+(done?'t-ok':'')+'">'+st+'</span>':'')+(done?'':gateTag(c,e.st,e.breq))+(done?'':'<button class="b-cu" data-ex="'+e.k+'"'+U.no(why||(w&&!/ينقص الصندوق/.test(w)?w:''))+'>'+(arr?(have?'وسّعها':'اختر أرضها')+' — ':'نفّذ — ')+fmt(p)+'</button>')+'</div>'; }).join('')+'</div>'; }
function expBind(c,b,back){ b.querySelectorAll('[data-ex]').forEach(x=>x.onclick=()=>{ const k=x.dataset.ex; if(Array.isArray(E.cx(c)[k])) return expLots(c,k);
  const w=E.cityExpand(c,me(),k); if(w) return U.fail(w); U.toast('🏗️ '+E.EXP[k].n+' — تمّت'); E.save(); render(); back(); }); }
function expLots(c,k){ const e=E.EXP[k], XP=E.cx(c), cur=XP[k], p=E.expPrice(c,k), nm=k==='park'?'الحديقة':'البحيرة';
  const allow=i=>cur.length&&!cur.some(j=>E.lotAdj(c,i,j))?'التوسعة تكون بأرض ملاصقة ل'+nm+' الحالية':'';
  U.sheet((k==='park'?'🌳 ':'💧 ')+e.n,'<p class="muted" style="margin-top:0">'+esc(e.why)+'</p><p class="small">'+(cur.length?'اختر أرضاً فارغة ملاصقة ل'+nm+' فتلتحم بها ويختفي الشارع بينهما.':'اختر أرضاً فارغة.')+' السعر '+fmt(p)+' من الصندوق ('+fmt(c.fund)+'). يبقى للمباني الباقية '+ar(Math.max(0,E.spareLots(c)))+' أرض زائدة.</p><h3 class="dsH">اختر الأرض</h3>'+lotGrid(c,-1,null,allow), b=>{
    b.querySelectorAll('[data-lot]').forEach(x=>x.onclick=()=>{ const w=E.cityExpand(c,me(),k,+x.dataset.lot); if(w) return U.fail(w); U.toast((k==='park'?'🌳 ':'💧 ')+e.n+' على أرض '+ar(+x.dataset.lot+1)); E.save(); U.close(); render(); }); }); }
// ---------- أمن المدينة: السرقات والمباحث والحلول ----------
function secBtn(c){ const safe=E.secSafe(c), pend=E.secPending(c); return '<button class="'+(pend&&!safe?'b-cu':'b-line')+'" id="cSec" style="position:relative">'+(safe?'🛡️ مدينة آمنة':'🚨 أمن المدينة')+(pend&&c.amin===me().id?'<i class="dot" style="position:absolute;top:-3px;left:-3px;width:11px;height:11px;border-radius:50%;background:#E8463A;border:2px solid #fff"></i>':'')+'</button>'; }
function secSheet(c,focus){ const x=E.sec(c), SEC=E.SEC, why=amWhy(c).replace('التصميم','الأمن'), nf=Object.keys(x.fixed).length, pend=E.secPending(c);
  let h='<div class="card" style="margin-bottom:8px"><b>'+(E.secSafe(c)?'🛡️ المدينة آمنة بالكامل — لا سرقات بعد اليوم':'المؤمَّن '+ar(nf)+' من '+ar(SEC.routes.length)+' طرق'+(x.towers?' + الأبراج':''))+'</b><div style="height:8px;border-radius:6px;background:#E6DCCD;overflow:hidden"><i style="display:block;height:100%;width:'+(nf/SEC.routes.length*100)+'%;background:#2F6B57"></i></div>'+
    '<span class="small muted">كل ليلة يسرق اللصوص '+ar(E.secPct(c))+'٪ من الصندوق ('+fmt(c.fund)+') من طريق لم يُسدّ، ولا يكررون طريق الليلة السابقة. '+(E.thievesOn(c)?'':'(لم يبدأ اللصوص بعد: يبدؤون بعد انتخاب أول أمين للمدينة)')+'</span></div>';
  if(why) h+='<p class="muted">⚠️ '+esc(why)+'. تقدر تشوف حالة الأمن.</p>';
  if(focus) h+='<p style="margin:4px 0;color:#2F6B57;font-weight:700">🕵️ المباحث كشفت الطريقة: «'+esc(E.SECR[focus].n)+'» — اختر حلاً تحت لتسدّه ولا يتكرر.</p>';
  if(pend&&!focus) h+='<div class="card" style="border:2px solid #E8463A;margin-bottom:8px"><b>🚨 سرقة '+E.dateLabel(pend.day)+': '+fmt(pend.amt)+' من الصندوق</b><span>من أين دخلوا؟ لا أحد يعرف بعد. المباحث تكشف الطريقة وتعطيك حلاً يسدّها.</span><button class="b-cu" id="secInv"'+U.no(why||(c.fund<SEC.detect?'ينقص الصندوق '+fmt(SEC.detect-c.fund)+' لأجرة المباحث':''))+'>🕵️ ادفع للمباحث — '+fmt(SEC.detect)+'</button></div>';
  { const T2=SEC.towers, tw=E.towerWhy(c,me()); h+='<div class="card" style="gap:4px;margin-bottom:8px'+(x.towers?'':';border:2px dashed #C47E4A')+'"><b>🗼 '+esc(T2.n)+(x.towers?' ✅':'')+'</b><span class="small">أربعة أبراج حراسة بحرّاس وكشافات على زوايا السور. بعدها تصير السرقة '+ar(T2.pct)+'٪ بدل '+ar(SEC.pct)+'٪، وهي شرط «الأمان الكامل».</span>'+(x.towers?'':gateTag(c,T2.st,'')+'<span class="tag" style="font-size:11px">يشترط «'+esc(T2.req)+'»</span><button class="b-cu" id="secTw"'+U.no(tw&&!/ينقص الصندوق/.test(tw)?tw:'')+'>ابنِ الأبراج — '+fmt(T2.p)+'</button>')+'</div>'; }
  const order=focus?[E.SECR[focus],...SEC.routes.filter(r=>r.k!==focus)]:SEC.routes;
  h+='<h3 class="dsH">طرق السرقة</h3>'+order.map(rt=>{ const f=E.secFixOf(c,rt.k), kn=x.known[rt.k];
    if(f) return '<div class="card" style="gap:2px;margin-bottom:6px"><b>✅ '+esc(rt.n)+'</b><span class="small muted">مؤمَّن بـ«'+esc(f.n)+'» — '+esc(f.d)+'</span></div>';
    if(!kn) return '<div class="card" style="gap:2px;margin-bottom:6px;opacity:.75"><b>❓ طريق لم يُكشف</b><span class="small muted">تكشفه المباحث بعد سرقة تمر منه</span></div>';
    return '<div class="card" style="gap:4px;margin-bottom:6px;border:2px solid #C47E4A"><b>⚠️ '+esc(rt.n)+' — ثغرة مكشوفة</b><span class="small">🕵️ المباحث: «'+esc(rt.story)+'». الحل:</span><div class="row" style="flex-wrap:wrap;gap:6px">'+rt.fix.map(fx=>'<button class="b-gr" data-fix="'+rt.k+'|'+fx.k+'"'+U.no(why||(fx.req&&!E.cityHas(c,fx.req)?'يحتاج أن تبني المدينة أولاً: '+E.bn(fx.req)+' — أو اختر الحل الآخر':''))+' title="'+esc(fx.d)+'">'+esc(fx.n)+' — '+fmt(fx.p)+(fx.req?' 🔒':'')+'</button>').join('')+'</div><span class="small muted">'+rt.fix.map(fx=>esc(fx.n)+': '+esc(fx.d)+(fx.req?' (يشترط '+esc(E.bn(fx.req))+')':'')).join(' · ')+'</span></div>'; }).join('');
  if(x.thefts.length) h+='<h3 class="dsH">سجل السرقات</h3>'+x.thefts.slice(0,10).map(t=>'<div class="small" style="padding:4px 0;border-bottom:1px solid #E6DCCD">'+E.dateLabel(t.day)+' · '+fmt(t.amt)+' · '+(t.inv?'من «'+esc(E.SECR[t.route].n)+'»':'❓ لم تُكشف')+'</div>').join('');
  U.sheet('🚨 أمن مدينة '+c.name,h,b=>{
    const iv=b.querySelector('#secInv'); if(iv) iv.onclick=()=>{ const t=E.secPending(c); const w=E.secInvestigate(c,me()); if(w) return U.fail(w); U.toast('🕵️ المباحث كشفت الطريقة'); E.save(); render(); secSheet(c,t.route); };
    const tb=b.querySelector('#secTw'); if(tb) tb.onclick=()=>{ const w=E.secTowers(c,me()); if(w) return U.fail(w); U.toast('🗼 بُنيت أبراج الحماية'); E.save(); render(); secSheet(c); };
    b.querySelectorAll('[data-fix]').forEach(q=>q.onclick=()=>{ const [k,fk]=q.dataset.fix.split('|'); const w=E.secFix(c,me(),k,fk); if(w) return U.fail(w); U.toast('🛡️ سُدّ «'+E.SECR[k].n+'»'); E.save(); render(); secSheet(c); }); }); }
function decoSheet(c){ const why=amWhy(c), DS=E.DS, n=(c.deco||[]).length, cap=E.decoCap(c);
  U.sheet('🌷 زيّن المدينة','<p class="muted" style="margin-top:0">اختر قطعة ثم اضغط على أي أرض في المدينة (لا على الطريق ولا تحت مبنى). الثمن من صندوق المدينة ('+fmt(c.fund)+'). القطع '+ar(n)+' من '+ar(cap)+'.</p><div class="grid-cards">'+
    DS.deco.map(it=>{ const gw=E.gateWhy(c,it.st,it.req); const w=why||(gw?it.n+': '+gw:'')||(n>=cap?'بلغت حد الزينة ('+ar(cap)+') — يزيد ١٠ مع كل مرحلة، أو أزل قطعة':(c.fund<it.p?'ينقص الصندوق '+fmt(it.p-c.fund)+' لشراء '+it.n:'')); const cnt=(c.deco||[]).filter(d=>d.k===it.k).length;
      return '<button class="bc cc'+(w?' off':'')+'" data-dk="'+it.k+'"'+U.no(w)+'><div class="im" style="font-size:42px;display:grid;place-items:center">'+it.em+'</div><div class="tx"><span class="nm">'+esc(it.n)+'</span><span class="rw"><span>'+fmt(it.p)+'</span><span>'+(cnt?'عندك '+ar(cnt):'')+'</span></span>'+gateTag(c,it.st,it.req)+'</div></button>'; }).join('')+'</div>',
    b=>b.querySelectorAll('[data-dk]').forEach(x=>x.onclick=()=>{ decoMode=x.dataset.dk; U.close(); decoBanner(); })); }
function decoBanner(){ const c=E.city(me().city), it=E.DS.deco.find(d=>d.k===decoMode); if(!it) return; const bn=$('#banner'); bn.style.display='block'; bn.style.cursor='pointer';
  bn.textContent=it.em+' اضغط على أرض في المدينة لتضع «'+it.n+'» ('+ar(it.p)+' من الصندوق '+fmt(c.fund)+') · اضغط قطعة لتزيلها · القطع '+ar((c.deco||[]).length)+'/'+ar(E.decoCap(c))+' · ✓ اضغط هنا للإنهاء'; bn.onclick=endDeco; }
function endDeco(){ decoMode=null; const bn=$('#banner'); bn.style.display='none'; bn.onclick=null; bn.style.cursor=''; }
// خريطة أراضي المدينة لاختيار مكان المبنى
function lotGrid(c,sel,self,allow){ const L=E.cityLayout(c).lots; E.ensureLots(c); const XP=E.cx(c); const xs=[...new Set(L.map(l=>l[0]))].sort((a,b)=>a-b), zs=[...new Set(L.map(l=>l[1]))].sort((a,b)=>a-b); const by={}; c.bld.filter(b=>b.sz).forEach(b=>by[b.lot]=b);
  let h='<div class="lotGrid" style="grid-template-columns:repeat('+xs.length+',1fr)">'; zs.forEach(z=>xs.forEach(x=>{ const i=L.findIndex(l=>l[0]===x&&l[1]===z); if(i<0){ h+='<i></i>'; return; } const b=by[i];
    if(XP.park.includes(i)){ h+='<span class="lot busy" style="background:#CFE7B8">🌳 حديقة</span>'; return; } if(XP.lake.includes(i)){ h+='<span class="lot busy" style="background:#BFE3F5">💧 بحيرة</span>'; return; }
    if(b&&b!==self) h+='<span class="lot busy" title="'+esc(E.bn(b.n))+'">'+esc(E.bn(b.n).split(' ')[0])+'</span>'; else h+=(b&&b===self?'<span class="lot here">📍 هنا</span>':'<button class="lot'+(i===sel?' on':'')+'" data-lot="'+i+'"'+(allow?U.no(allow(i)):'')+'>أرض '+ar(i+1)+'</button>'); }));
  return h+'</div><p class="small muted" style="margin:4px 0 0">«أرض ١» الأقرب لوسط المدينة. الأرقام نفسها مكتوبة على الأراضي الفارغة في المشهد.</p>'; }
function citySetup(c,def,lot,col){ const free=E.freeLots(c); lot=free.includes(lot)?lot:free[0]; col=col??''; const cc=E.canColor(def.n);
  U.sheet('🔨 '+E.bn(def.n),'<p class="muted" style="margin-top:0">'+esc(def.why)+'</p>'+(cc?'<h3 class="dsH">لون الواجهات</h3>'+swatches(E.DS.bcol,col,'bc',E.designWhy(c)):'<p class="small muted">ساحة مفتوحة بلا واجهات تُلوَّن.</p>')+'<h3 class="dsH">اختر الأرض</h3>'+lotGrid(c,lot)+
    '<button class="b-cu" id="csGo" style="min-height:52px;width:100%;margin-top:10px">🔨 ابدأ البناء — '+fmt(def.p)+' من الصندوق</button>', b=>{
    b.querySelectorAll('[data-bc]').forEach(x=>x.onclick=()=>citySetup(c,def,lot,x.dataset.bc)); b.querySelectorAll('[data-lot]').forEach(x=>x.onclick=()=>citySetup(c,def,+x.dataset.lot,col));
    b.querySelector('#csGo').onclick=()=>{ const w=E.cityBuild(c,def,{lot,col}); if(w) return U.fail(w); U.close(); U.toast('بدأ المقاول: '+E.bn(def.n)+' على أرض '+ar(lot+1)); E.save(); render(); }; }); }
function cityBldSheet(c,b,mode){ const d=E.CITYN[b.n], why=amWhy(c)||E.designWhy(c), mine=c.id===me().city; const cost=E.moveCost(c,b);
  let h='<div class="card"><img src="'+R.thumb(b.n,b.sz)+'" alt="" style="max-height:110px;align-self:center"><span>'+esc(d.why)+'</span>'+(d.perk?'<span class="tag t-ok">'+esc(d.perk)+'</span>':'')+'<span class="small muted">'+(b.st==='build'?'يُبنى — باقي '+E.dur(b.t1-E.now()):'مكتمل')+' · على أرض '+ar(b.lot+1)+'</span></div>';
  if(mine){ if(E.canColor(b.n)) h+='<h3 class="dsH">لون الواجهات <span class="small muted">— '+(b.st==='build'?'مجاني أثناء البناء':fmt(cost)+' من الصندوق')+'</span></h3>'+swatches(E.DS.bcol,b.col||'','rc',why);
    h+='<h3 class="dsH">مكان المبنى <span class="small muted">— النقل '+fmt(cost)+' من الصندوق</span></h3>'+(mode==='move'?lotGrid(c,-1,b):'<button class="b-line" id="mvL"'+U.no(why||(b.st!=='done'?'انتظر اكتمال البناء ثم انقله':(E.freeLots(c).length?'':'لا أرض فارغة في المدينة')))+'>📍 انقله لأرض أخرى</button>'); }
  U.sheet(E.bn(b.n),h,x=>{ x.querySelectorAll('[data-rc]').forEach(q=>q.onclick=()=>{ const w=E.cityRecolor(c,me(),b,q.dataset.rc); if(w) return U.fail(w); E.save(); render(); cityBldSheet(c,b); });
    const mv=x.querySelector('#mvL'); if(mv) mv.onclick=()=>cityBldSheet(c,b,'move');
    x.querySelectorAll('[data-lot]').forEach(q=>q.onclick=()=>{ const w=E.cityMove(c,me(),b,+q.dataset.lot); if(w) return U.fail(w); U.toast('📍 نُقل '+E.bn(b.n)+' لأرض '+ar(+q.dataset.lot+1)); E.save(); U.close(); render(); }); }); }
function voteSheet(c){ const s=me(), v=c.vote; if(!v) return U.toast('ما فيه تصويت مفتوح الحين');
  U.sheet('انتخاب '+E.T('amin'),'<p class="muted" style="margin-top:0">المرشحون الأكثر عملاً في أحيائهم خلال الفترة. صوتك سري، ولا تصويت للنفس. يُغلق بعد '+E.dur(v.close-E.now())+'.</p>'+v.cands.map(i=>{ const t=E.st(i); const self=i===s.id;
    return '<div class="card" style="margin-bottom:8px"><div class="row"><b class="k" style="font-size:22px">حي '+(t.hayName?esc(t.hayName)+' ':'')+ar(t.hay)+'</b><span class="tag t-wait">'+E.LEVELS[E.lvlOf(t)].n+'</span></div><span class="small">بنى '+ar(t.bld.filter(b=>b.st==='done').length)+' مبنى · حوّل للمدينة '+fmt(t.xfer)+' · '+ar(t.pts-(t.perStart??0))+' نقطة عمل في الفترة</span>'+
    '<button class="'+(self?'b-line':'b-cu')+'" data-v="'+i+'"'+U.no(self?'ما يصير تصوّت لنفسك':v.voted[s.id]?'صوّتّ من قبل — صوت واحد لكل عمدة':'')+'>'+(self?'أنت مرشح — لا تصويت للنفس':'صوّت له')+'</button></div>'; }).join(''),
    b=>b.querySelectorAll('[data-v]').forEach(x=>x.onclick=()=>{ const w=E.vote(s,+x.dataset.v); if(w) return U.fail(w); U.toast('وصل صوتك — شكراً'); E.save(); U.close(); render(); })); }
U.voteSheet=()=>voteSheet(E.city(me().city));

// ---------- التحدي ----------
let chalTimer=null;
function chalView(d){
  const s=me(); const set=S().set;
  if(!set.chalOn){ d.innerHTML='<div class="wrap"><h2>'+esc(E.T('chal'))+'</h2><p class="muted">التحدي موقوف الآن من الإعدادات.</p></div>'; return; }
  const qi=E.chalQ(s); const q=E.D.q[qi]; const done=s.chal.res;
  if(!s.chal.opened) s.chal.opened=Date.now();
  const left=set.chalTime?Math.max(0,set.chalTime-Math.floor((Date.now()-s.chal.opened)/1000)):null;
  d.innerHTML='<div class="wrap"><h2>'+esc(E.T('chal'))+'</h2><p class="muted" style="margin:0">سؤال واحد كل يوم، مختلف لكل عمدة ولا يتكرر عليك. المكافأة '+ar(set.chalReward)+' '+E.T('curs')+' ونقطة. الخطأ لا يُنقص شيئاً.</p>'+
   '<div class="qcard"><span>ما معنى هذه الكلمة؟</span><span class="w">'+esc(q.w)+'</span><span class="small">سورة '+esc(q.s)+'</span>'+(!done&&left!=null?'<span class="tag" style="background:rgba(255,255,255,.2)" id="qT">⏱ '+ar(left)+' ث</span>':'')+'</div>'+
   s.chal.opts.map(o=>'<button class="opt'+(done&&o===q.a?' ok':'')+(done&&o!==q.a&&s.chal.pick===o?' no':'')+'" data-o="'+esc(o)+'"'+U.no(done?'جاوبت سؤال اليوم — سؤال جديد بكرة':'')+'>'+esc(o)+(done&&o===q.a?' ✓':'')+'</button>').join('')+
   (done?'<div class="card"><b class="k" style="font-size:22px;color:'+(done==='ok'?'var(--gr)':'var(--mu)')+'">'+(done==='ok'?'أحسنت! +'+ar(set.chalReward)+' '+E.T('curs')+' · +١ نقطة':'الجواب الصحيح بالأخضر — والخطأ ما ينقص شيئاً')+'</b><span class="muted">سؤال جديد غداً بإذن الله.</span></div>':'')+'</div>';
  d.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{ if(left===0) return U.toast('انتهى وقت السؤال'); s.chal.pick=b.dataset.o; const ok=E.answer(s,b.dataset.o); E.save(); if(ok) { const r=b.getBoundingClientRect(); R.burst(r.left+r.width/2, r.top-50, 30); } render(); });
  clearInterval(chalTimer); if(!done&&left!=null) chalTimer=setInterval(()=>{ const t=$('#qT'); if(!t){ clearInterval(chalTimer); return; } const l=Math.max(0,set.chalTime-Math.floor((Date.now()-s.chal.opened)/1000)); t.textContent='⏱ '+ar(l)+' ث';
    if(l===0){ clearInterval(chalTimer); s.chal.res='no'; s.chal.seen.push(s.chal.q); E.quest(s,'chal'); E.save(); render(); } },500);
}

// ---------- الترتيب ----------
let rankCity=null;
function rankView(d){
  const s=me(); const cs=[...S().cities].sort((a,b)=>E.cityAvg(b)-E.cityAvg(a)); if(rankCity==null) rankCity=s.city;
  const hide=!S().set.showOtherCities;
  const hoods=E.cityHoods(E.city(rankCity)).sort((a,b)=>b.pts-a.pts);
  const c0=E.city(rankCity);
  d.innerHTML='<div class="wrap"><h2>الترتيب</h2><p class="muted" style="margin:0">المدن بمتوسط نقاط المستوى — لا بالمجموع، حتى لا تفوز مدينة بعدد طلابها. يُعلن الترتيب والألقاب مساء كل سبت.</p>'+
   cs.map((c,i)=>'<div class="rank'+(S().coty===c.id?' w':'')+'"><span class="n">'+ar(i+1)+'</span><span style="width:12px;height:36px;border-radius:6px;background:'+c.color+'"></span><span style="flex:1;font-weight:600">مدينة '+esc(c.name)+'<br><span class="small muted">'+E.CITY_STAGES[E.cityStage(c)]+(c.amin!=null?' · الأمين حي '+ar(E.st(c.amin).hay):'')+'</span></span>'+(S().coty===c.id?'<span class="tag t-wait">'+esc(E.T('coty'))+'</span>':'')+'<span class="v">'+ar(Math.round(E.cityAvg(c)))+'</span></div>').join('')+
   '<h3 class="k" style="margin:10px 0 0;font-size:22px">أفضل الأحياء</h3><div class="tabs">'+S().cities.map(c=>'<button data-rc="'+c.id+'" class="'+(c.id===rankCity?'on':'')+'" '+U.no(hide&&c.id!==s.city?'المشرف أخفى تفاصيل المدن الأخرى — ترى ترتيبها فقط':'')+'>'+esc(c.name)+'</button>').join('')+'</div>'+
   hoods.map((h,i)=>'<div class="rank'+(h.id===s.id?' me':'')+(c0.woty===h.id?' w':'')+'"><span class="n">'+ar(i+1)+'</span><span class="tag t-off">'+ar(E.lvlOf(h)+1)+'</span><span style="flex:1;font-weight:600">حي '+(h.hayName?esc(h.hayName)+' ':'')+ar(h.hay)+(h.id===s.id?' — حيّك':'')+'</span>'+(c0.woty===h.id?'<span class="tag t-wait">'+esc(E.T('woty'))+'</span>':'')+(c0.amin===h.id?'<span>🔑</span>':'')+'<span class="v">'+ar(h.pts)+'</span>'+(h.id!==s.id&&h.city===s.city?'<button class="b-line small" data-vs="'+h.id+'" style="min-height:32px">زُر</button>':'')+'</div>').join('')+'</div>';
  d.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{ rankCity=+b.dataset.rc; render(); });
  d.querySelectorAll('[data-vs]').forEach(b=>b.onclick=()=>{ visit=+b.dataset.vs; tab='hay'; render(); });
}

// ---------- حسابي ----------
function meView(d){
  const s=me(); const c=E.city(s.city); const L=E.lvlOf(s);
  const log=S().recs.filter(r=>r.sid===s.id).slice(-12).reverse();
  d.innerHTML='<div class="wrap"><h2>حسابي</h2>'+
   '<div class="card"><div class="row"><b class="k" style="font-size:24px">العمدة '+esc(s.name)+'</b>'+s.badges.map(b=>'<span class="tag t-wait">'+esc(b)+'</span>').join('')+'</div><div class="kv"><b>الحي</b><span>رقم '+ar(s.hay)+(s.hayName?' — حي '+esc(s.hayName):'')+'</span><b>المدينة</b><span>'+esc(c.name)+'</span><b>المرحلة</b><span>'+esc(s.grade)+'</span><b>المستوى</b><span>'+E.LEVELS[L].n+' ('+ar(s.pts)+' نقطة)</span><b>السكان</b><span>'+ar(E.people(s))+'</span><b>دخل يومي متوقع</b><span>'+ar(E.dailyIncome(s))+' (حد السوق '+ar(S().set.marketCap)+')</span><b>النتيجة التقريبية</b><span>'+ar(E.result(s))+'٪ (٨٥٪ مستوى نسبة لأعلى حي + ١٥٪ تقييم المعلم)</span></div>'+
   (s.hayName?'':'<div class="row"><input id="hn" placeholder="اسم حيّك (مثل: الوفاء)" maxlength="14"><button class="b-cu" id="hnB">سمِّ حيّك</button></div>')+'</div>'+
   '<div class="card"><b class="k" style="font-size:20px">مهام الانطلاقة</b>'+E.QUESTS.map(q=>'<div class="row" style="justify-content:space-between"><span>'+(s.quests[q.k]?'✅':'⬜')+' '+esc(q.n)+'</span><span class="small muted">'+ar(q.r)+' '+E.T('curs')+'</span></div>').join('')+'<span class="small muted">'+(E.inLaunch(s)?'باقي من أسبوع الانطلاقة: '+E.dur(S().set.launchDays*E.DAY-(E.now()-s.joined)):'انتهى أسبوع الانطلاقة')+'</span></div>'+
   '<div class="card"><b class="k" style="font-size:20px">سجل رصيدي من الحلقة</b>'+(log.length?log.map(r=>'<div class="row" style="justify-content:space-between;border-bottom:1px dashed var(--ln)"><span>'+esc(E.ITEMS.find(i=>i.k===r.k).n)+' · '+E.dateLabel(r.day)+'</span>'+(r.sync?'<span class="tag t-ok">+'+ar(r.d)+'</span>':'<span class="tag t-wait">يصل بعد سحب نشيط</span>')+'</div>').join(''):'<span class="muted small">لا سجل بعد — يُرصد بعد أول يوم حلقة، ويصل رصيده بعد يومين.</span>')+'</div>'+
   '<div class="card"><b class="k" style="font-size:20px">زيارة إخوانك</b><div class="row">'+E.cityHoods(c).filter(x=>x.id!==s.id).map(x=>'<button class="b-line" data-vs="'+x.id+'">حي '+ar(x.hay)+'</button>').join('')+'</div></div>'+
   '<div class="card"><b class="k" style="font-size:20px">وقتي</b><span>استعملت اليوم '+ar(Math.floor(s.used/60))+' من '+ar(E.limitOf(s))+' دقيقة. الموقع يُغلق وقت الحلقة، ويفتح للبناء '+ar(S().set.openFrom)+'–'+ar(S().set.openTo)+'.</span><button class="b-line" id="logout">خروج</button></div></div>';
  const hb=d.querySelector('#hnB'); if(hb) hb.onclick=()=>{ const v=d.querySelector('#hn').value.trim(); if(!v) return U.toast('اكتب اسم الحي أولاً'); s.hayName=v; E.quest(s,'name'); E.save(); render(); };
  d.querySelectorAll('[data-vs]').forEach(b=>b.onclick=()=>{ visit=+b.dataset.vs; tab='hay'; render(); });
  d.querySelector('#logout').onclick=showLogin;
}

// ---------- طابور الإشعارات ----------
function showNotif(){
  if(S().role!=='omda'||$('#login').classList.contains('on')) return;
  const s=me(); if(!s.notif.length){ $('#modal').classList.remove('on'); return; }
  s.notif.sort((a,b)=>a.pr-b.pr); const n=s.notif[0]; const total=s.notif.length;
  const cls=n.kind==='gain'||n.kind==='manual+'?'gain':(n.kind==='manual-'?'loss':(n.kind==='stop'?'stop':''));
  const icon={gain:'💰','manual+':'🎉','manual-':'📝',stop:'⛔',level:'🏗️',quest:'✅',woty:'👑',amin:'🔑',vote:'🗳️',wake:'🌅',first:'🥇',welcome:'',offer:'🏷️',info:'⭐',rename:'✏️',value:'📢'}[n.kind]||'🔔';
  $('#mBox').className='m '+cls;
  $('#mBox').innerHTML=(total>1?'<span class="cnt">'+ar(1)+' من '+ar(total)+'</span>':'')+(n.kind==='welcome'?'<div style="width:90px;height:114px">'+markHTML()+'</div>':'<div style="font-size:44px">'+icon+'</div>')+
    '<h3>'+esc(n.title)+'</h3>'+(n.lines?'<div class="lines">'+n.lines.map(l=>'<div><span>'+esc(l[0])+'</span><b>'+(l[1]>0?'+':'')+ar(l[1])+'</b></div>').join('')+'</div>':'')+'<p style="margin:0">'+esc(n.body||'')+'</p>'+
    '<button class="'+(cls==='loss'?'b-line':'b-cu')+'" id="mOk" style="min-height:50px;width:100%">'+esc(n.btn||'تم')+'</button>';
  $('#modal').classList.add('on');
  $('#mOk').onclick=()=>{ s.notif.shift(); E.save(); if(n.kind==='gain'||n.kind==='manual+'){ const r=$('#mOk').getBoundingClientRect(); R.burst(r.left+r.width/2,r.top,24); }
    if(n.go==='vote'){ $('#modal').classList.remove('on'); go('city'); setTimeout(U.voteSheet,200); return; } showNotif(); hud(); };
}
U.showNotif=showNotif;

// ---------- شريط التجربة ----------
function demoBar(){
  const sel=$('#pickSt'); sel.innerHTML=S().cities.map(c=>'<optgroup label="مدينة '+c.name+'">'+E.cityHoods(c).map(s=>'<option value="'+s.id+'"'+(s.id===S().me?' selected':'')+'>حي '+ar(s.hay)+' — '+s.name+'</option>').join('')+'</optgroup>').join('');
  $$('#demo [data-role]').forEach(b=>b.classList.toggle('on',b.dataset.role===S().role));
  $$('#demo [data-sp]').forEach(b=>b.classList.toggle('on',(S().paused?0:S().speed)===+b.dataset.sp));
  sel.style.display=S().role==='omda'?'':'none';
}
$('#demo').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.role){ S().role=b.dataset.role; E.save(); demoBar(); render(); }
  if(b.dataset.sp!=null){ const v=+b.dataset.sp; if(v===0) S().paused=true; else { S().paused=false; S().speed=v; } demoBar(); }
  if(b.id==='skip'){ E.skipDay(); dailyLogin(); E.save(); render(); U.toast('انتقلت إلى عصر '+E.dateLabel(E.today())); }
  if(b.id==='gift'&&window.OMDA_MODE==='teacher'){ const s=me(), c=E.city(s.city); s.bal+=10000; c.fund+=10000; E.save(); hud(); render(); U.toast('أُضيف ١٠٬٠٠٠ لحيّك و١٠٬٠٠٠ لصندوق مدينة '+c.name+' — للتجربة فقط'); return; }
  if(b.id==='gift'){ const s=me(); s.bal+=10000; E.logAct('النسخة التجريبية','رصيد تجريبي +10000 لحي '+ar(s.hay)); E.save(); hud(); U.toast('أُضيف ١٠٬٠٠٠ '+E.T('cur')+' لحي '+ar(s.hay)+' — للتجربة فقط'); }
  if(b.id==='rst'){ U.sheet('البدء من جديد','<p>تمسح كل التقدم في هذه النسخة التجريبية وتبدأ من يوم الانطلاقة. لا يمكن التراجع.</p><button class="b-ch" id="rsY">امسح وابدأ من جديد</button>',x=>x.querySelector('#rsY').onclick=()=>{ E.reset(); U.close(); demoBar(); showLogin(); render(); }); }
});
$('#pickSt').onchange=e=>{ const old=me(); old.ai=true; S().me=+e.target.value; const s=me(); s.ai=false; if(!s.loggedOnce) E.notify(s,{pr:3,kind:'welcome',title:'أهلاً بالعمدة',body:'هذا حي '+ar(s.hay)+' في مدينة '+E.city(s.city).name+'.',btn:'هيا'}); visit=null; aminMode=false; E.save(); showLogin(); render(); };

// ---------- الحلقة ----------
let lastReal=performance.now(), lastSec=0, lastDay=E.today(), saveT=0;
function loop(now){
  const dt=now-lastReal; lastReal=now; E.tick(dt);
  if(S().role==='omda' && !document.hidden && !S().paused){ const s=me(); if(aminMode) s.usedAmin+=dt/1000; else s.used+=dt/1000; }
  if(now-lastSec>500){ lastSec=now; $('#clk').textContent=E.dateLabel(E.today())+' · '+E.clock(E.now())+' · اليوم '+ar(E.today()+1)+' من البرنامج';
    if(E.today()!==lastDay){ lastDay=E.today(); dailyLogin(); render(); }
    if(S().role==='omda'){ hud(); nextStep(); updCollect(); if(tab==='city'&&now-(U._cr||0)>4000){ U._cr=now; render(); } showNotif(); } else if(window.AD && now-(U._ar||0)>3000){ U._ar=now; AD.tickRender&&AD.tickRender(); }
    ticker(); }
  if(now-saveT>5000){ saveT=now; E.save(); }
  requestAnimationFrame(loop);
}
demoBar(); render(); showLogin(); requestAnimationFrame(loop);
U.demoBar=demoBar; U.me=me;
})();
