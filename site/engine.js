/* ===== محرك مسابقة العمدة: الحالة والزمن والاقتصاد والمحاكاة ===== */
(function(){
const D = window.OMDA_DATA;
const HOUR = 3600e3, DAY = 24*HOUR, MIN = 60e3;
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = n => String(n).replace(/\d/g, d => AR[d]);
const fmt = n => ar(Math.round(n).toLocaleString('en-US').replace(/,/g,'٬'));
const WD = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const START = new Date(2027,0,3); // أحد
const LEVELS = [
  {n:'أرض خلاء',p:0},{n:'حي ناشئ',p:40},{n:'حي عامر',p:130},{n:'حي مكتمل الخدمات',p:280},
  {n:'حي نموذجي',p:430},{n:'حي متميّز',p:560},{n:'حي العمدة',p:720}];
const GRID = [8,10,12,14,16,16,16];
const CITY_STAGES = ['مدينة نائمة','المدينة تستيقظ','مدينة عامرة','مدينة مزدهرة','العاصمة'];
const STAGE_AT = [0,0,5,13,21];
// مبانٍ تتم على مستوى الحي كله (لا تُوضع في مربع): تغيّر المشهد
const INFRA = ['مصنع مياه','طرق','أرصفة','شبكة مياه','شبكة صرف','سور الحي','لوحة اسم الحي','شجر','تركيب إنارات','إشارات','مظلات انتظار','زخرفة الطرق'];
const BIG = ['بيوت','مزرعة','مزرعة نخيل','حضيرة أبقار وأغنام','حضيرة دجاج','مسجد','جامع الحي','مدرسة','حديقة الحي','ساحة ألعاب','مركز تحفيظ الحي','مواقف سيارات','محطة وقود','مطعم','نادي الحي','مجلس الحي','محطة خلط خرسانة','مصنع حديد','معمل ألبان','مسلخ'];
const SHOPS = D.hay.filter(h=>h.cat==='خدمة').map(h=>h.n);
// الحظائر لها ساحة (٣×٣) تتمشى فيها الحيوانات
const YARD = ['حضيرة أبقار وأغنام','حضيرة دجاج'];
D.hay.forEach(h=>{ h.infra = INFRA.includes(h.n); h.sz = h.infra?0:(YARD.includes(h.n)?3:(BIG.includes(h.n)?2:1)); });
const CITY_INFRA=['طريق سريع','ساهر','رسوم المواقف','جسور مشاة'];
D.city.forEach(c=>{ c.sz = CITY_INFRA.includes(c.n)?0:(c.p>=500?3:2); });
const HAYN = Object.fromEntries(D.hay.map(h=>[h.n,h]));
const CITYN = Object.fromEntries(D.city.map(c=>[c.n,c]));

const ITEMS = [ // بنود الكسب
  {k:'tas', n:'إنجاز الحد اليومي في التسميع', d:12, p:1},
  {k:'att', n:'حضور الحلقة في وقتها', d:6, p:1},
  {k:'late', n:'الحضور متأخراً', d:3, p:1},
  {k:'out', n:'حضور الطلعة في وقتها', d:20, p:1},
  {k:'outl', n:'حضور الطلعة متأخراً', d:10, p:1},
  {k:'juz', n:'اجتياز اختبار جزء كامل', d:120, p:1},
  {k:'chal', n:'الإجابة الصحيحة في تحدي الكلمة', d:3, p:1},
  {k:'login', n:'الدخول اليومي للموقع', d:0, p:2},
  {k:'collect', n:'تحصيل الدخل اليومي', d:0, p:1},
];
const QUESTS = [
  {k:'name', n:'سمِّ حيّك', r:5}, {k:'first', n:'أول مبنى', r:5}, {k:'chal', n:'أول تحدٍّ', r:5},
  {k:'visit', n:'زيارة أخ وتحية 💚', r:5}, {k:'two', n:'يوما حلقة كاملان', r:10},
  {k:'five', n:'خمسة مبانٍ', r:10}, {k:'lvl2', n:'حي ناشئ', r:10}];

// ---------- أسماء تجريبية ----------
const FN = ['عبدالله','محمد','عبدالرحمن','فيصل','سلطان','خالد','يوسف','عمر','أنس','بدر','تركي','حمزة','زياد','سعد','مازن','نواف','ريان','هشام','وليد','إياد','ماجد','فهد','عبدالعزيز','أحمد','سلمان','مهند','راكان','بندر','معاذ','عادل','طلال','ياسر','حسام','سامي','غازي','لؤي','مشعل','نايف','هاني','باسل','قصي','رائد','صالح'];
const LN = ['الزهراني','الغامدي','الحربي','العتيبي','القحطاني','الشهري','المالكي','السلمي','الجهني','الثبيتي','العمري','البلوي','المطيري','الأحمدي','الشمراني'];
function rng(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s>>>=0; s^=s>>17; s^=s<<5; s>>>=0; return s/4294967296; }; }

function defaults(){
  return {
    marketCap:18, moveCost:10, nasheet:true, nasheetDelay:2, chalOn:true, chalReward:3, chalTime:60,
    showOtherCities:true, openFrom:16, openTo:22, enforceHours:false, dailyLimit:60, aminLimit:30,
    termWeeks:2, candidates:3, voteHours:24, noRepeatAmin:true, launchDays:7, launchCut:50,
    elecShare:20, himmaCount:2, himmaLead:2, movers:2, adhan:true, firstCityBonus:50, thieves:true,
  };
}
function defaultTerms(){
  return { comp:'العمدة', omda:'العمدة', omdas:'العمد', hay:'الحي', city:'المدينة', amin:'أمين المدينة',
    cur:'دينار', curs:'دنانير', pts:'نقاط المستوى', speed:'التسريع', extra:'البنّاء الإضافي', himma:'يوم الهمّة',
    chal:'تحدي الكلمة', deed:'صكّ الأرض', fund:'صندوق المدينة', builder:'البنّاء', woty:'عمدة الأسبوع', coty:'مدينة الأسبوع' };
}

function newState(){
  const r = rng(20270103);
  const cities = [
    {id:0,name:'النخيل',color:'#2F6B57',n:5},{id:1,name:'الرواشن',color:'#9C5A2B',n:5},{id:2,name:'الساحل',color:'#2E5A7A',n:5}];
  const S = { v:3, t:16*HOUR+5*MIN, speed:60, paused:false, day:0, me:2, role:'omda', view:'hay',
    set:defaults(), terms:defaultTerms(), rename:{}, values:[{from:0, v:Object.fromEntries(ITEMS.map(i=>[i.k,{d:i.d,p:i.p}]))}],
    cities:[], st:[], recs:[], news:[], log:[], manual:[], offers:[], seq:1, wokeFirst:false, launchAt:0 };
  let hay=101, ni=0;
  cities.forEach(c=>{
    S.cities.push({id:c.id,name:c.name,color:c.color,fund:0,pend:0,bld:[],amin:null,lastAmin:null,termEnd:null,
      vote:null,woke:null,stage:0,weekStart:0,wins:0,elecHistory:[], plots:[]});
    for(let i=0;i<c.n;i++){
      const skill = 0.45 + r()*0.5; // احتمال الحضور والتسميع
      S.st.push({ id:S.st.length, hay:hay++, name:FN[ni%FN.length]+' '+LN[(ni*7)%LN.length], city:c.id,
        grade:['أول متوسط','ثاني متوسط','ثالث متوسط'][c.id===0?0:(c.id===1?1:2)], pass:String(100000+Math.floor(r()*899999)),
        skill, ai:true, bal:15, pts:0, wk0:0, per0:0, bld:[], hayName:'', helps:{speed:null,extra:null,himma:[]},
        quests:{}, notif:[], inbox:[], lastLogin:-1, logins:[], restrict:null, limit:null, used:0, usedAmin:0,
        chal:{day:-1,res:null,seen:[]}, greet:{}, collected:{day:-1,amt:0,pt:false}, xfer:0, badges:[], visits:0, reachedL3:null, joined:0 });
      ni++;
    }
  });
  S.st.forEach(s=>{ s.wk0=0; });
  // ترتيب قطع الأحياء على خريطة المدينة
  S.cities.forEach(c=>{ c.plots = S.st.filter(s=>s.city===c.id).map(s=>s.id); });
  const me = S.st[S.me]; me.ai=false;
  me.notif.push({pr:3,kind:'welcome',title:'أهلاً بالعمدة',body:'استلمت أرضك خلاء. ابدأ ببئر الماء والكسارة — أول دخلٍ لحيّك. وكل دينار تكسبه من حلقتك يبني حيّك.',btn:'يا الله نبدأ'});  me.notif.push({pr:3,kind:'welcome',title:'أهلاً بالعمدة',body:'استلمت أرضك خلاء. ابدأ ببئر الماء والكسارة — أول دخلٍ لحيّك. وكل دينار تكسبه من حلقتك يبني حيّك.',btn:'يا الله نبدأ'});
  if(window.OMDA_MODE==='teacher'){ // نسخة المعلمين: تبدأ من أول البناء، وأنت عمدة الحي وأمين المدينة معاً، برصيد للحي ورصيد للمدينة
    const c=S.cities[me.city]; c.woke=S.t; c.amin=me.id; c.hadAmin=true; c.termEnd=null; c.electAt=null; c.fund=5000; me.bal=5000; S.set.thieves=true;
    me.notif=[{pr:3,kind:'welcome',title:'أهلاً بك في نسخة المعلمين',body:'أنت عمدة حي '+ar(me.hay)+' وأمين مدينة '+c.name+' معاً. رصيد حيّك ٥٠٠٠ ورصيد صندوق المدينة ٥٠٠٠، والأرض خلاء من البداية. ابنِ حيّك من «ابنِ»، وادخل «المدينة» ثم «🔑 الأمانة» لتبني للمدينة وتصمّمها وتوسّعها وتؤمّنها. أدوات السرعة في الشريط العلوي (×٦٠، ×٦٠٠، اليوم التالي)، وزر «💰 +١٠٠٠٠» يزيد رصيدك.',btn:'نبدأ'}]; }
  return S;
}

// ---------- أدوات ----------
const E = {};
let S = null;
E.D=D; E.ar=ar; E.fmt=fmt; E.HOUR=HOUR; E.DAY=DAY; E.MIN=MIN; E.LEVELS=LEVELS; E.WD=WD; E.ITEMS=ITEMS; E.QUESTS=QUESTS;
E.HAYN=HAYN; E.CITYN=CITYN; E.INFRA=INFRA; E.CITY_STAGES=CITY_STAGES; E.GRID=GRID;
E.get = ()=>S;
const SKEY=window.OMDA_MODE==='teacher'?'omda-teacher-v1':'omda-demo-v4';
E.load = ()=>{ try{ const j=localStorage.getItem(SKEY); if(j){ S=JSON.parse(j); if(S.set&&S.set.thieves===undefined) S.set.thieves=true; E.fixStreets(); return; } }catch(e){} S=newState(); };
// أي مبنى قديم واقف على شارع يُنقل مجاناً إلى منطقة بناء
E.fixStreets = ()=>{ for(const s of S.st){ for(const b of s.bld){ if(!b.sz||b.x<0) continue; let bad=false; for(let i=0;i<b.sz;i++)for(let j=0;j<b.sz;j++) if(E.isStreet(s,b.x+i,b.y+j)) bad=true; if(E.needsRoad(b.n)&&!E.onRoad(s,b.x,b.y,b.sz)) bad=true; if(bad){ const ox=b.x, oy=b.y; b.x=-99; b.y=-99; const f=E.freeSpot(s,b.sz,b.n); if(f){ b.x=f[0]; b.y=f[1]; } else { b.x=ox; b.y=oy; } } } } };
E.save = ()=>{ try{ localStorage.setItem(SKEY, JSON.stringify(S)); }catch(e){} };
E.reset = ()=>{ S=newState(); E.save(); };
E.now = ()=>S.t;
E.dayOf = t=>Math.floor(t/DAY);
E.today = ()=>E.dayOf(S.t);
E.wd = d=>d%7; // 0 = الأحد
E.dateLabel = d=>{ const x=new Date(START); x.setDate(x.getDate()+d); return WD[d%7]+' '+ar(x.getDate())+'/'+ar(x.getMonth()+1); };
E.clock = t=>{ const h=Math.floor((t%DAY)/HOUR), m=Math.floor((t%HOUR)/MIN); return ar(String(h).padStart(2,'0'))+':'+ar(String(m).padStart(2,'0')); };
E.hourOf = t=>(t%DAY)/HOUR;
E.dur = ms=>{ ms=Math.max(0,ms); const d=Math.floor(ms/DAY), h=Math.floor(ms%DAY/HOUR), m=Math.ceil(ms%HOUR/MIN);
  if(d) return ar(d)+'ي '+ar(h)+'س'; if(h) return ar(h)+'س '+ar(m%60)+'د'; return ar(m)+' د'; };
E.T = k=>S.terms[k]||k;
E.bn = n=>S.rename[n]||n; // اسم المبنى المعدّل
E.me = ()=>S.st[S.me];
E.st = id=>S.st[id];
E.city = id=>S.cities[id];
E.lvl = p=>{ let l=0; LEVELS.forEach((L,i)=>{ if(p>=L.p) l=i; }); return l; };
E.lvlOf = s=>E.lvl(s.pts);
E.grid = s=>GRID[E.lvlOf(s)];
E.val = (k,day)=>{ let v=S.values[0].v[k]; for(const x of S.values) if(x.from<=day) v=x.v[k]; return v; };
E.isTahfeez = d=>E.wd(d)<=3; E.isOuting = d=>E.wd(d)===4;
// صندوق البريد: رسائل الحي في s.inbox (مع الإشعارات) ورسائل المدينة في c.inbox. cat: notif/res/inc/saher/co
E.mail = (s,m)=>{ if(s.ai) return; m.id=S.seq++; m.t=S.t; s.inbox.unshift(m); if(s.inbox.length>80) s.inbox.length=80; };
E.cmail = (c,m)=>{ m.id=S.seq++; m.t=S.t; (c.inbox=c.inbox||[]).unshift(m); if(c.inbox.length>60) c.inbox.length=60; };
E.unread = s=>{ const c=S.cities[s.city]; return s.inbox.filter(m=>m.t>(s.mailSeen||-1)).length+(c.inbox||[]).filter(m=>m.t>(s.cmailSeen||-1)).length; };
// رسائل السكان (شكوى أو شكر) حسب حال الحي — رسالة واحدة في اليوم، مشهد فقط
function residentMail(s,r){ const has=n=>E.has(s,n), L=E.lvlOf(s), C=[], T=[];
  if(!has('طرق')&&L>=1) C.push(['dust','الغبار تعبنا 😷','الشوارع ترابية والغبار يدخل البيوت — نتمنى «طرق» تزفلت الحي']);
  if(!has('شبكة مياه')&&L>=1) C.push(['water','الماء يجينا بالوايت 🚚','نحتاج «شبكة مياه» توصل الماء لكل بيت']);
  if(!has('مصنع مياه')) C.push(['river','النهر جاف والبئر اللي عنده مهجور 🏜️','لو يُرمَّم البئر ويصير «مصنع مياه» يرجع الماء للنهر ويرجع البط']);
  if(has('طرق')&&!has('تركيب إنارات')&&L>=2) C.push(['dark','الشوارع مظلمة بالليل 🌑','نخاف نمشي بالليل — «تركيب إنارات» يريّحنا']);
  if(has('بيوت')&&!has('بقالة')) C.push(['shop','ما فيه بقالة قريبة 🛒','نروح بعيد عشان نشتري — نبي «بقالة» في الحي']);
  if(has('بيوت')&&!has('مسجد')) C.push(['mosque','نصلي بعيد 🕌','الحي يحتاج «مسجد» قريب من البيوت']);
  if(E.ripeFields(s)>=2) C.push(['crop','المحصول ينتظر الحصاد 🧺','الحقول نضجت — احصدها قبل ما يفوتك']);
  if(s.bld.filter(b=>E.ready(s,b)).length>=3) C.push(['collect','المحلات تنتظر 💰','أصحاب المحلات يقولون: دخلنا جاهز، تعال حصّله']);
  const nb=s.bld.filter(b=>b.st==='done'&&b.t1>S.t-DAY&&b.t1<=S.t); if(nb.length) T.push(['new'+nb[0].n,'شكراً على «'+E.bn(nb[0].n)+'» 🌹','أهل الحي فرحانين بالمبنى الجديد — الله يعطيك العافية يا عمدة']);
  if(has('مسجد')) T.push(['tmosque','جزاك الله خير 🤲','المسجد قريب منّا والحمد لله، صرنا نصلي جماعة']);
  if(has('شبكة مياه')||(S.cities[s.city].bld.some(b=>b.n==='محطة تحلية المياه'&&b.st==='done'))) T.push(['triver','النهر رجع يجري 🦆','البط والوز رجعوا للنهر، والمكان صار حلو']);
  if(has('حديقة الحي')) T.push(['tpark','الحديقة روعة 🌳','عيالنا يلعبون في الحديقة كل عصر']);
  let pool=(r()<.6&&C.length?C:(T.length?T:C)); if(pool.length>1) pool=pool.filter(x=>x[0]!==s.lastRes); if(!pool.length) return; const [k,title,body]=pool[Math.floor(r()*pool.length)]; s.lastRes=k;
  E.mail(s,{cat:'res',kind:C.some(x=>x[0]===k)?'شكوى':'شكر',title,body}); }
const mukh = n=>n===1?'مخالفة واحدة':n===2?'مخالفتان':n<=10?ar(n)+' مخالفات':ar(n)+' مخالفة';
function cityMail(c,r){ const parts=E.cityIncomeParts(c); const tot=parts.reduce((a,p)=>a+p.v,0);
  if(parts.length) E.cmail(c,{cat:'co',title:'🏢 دخل الشركات والمرافق: '+ar(tot)+' '+E.T('cur'),body:parts.map(p=>E.bn(p.n)+' '+ar(p.v)).join(' · ')});
  const sh=parts.find(p=>p.n==='ساهر'); if(sh){ E.cmail(c,{cat:'saher',title:'🚨 ساهر: '+mukh(sh.v),body:'رصدت كاميرات ساهر '+mukh(sh.v)+' سرعة في المدينة، وغراماتها لصندوق المدينة'});
    E.cityHoods(c).forEach(s=>{ if(!E.has(s,'إشارات')) return; const n=1+(r()<.4?1:0); E.mail(s,{cat:'saher',title:'🚨 ساهر رصد '+mukh(n)+' في حيّك',body:'سيارة تجاوزت السرعة عند إشارات الحي — الغرامة تذهب لصندوق المدينة'}); }); }
  const pk=parts.find(p=>p.n==='رسوم المواقف'); if(pk) E.cmail(c,{cat:'saher',title:'🅿️ رسوم المواقف: '+ar(pk.v),body:'مخالفات ورسوم الوقوف في مواقف الأحياء'});
  const has=n=>c.bld.some(b=>b.n===n&&b.st==='done'); const C=[], T=[];
  if(!has('طريق سريع')) C.push(['الطرق بين الأحياء ترابية','أهل الأحياء يشتكون الغبار في الطريق للمدينة — «طريق سريع» يحل المشكلة']);
  if(!has('محطة تحلية المياه')) C.push(['الماء قليل في الصيف','«محطة تحلية المياه» تروي المدينة وتحيي الأنهار']);
  if(!has('مستشفى')&&E.cityStage(c)>=2) C.push(['المستشفى بعيد','المرضى يسافرون للعلاج — المدينة تحتاج «مستشفى»']);
  if(!has('سلل مهملات')) C.push(['النظافة','الشوارع تحتاج «سلل مهملات»']);
  const nb=c.bld.filter(b=>b.st==='done'&&b.t1>S.t-DAY); if(nb.length) T.push(['شكراً للأمانة 🌹','أهل المدينة يشكرون الأمين على «'+E.bn(nb[0].n)+'»']);
  const isC=r()<.55&&C.length||!T.length; let pool=isC?C:T; if(pool.length>1) pool=pool.filter(x=>x[0]!==c.lastRes); if(pool.length){ const [t,b]=pool[Math.floor(r()*pool.length)]; c.lastRes=t; E.cmail(c,{cat:'res',kind:isC?'شكوى':'شكر',title:t,body:b}); } }
E.news = (txt,city)=>{ S.news.unshift({t:S.t,txt,city}); if(S.news.length>60) S.news.length=60; };
E.logAct = (who,txt)=>{ S.log.unshift({t:S.t,who,txt}); if(S.log.length>300) S.log.length=300; };
E.notify = (s,n)=>{ n.id=S.seq++; n.t=S.t; s.notif.push(n); s.inbox.unshift({...n,cat:'notif'}); if(s.inbox.length>80) s.inbox.length=80; };

// ---------- البنّاؤون والمباني ----------
E.builders = s=>{ const L=E.lvlOf(s); let n = L>=4?4:(L>=2?3:2); if(s.helps.extra && s.helps.extra.until>S.t) n*=2; return n; };
E.busy = s=>s.bld.filter(b=>b.st==='build'||b.st==='up').length;
E.moving = s=>s.bld.filter(b=>b.st==='move').length;
E.has = (s,n)=>E.CROPN&&E.CROPN[n]?(s.fields||[]).some(f=>f.k===E.CROPN[n].k):s.bld.some(b=>b.n===n && (b.st==='done'||b.st==='move'||b.st==='up'));
E.hasAny = (s,n)=>E.has(s,n)||s.bld.some(b=>b.n===n);
E.reqMissing = (s,def)=>def.req.filter(r=>!E.has(s,r));
E.available = s=>{ const L=E.lvlOf(s); return D.hay.filter(h=>h.lvl-1<=L && !E.hasAny(s,h.n)); };
E.nextLocked = s=>{ const L=E.lvlOf(s); return D.hay.filter(h=>h.lvl-1===L+1).slice(0,3).map(h=>E.bn(h.n)); };
E.inLaunch = s=>S.set.launchDays>0 && S.t - s.joined < S.set.launchDays*DAY;
E.buildTime = (s,def)=>{ let f=1; if(E.inLaunch(s)) f=Math.min(f,1-S.set.launchCut/100); if(s.helps.speed && s.helps.speed.until>S.t) f=Math.min(f,0.5); return def.h*HOUR*f; };
E.priceOf = (s,def)=>def.p;
E.canBuild = (s,def)=>{
  if(E.hasAny(s,def.n)) return 'مبني من قبل';
  if(def.lvl-1>E.lvlOf(s)) return 'يُفتح في '+LEVELS[def.lvl-1].n;
  const m=E.reqMissing(s,def); if(m.length) return 'ابنِ أولاً: '+m.map(E.bn).join('، ');
  if(E.busy(s)>=E.builders(s)) return 'كل البنّائين مشغولون — انتظر حتى ينتهي أحدهم، أو استعمل «البنّاء الإضافي» من المساعدات';
  if(s.bal<def.p) return 'ينقصك '+fmt(def.p-s.bal)+' '+E.T('cur');
  return '';
};
E.occupied = (s,ignore)=>{ const o={}; s.bld.forEach(b=>{ if(b===ignore||!b.sz) return; for(let i=0;i<b.sz;i++)for(let j=0;j<b.sz;j++) o[(b.x+i)+','+(b.y+j)]=b; }); return o; };
// شوارع الحي الترابية: شارع كل خمسة مربعات يقسم الأرض إلى مناطق بناء
E.streetLines = G=>[4,9,14].filter(i=>i<G-2);
E.isStreet = (s,x,y)=>{ const G=E.grid(s); if(x<0||y<0||x>=G||y>=G) return false; const L=E.streetLines(G); return L.includes(x)||L.includes(y); };
E.zones = s=>{ const G=E.grid(s), L=E.streetLines(G); const cuts=[-1,...L,G]; const segs=[]; for(let i=0;i<cuts.length-1;i++) segs.push([cuts[i]+1,cuts[i+1]-1]); const z=[]; segs.forEach(sy=>segs.forEach(sx=>z.push({x0:sx[0],x1:sx[1],y0:sy[0],y1:sy[1]}))); return z; };
// المصانع لازم تطل على شارع داخلي (للشحن بالشاحنات)
E.needsRoad = n=>!!(n&&HAYN[n]&&HAYN[n].cat==='صناعة');
E.onRoad = (s,x,y,sz)=>{ for(let i=-1;i<=sz;i++)for(let j=-1;j<=sz;j++){ const edge=(i===-1||i===sz)!==(j===-1||j===sz); if(edge&&E.isStreet(s,x+i,y+j)&&x+i>=0&&y+j>=0&&x+i<E.grid(s)&&y+j<E.grid(s)) return true; } return false; };
// أطراف الحي: شريط بعرض ٤ مربعات خارج الطريق المحيط، للمباني الزراعية (مزارع، حظائر، مشتل)
E.isAgri = n=>!!(n&&HAYN[n]&&HAYN[n].cat==='زراعة');
E.inEdge = (s,x,y)=>{ const G=E.grid(s); return x>=-6&&y>=-6&&x<=G+5&&y<=G+5 && !(x>=-2&&y>=-2&&x<=G+1&&y<=G+1); };
E.whyNot = (s,x,y,sz,ignore,n)=>{ const G=E.grid(s);
  if(x<0||y<0||x+sz>G||y+sz>G){ for(let i=0;i<sz;i++)for(let j=0;j<sz;j++) if(!E.inEdge(s,x+i,y+j)) return E.isAgri(n)?'خارج الأرض وأطرافها':'خارج الأرض';
    if(!E.isAgri(n)) return 'أطراف الحي للمباني الزراعية فقط'; { const L=E.streetLines(G); for(let i=0;i<sz;i++)for(let j=0;j<sz;j++){ const cx=x+i, cy=y+j; if((cx<0||cx>=G)&&L.includes(cy) || (cy<0||cy>=G)&&L.includes(cx)) return 'لا بناء أمام البوابة'; } } const o=E.occupied(s,ignore); for(let i=0;i<sz;i++)for(let j=0;j<sz;j++) if(o[(x+i)+','+(y+j)]) return 'المكان مشغول'; return ''; }
  const o=E.occupied(s,ignore);
  for(let i=0;i<sz;i++)for(let j=0;j<sz;j++){ if(o[(x+i)+','+(y+j)]) return 'المكان مشغول'; if(E.isStreet(s,x+i,y+j)) return 'لا بناء على الشارع'; }
  if(E.needsRoad(n)&&!E.onRoad(s,x,y,sz)) return 'المصنع لازم يطل على شارع للشحن'; return ''; };
E.fits = (s,x,y,sz,ignore,n)=>!E.whyNot(s,x,y,sz,ignore,n);
E.edgeMark = (s,b)=>{ const G=E.grid(s); b.rx=b.x>=G?b.x-G:null; b.ry=b.y>=G?b.y-G:null; };
E.edgeFollow = s=>{ const G=E.grid(s); for(const b of s.bld){ if(b.rx!=null) b.x=G+b.rx; if(b.ry!=null) b.y=G+b.ry; } for(const f of (s.fields||[])){ if(f.rx!=null) f.x=G+f.rx; if(f.ry!=null) f.y=G+f.ry; } };
// تطوير المباني الزراعية وتكبيرها (مرتان): كل تطوير يكبّرها مربعاً ويزيد دخلها نصف دخلها الأصلي
E.upCost = b=>Math.round(HAYN[b.n].p*((b.up||0)?1:.6));
E.upSpot = (s,b)=>{ const nz=b.sz+1; for(const [dx,dy] of [[0,0],[-1,0],[0,-1],[-1,-1]]) if(!E.whyNot(s,b.x+dx,b.y+dy,nz,b,b.n)) return [b.x+dx,b.y+dy]; return null; };
E.canUp = (s,b)=>{ if(!E.isAgri(b.n)) return 'التطوير للمباني الزراعية فقط'; if(b.st!=='done') return 'المبنى لم يكتمل بعد — انتظر انتهاء البناء'; if((b.up||0)>=2) return 'وصل أعلى تطوير';
  if(E.busy(s)>=E.builders(s)) return 'كل البنّائين مشغولون — انتظر حتى ينتهي أحدهم، أو استعمل «البنّاء الإضافي» من المساعدات'; if(s.bal<E.upCost(b)) return 'التطوير يكلّف '+fmt(E.upCost(b))+' — رصيدك لا يكفي'; if(!E.upSpot(s,b)) return 'لا مساحة لتكبيره هنا — انقله لمكان أوسع أو لأطراف الحي'; return ''; };
E.upgrade = (s,b)=>{ const w=E.canUp(s,b); if(w) return w; const p=E.upSpot(s,b); s.bal-=E.upCost(b); b.x=p[0]; b.y=p[1]; b.sz++; b.up=(b.up||0)+1; E.edgeMark(s,b); E.clearDeco(s,b.x,b.y,b.sz);
  b.st='up'; b.t0=S.t; b.t1=S.t+HAYN[b.n].h*HOUR*.6; return ''; };
// تخطيط المدينة: المدينة في الوسط وأحياؤها حولها في غابة، ولكل حي طريق منها. الحلقة الأولى ٥ أحياء،
// وكل عمدة جديد ينضم للمدينة يفتح قطعة حي في الحلقة التالية. الوحدة: قطعة الحي ٥×٥ (E.HS)
E.HS = 5;
E.RINGS = [[5,20.5,9],[10,33,27],[15,45.5,15]]; // [عدد القطع، نصف القطر، زاوية البداية]
// أراضي مشاريع المدينة: شبكة ٥×٦ (أو ٧×٨ بعد «توسعة المدينة»)، والشارع بينها يتسع بـ«شوارع عريضة» ثم «جادّات».
// ترتيب الأراضي الأصلية ثابت (رقم الأرض b.lot لا يتغير)، والأراضي الجديدة تُلحق بعدها. والعالم حولها (الأحياء والأنهار) يتسع بنسبة E.cityK
E.cx = c=>{ c.exp=c.exp||{}; const x=c.exp; x.park=x.park||[]; x.lake=x.lake||[]; return x; };
E.cityGap = c=>{ const x=E.cx(c); return x.blvd?1.8:(x.wide?1.2:.6); };
const BASEQR=(()=>{ const P=3.6, x0=-(5*P-.6)/2, z0=-(6*P-.6)/2, a=[]; for(let r=0;r<6;r++)for(let q=0;q<5;q++) a.push([x0+q*P,z0+r*P,q,r]);
  a.sort((u,v)=>Math.hypot(u[0]+1.5,u[1]+1.5)-Math.hypot(v[0]+1.5,v[1]+1.5)); return a.map(u=>[u[2],u[3]]); })();
const LAYC={};
E.cityLayout = c=>{ const big=!!E.cx(c).big, gap=E.cityGap(c), key=c.id+'|'+big+'|'+gap; if(LAYC[key]) return LAYC[key];
  const P=3+gap, cols=big?7:5, rows=big?8:6, o=big?1:0; const at=(q,r)=>[(q-(cols-1)/2)*P-1.5,(r-(rows-1)/2)*P-1.5];
  const qr=BASEQR.map(([q,r])=>[q+o,r+o]); if(big){ const ex=[]; for(let r=0;r<rows;r++)for(let q=0;q<cols;q++) if(!qr.some(([a,b])=>a===q&&b===r)) ex.push([q,r]); ex.sort((u,v)=>Math.hypot(u[0]-3,u[1]-3.5)-Math.hypot(v[0]-3,v[1]-3.5)); qr.push(...ex); }
  const lots=qr.map(([q,r])=>at(q,r)); const hx=cols*P/2-gap/2+.5, hz=rows*P/2-gap/2+.5; const core=[-hx,-hz,hx,hz];
  const k=Math.max(1,Math.hypot(hx,hz)/14.34); const centers=[], ang=[]; E.RINGS.forEach(([n,R,a0])=>{ for(let j=0;j<n;j++){ const a=(a0+j*360/n)*Math.PI/180; centers.push([Math.cos(a)*R*k,Math.sin(a)*R*k]); ang.push(a); } });
  const hoodCells=centers.map(([x,z])=>[x-E.HS/2,z-E.HS/2]);
  return LAYC[key]={hoodCells,lots,core,centers,ang,qr,P,gap,cols,rows,k,at}; };
E.cityK = c=>E.cityLayout(c).k;
E.freeSpot = (s,sz,n)=>{ const G=E.grid(s); const r=rng(s.id*97+s.bld.length*13+1); const tries=[];
  if(E.isAgri(n)){ for(let y=-6;y<=G+6-sz;y++)for(let x=-6;x<=G+6-sz;x++) if(x<0||y<0||x+sz>G||y+sz>G) tries.push([x,y,r()-1]); }
  for(let y=0;y<=G-sz;y++)for(let x=0;x<=G-sz;x++) tries.push([x,y,r()]);
  tries.sort((a,b)=>a[2]-b[2]); for(const [x,y] of tries) if(E.fits(s,x,y,sz,null,n)) return [x,y]; return null; };
E.startBuild = (s,def,x,y)=>{
  const why=E.canBuild(s,def); if(why) return why;
  if(def.sz){ if(x==null){ const f=E.freeSpot(s,def.sz,def.n); if(!f) return 'لا مكان فارغ في أرضك'; [x,y]=f; } const w=E.whyNot(s,x,y,def.sz,null,def.n); if(w) return w; }
  s.bal-=def.p; const dur=E.buildTime(s,def); if(def.sz) E.clearDeco(s,x,y,def.sz);
  s.bld.push({uid:S.seq++, n:def.n, x:def.sz?x:-1, y:def.sz?y:-1, sz:def.sz, st:'build', t0:S.t, t1:S.t+dur, cyc:null, paid:def.p}); if(def.sz) E.edgeMark(s,s.bld[s.bld.length-1]);
  return '';
};
E.complete = (s,b)=>{
  const def=HAYN[b.n]; b.st='done'; b.cyc=S.t; s.pts+=def.pts;
  const city=S.cities[s.city];
  if(def.lvl<=2 && !city.first) city.first={};
  if(def.lvl<=2 && !city.first[b.n]){ city.first[b.n]=s.id; E.news('أول من بنى '+E.bn(b.n)+' في مدينة '+city.name+': حي '+ar(s.hay),s.city); if(!s.ai) E.notify(s,{pr:3,kind:'first',title:'أنت أول من بنى!',body:'اسمك صار على بطاقة «'+E.bn(b.n)+'» في مدينة '+city.name+'.',btn:'الحمد لله'}); }
  else if(Math.random()<0.25||!s.ai) E.news('حي '+ar(s.hay)+' بنى '+E.bn(b.n)+' الآن',s.city);
  const built=s.bld.filter(x=>x.st!=='build').length;
  E.quest(s,'first'); if(built>=5) E.quest(s,'five');
  E.levelCheck(s);
};
E.levelCheck = s=>{
  s.lastL = s.lastL ?? 0; const L=E.lvlOf(s);
  while(s.lastL<L){ s.lastL++;
    const opened=D.hay.filter(h=>h.lvl-1===s.lastL).map(h=>E.bn(h.n));
    if(!s.ai) E.notify(s,{pr:3,kind:'level',lvl:s.lastL,title:'حيّك صار «'+LEVELS[s.lastL].n+'»',body:(opened.length?'فُتح لك '+ar(opened.length)+' مبنى: '+opened.slice(0,6).join('، ')+(opened.length>6?'…':'')+'. ':'')+(s.lastL===2?'ووصلك البنّاء الثالث! ':'')+(s.lastL===4?'ووصلك البنّاء الرابع! ':'')+(GRID[s.lastL]>GRID[s.lastL-1]?'واتسعت أرض حيّك.':''),btn:'ما شاء الله'});
    E.news('حي '+ar(s.hay)+' بلغ «'+LEVELS[s.lastL].n+'»',s.city);
    if(s.lastL===1) E.quest(s,'lvl2');
    if(s.lastL===2 && s.reachedL3==null) s.reachedL3=S.t;
  }
};
// ---------- الزرع الحر (ديكور فقط بلا أثر على الأرقام): يوزّعه العمدة حيث يشاء ----------
E.PLANTS = [ {k:'rose',n:'ورد',em:'🌹',by:'مشتل',q:12}, {k:'tree',n:'شجرة',em:'🌳',by:'شجر',q:10}, {k:'flower',n:'زهور',em:'🌼',by:'زخرفة الطرق',q:16}, {k:'palm',n:'نخلة',em:'🌴',by:'حديقة الحي',q:6} ];
E.plantLeft = (s,k)=>{ const p=E.PLANTS.find(x=>x.k===k); if(!p||!E.has(s,p.by)) return 0; return p.q-(s.deco||[]).filter(d=>d.k===k).length; };
E.plantSpot = (s,x,y)=>{ const G=E.grid(s); if(x<0||y<0||x>=G||y>=G) return 'خارج أرض حيّك'; const cx=Math.floor(x), cy=Math.floor(y);
  if(E.isStreet(s,cx,cy)) return 'لا زرع على الشارع'; if(E.occupied(s)[cx+','+cy]) return 'هنا مبنى';
  if((s.deco||[]).some(d=>Math.hypot(d.x-x,d.y-y)<.3)) return 'فيه زرع هنا'; return ''; };
E.plant = (s,k,x,y)=>{ if(E.plantLeft(s,k)<=0) return 'زرعت كل المسموح من هذه النبتة — شل نبتة لتزرع غيرها'; x=Math.floor(x*2)/2+.25; y=Math.floor(y*2)/2+.25; const w=E.plantSpot(s,x,y); if(w) return w; (s.deco=s.deco||[]).push({k,x,y}); return ''; };
E.unplantAt = (s,x,y)=>{ const d=s.deco||[]; let bi=-1, bd=.35; d.forEach((p,i)=>{ const q=Math.hypot(p.x-x,p.y-y); if(q<bd){ bd=q; bi=i; } }); if(bi<0) return false; d.splice(bi,1); return true; };
E.clearDeco = (s,x,y,sz)=>{ if(s.deco) s.deco=s.deco.filter(d=>!(d.x>=x&&d.x<x+sz&&d.y>=y&&d.y<y+sz)); if(s.fields) s.fields=s.fields.filter(f=>{ const z=E.fsz(f); return f.x+z<=x||f.x>=x+sz||f.y+z<=y||f.y>=y+sz; }); };
E.startMove = (s,b,x,y)=>{
  if(b.st!=='done') return 'لا يُنقل المبنى وهو يُبنى أو يُطوَّر — انتظر اكتماله';
  if(E.moving(s)>=S.set.movers) return 'فريق النقل مشغول بمبنيين — انتظر حتى ينتهي أحدهما';
  { const w=E.whyNot(s,x,y,b.sz,b,b.n); if(w) return w; }
  const def=HAYN[b.n]; const cost=Math.max(5,Math.round(def.p*S.set.moveCost/100));
  if(s.bal<cost) return 'النقل يكلّف '+fmt(cost)+' — رصيدك لا يكفي';
  s.bal-=cost; E.clearDeco(s,x,y,b.sz); b.st='move'; b.fx=b.x; b.fy=b.y; b.x=x; b.y=y; E.edgeMark(s,b); b.t0=S.t; b.t1=S.t+def.h*HOUR/4; return '';
};
// ---------- حقول الأطراف: يحرثها العمدة حول حيّه بطريقته، تنضج كل يوم ويُحصد محصولها للمخزن ----------
// القمح والخضار والفواكه غذاء (لمحل الفواكه والمخبز وصندوق المدينة)، والبرسيم علف للحيوانات
E.CROPS = [ {k:'wheat',n:'قمح',title:'حقل قمح',em:'🌾',h:24,lvl:3,req:['مزرعة'],prod:'قمح للمخبز والمدينة'}, {k:'veg',n:'خضار',title:'حقل خضار',em:'🥕',h:12,lvl:3,req:['مزرعة'],prod:'خضار لمحل الفواكه والمدينة'}, {k:'fruit',n:'فواكه',title:'بستان فواكه',em:'🍎',h:24,lvl:1,req:['مشتل'],prod:'فواكه لمحل الفواكه والمدينة'}, {k:'fodder',n:'برسيم (علف)',title:'حقل برسيم',em:'🌿',h:12,lvl:3,req:['مزرعة'],prod:'علف للحظائر'} ];
E.CROPN = Object.fromEntries(E.CROPS.map(c=>[c.title,c]));
E.PLOW = 3; E.STORE_MAX = 30;
E.cropWhy = (s,k)=>{ const c=E.CROPS.find(x=>x.k===k); if(!c) return '؟'; if(c.lvl-1>E.lvlOf(s)) return 'يُفتح في '+LEVELS[c.lvl-1].n; const m=c.req.filter(r=>!E.has(s,r)); return m.length?'ابنِ أولاً: '+m.map(E.bn).join('، '):''; };
E.cropOpen = (s,k)=>!E.cropWhy(s,k);
E.fieldCap = s=>s.bld.filter(b=>E.isAgri(b.n)&&(b.st==='done'||b.st==='up'||b.st==='move')).reduce((a,b)=>a+4+2*(b.up||0),0);
// الحقل ٢×٢ مربعات (الحقول القديمة ١×١ تبقى كما هي)
E.FSZ = 2; E.fsz = f=>f.sz||1;
E.fieldAt = (s,x,y)=>(s.fields||[]).find(f=>x>=f.x&&x<f.x+E.fsz(f)&&y>=f.y&&y<f.y+E.fsz(f));
E.fieldSpot = (s,x,y,sz=E.FSZ,ignore)=>{ const G=E.grid(s), L=E.streetLines(G), occ=E.occupied(s);
  for(let i=0;i<sz;i++)for(let j=0;j<sz;j++){ const cx=x+i, cy=y+j; if(!E.inEdge(s,cx,cy)) return 'الحقول في أطراف الحي (خارج الطريق المحيط)'; if((cx<0||cx>=G)&&L.includes(cy)||(cy<0||cy>=G)&&L.includes(cx)) return 'لا حقل أمام البوابة';
    if(occ[cx+','+cy]) return 'هنا مبنى'; const o=E.fieldAt(s,cx,cy); if(o&&o!==ignore) return 'فيه حقل هنا'; } return ''; };
E.plow = (s,k,x,y)=>{ x=Math.floor(x); y=Math.floor(y); { const w=E.cropWhy(s,k); if(w) return w; } const f=E.fieldAt(s,x,y);
  if(f){ if(f.k===k) return 'الحقل مزروع '+E.CROPS.find(c=>c.k===k).n; f.k=k; f.t0=S.t; return ''; }
  // المربع المضغوط داخل الحقل: نجرّب أن يكون في أي زاوية من الحقل
  let at=null, w='';
  for(const [dx,dy] of [[0,0],[-1,0],[0,-1],[-1,-1]]){ const e=E.fieldSpot(s,x+dx,y+dy); if(!e){ at=[x+dx,y+dy]; break; } if(!w) w=e; }
  if(!at) return w; if((s.fields||[]).length>=E.fieldCap(s)) return 'بلغت حد حقولك ('+ar(E.fieldCap(s))+') — كل مبنى زراعي يعطيك ٤ حقول وكل تطوير ٢';
  if(s.bal<E.PLOW) return 'الحرث يكلّف '+ar(E.PLOW)+' — رصيدك لا يكفي'; s.bal-=E.PLOW; const G=E.grid(s); [x,y]=at;
  (s.fields=s.fields||[]).push({x,y,k,sz:E.FSZ,t0:S.t,rx:x>=G?x-G:null,ry:y>=G?y-G:null}); return ''; };
E.unplow = (s,x,y)=>{ const f=E.fieldAt(s,Math.floor(x),Math.floor(y)); if(!f) return false; s.fields.splice(s.fields.indexOf(f),1); return true; };
E.cropHours = k=>(E.CROPS.find(c=>c.k===k)||{h:24}).h;
E.fieldRipe = f=>Math.min(1,(S.t-f.t0)/(E.cropHours(f.k)*HOUR));
E.store = s=>(s.store=s.store||{wheat:0,veg:0,fruit:0,fodder:0});
E.harvest = (s,only)=>{ const st=E.store(s); let n=0; for(const f of (s.fields||[])){ if(only&&f!==only) continue; if(E.fieldRipe(f)<1) continue; if(st[f.k]>=E.STORE_MAX) continue; st[f.k]++; f.t0=S.t; n++; } return n; };
E.ripeFields = s=>(s.fields||[]).filter(f=>E.fieldRipe(f)>=1).length;
E.foodOf = s=>{ const st=E.store(s); return st.wheat+st.veg+st.fruit; };
// إرسال الغذاء للمدينة: كل وحدة قمح أو خضار أو فواكه = دينار لصندوق المدينة
E.sendFood = s=>{ const st=E.store(s), n=E.foodOf(s); if(!n) return 0; st.wheat=st.veg=st.fruit=0; E.city(s.city).fund+=n; return n; };
// زيادة الدخل من المخزن عند التحصيل: محل الفواكه يأخذ ٢ خضار/فواكه (+٢)، والمخبز ٢ قمح (+١)، والحظيرة ١ علف (+١)
E.feedBonus = (s,b,take)=>{ const st=E.store(s); let need=null; if(b.n==='محل فواكه وخضار') need=[['veg','fruit'],2,2]; else if(b.n==='مخبز') need=[['wheat'],2,1]; else if(/حضيرة/.test(b.n)) need=[['fodder'],1,1]; if(!need) return 0;
  const [ks,q,bonus]=need; if(ks.reduce((a,k)=>a+st[k],0)<q) return 0; if(take){ let r=q; for(const k of ks.slice().sort((a,c)=>st[c]-st[a])){ const t=Math.min(r,st[k]); st[k]-=t; r-=t; } } return bonus; };
// ---------- الدخل (مثل المزرعة: ينضج ثم يُقطف) ----------
E.incOf = (s,b)=>{ const def=HAYN[b.n]; let v=def.inc; if(!v) return 0; v+=Math.round(def.inc*.5*(b.up||0)); if(SHOPS.includes(b.n) && !E.has(s,'بيوت')) v=v/2; return v; };
E.ready = (s,b)=>b.st==='done' && E.incOf(s,b)>0 && b.cyc!=null && S.t-b.cyc>=DAY;
E.ripe = (s,b)=>b.st==='done' && b.cyc!=null ? Math.min(1,(S.t-b.cyc)/DAY) : 0;
E.capLeft = s=>{ const d=E.today(); if(s.collected.day!==d) return S.set.marketCap; return Math.max(0,S.set.marketCap - s.collected.amt); };
E.collect = (s,b)=>{
  if(!E.ready(s,b)) return {err:'لم ينضج بعد'};
  const left=E.capLeft(s); if(left<=0) return {err:'بلغت حد السوق اليوم ('+ar(S.set.marketCap)+') — حصّل الباقي غداً'};
  const d=E.today(); if(s.collected.day!==d) s.collected={day:d,amt:0,pt:false};
  const amt=Math.min(left, E.incOf(s,b)+(s.ai?0:E.feedBonus(s,b,true))); s.bal+=amt; s.collected.amt+=amt; b.cyc=S.t;
  let pt=0; if(!s.collected.pt){ s.collected.pt=true; const v=E.val('collect',d); s.pts+=v.p; pt=v.p; E.levelCheck(s); }
  return {amt,pt};
};
E.collectAll = s=>{ let a=0,p=0; const h=E.harvest(s); for(const b of s.bld){ if(E.ready(s,b)){ const r=E.collect(s,b); if(r.err) break; a+=r.amt; p+=r.pt; } } return {amt:a,pt:p,h}; };
E.consOf = s=>s.bld.filter(b=>b.st!=='build').reduce((a,b)=>a+(HAYN[b.n].cons||0),0);
E.dailyIncome = s=>Math.min(S.set.marketCap, s.bld.filter(b=>b.st==='done').reduce((a,b)=>a+E.incOf(s,b),0));
E.people = s=>(E.has(s,'بيوت')?10:0) + s.bld.filter(b=>b.st==='done').length*2;

// ---------- المساعدات ----------
E.helpUsedToday = s=>{ const d=E.today(); const h=s.helps; return (h.speed&&E.dayOf(h.speed.at)===d)||(h.extra&&E.dayOf(h.extra.at)===d)||h.himma.some(x=>x.day===d); };
E.useSpeed = s=>{ if(s.helps.speed) return 'استعملت التسريع من قبل'; if(E.helpUsedToday(s)) return 'لا تجتمع مساعدتان في يوم واحد';
  s.helps.speed={at:S.t,until:S.t+DAY}; return ''; };
E.useExtra = s=>{ if(E.lvlOf(s)<1) return 'يُفتح عند «حي ناشئ»'; if(s.helps.extra) return 'استعملت البنّاء الإضافي من قبل'; if(E.helpUsedToday(s)) return 'لا تجتمع مساعدتان في يوم واحد';
  s.helps.extra={at:S.t,until:S.t+2*DAY}; return ''; };
E.himmaDays = s=>{ const d=E.today(), out=[]; for(let x=d+S.set.himmaLead;x<d+S.set.himmaLead+10;x++) if(E.isTahfeez(x)) out.push(x); return out.slice(0,6); };
E.useHimma = (s,day)=>{ if(E.lvlOf(s)<2) return 'يُفتح عند «حي عامر»'; if(s.helps.himma.length>=S.set.himmaCount) return 'استعملت يوم الهمّة '+ar(S.set.himmaCount)+' مرات';
  if(day-E.today()<S.set.himmaLead) return 'يُطلب قبل اليوم بيومين على الأقل'; if(!E.isTahfeez(day)) return 'يوم الهمّة لأيام التحفيظ فقط (الأحد–الأربعاء)';
  const h=s.helps; if((h.speed&&E.dayOf(h.speed.at)===day)||(h.extra&&E.dayOf(h.extra.at)===day)) return 'لا تجتمع مساعدتان في يوم واحد';
  if(h.himma.some(x=>x.day===day)) return 'اخترت هذا اليوم من قبل';
  h.himma.push({day,req:S.t}); return ''; };

// ---------- المهام ----------
E.quest = (s,k)=>{ if(s.quests[k]) return; if(S.t - s.joined > S.set.launchDays*DAY && k!=='name') { /* انتهى أسبوع الانطلاقة */ return; }
  const q=QUESTS.find(x=>x.k===k); if(!q) return; s.quests[k]=S.t; s.bal+=q.r;
  if(k==='lvl2') s.badges.push('شارة المؤسس');
  if(!s.ai) E.notify(s,{pr:3,kind:'quest',title:'مهمة انطلاقة اكتملت: '+q.n,body:'+'+ar(q.r)+' '+E.T('curs')+(k==='lvl2'?' و«شارة المؤسس» الدائمة':''),btn:'الحمد لله'}); };

// ---------- التحدي ----------
E.chalQ = s=>{ const d=E.today(); if(s.chal.day===d && s.chal.q!=null) return s.chal.q;
  const seen=new Set(s.chal.seen); const pool=D.q.map((_,i)=>i).filter(i=>!seen.has(i)); const r=rng(s.id*131+d*7+11);
  const qi=pool.length?pool[Math.floor(r()*pool.length)]:Math.floor(r()*D.q.length);
  const opts=[D.q[qi].a,D.q[qi].b,D.q[qi].c].map(v=>[v,r()]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  s.chal={day:d,q:qi,opts,res:null,seen:s.chal.seen,opened:null}; return qi; };
E.answer = (s,opt)=>{ const d=E.today(); if(s.chal.day!==d||s.chal.res) return null; const q=D.q[s.chal.q];
  const ok = opt===q.a; s.chal.res=ok?'ok':'no'; s.chal.seen.push(s.chal.q); E.quest(s,'chal');
  if(ok){ const v=E.val('chal',d); const rew=S.set.chalReward; s.bal+=rew; s.pts+=v.p; E.levelCheck(s); }
  return ok; };

// ---------- السجلات (الحلقة / نشيط) ----------
function genRecords(day){
  if(!E.isTahfeez(day) && !E.isOuting(day)) return;
  const r=rng(day*7919+3);
  for(const s of S.st){
    if(S.recs.some(x=>x.sid===s.id&&x.day===day&&x.src==='t')) continue; // رصد المعلم يغلب
    const p=s.skill;
    if(E.isOuting(day)){ const x=r(); const it = x<p*0.9?'out':(x<p*0.9+0.08?'outl':null); if(it) S.recs.push({sid:s.id,day,k:it,src:'n',sync:false}); continue; }
    const x=r(); const att = x<p?'att':(x<p+0.12?'late':null);
    if(att){ S.recs.push({sid:s.id,day,k:att,src:'n',sync:false}); if(r()<p+0.1) S.recs.push({sid:s.id,day,k:'tas',src:'n',sync:false}); }
    if(r()<0.012*p) S.recs.push({sid:s.id,day,k:'juz',src:'n',sync:false});
  }
}
E.genRecords=genRecords;
function credit(rec){
  const s=S.st[rec.sid]; const v=E.val(rec.k,rec.day); let d=v.d, p=v.p;
  if((rec.k==='att'||rec.k==='late'||rec.k==='tas') && s.helps.himma.some(h=>h.day===rec.day)){ d*=3; p*=3; }
  if(rec.k==='tas'){ if(E.has(s,'مكتبة الحي')) d+=1; if(E.has(s,'مركز تحفيظ الحي')) p+=1;
    const c=S.cities[s.city]; if(c.bld.some(b=>b.n==='دار القرآن الكبرى'&&b.st==='done')) d+=1; }
  if(rec.k==='juz' && E.has(s,'مدرسة')) d+=5;
  s.bal+=d; s.pts+=p; rec.sync=true; rec.at=S.t; rec.d=d; rec.p=p; E.levelCheck(s);
  if(!s.ai) s.pendGain=(s.pendGain||[]).concat([{k:rec.k,day:rec.day,d}]);
}
function syncNasheet(today){
  const cut = S.set.nasheet ? today - S.set.nasheetDelay : today - 1; // بلا ربط: يُعتمد رصد اليوم مباشرة عند نهايته
  for(const rec of S.recs){ if(!rec.sync && rec.day<=cut) credit(rec); }
  // الحضور الكامل يومين في الأسبوع الأول
  for(const s of S.st){ if(s.quests.two) continue; const days=new Set(S.recs.filter(x=>x.sid===s.id&&x.sync&&x.k==='tas').map(x=>x.day));
    const full=[...days].filter(d=>S.recs.some(x=>x.sid===s.id&&x.day===d&&x.k==='att'&&x.sync)); if(full.length>=2) E.quest(s,'two'); }
  for(const s of S.st){ if(!s.ai && s.pendGain && s.pendGain.length){
      const g=s.pendGain; s.pendGain=[]; const tot=g.reduce((a,x)=>a+x.d,0);
      E.notify(s,{pr:2,kind:'gain',title:'وصل رصيد حلقتك',lines:g.map(x=>[ITEMS.find(i=>i.k===x.k).n+' — '+E.dateLabel(x.day),x.d]),body:'المجموع +'+fmt(tot)+' '+E.T('curs'),btn:'الحمد لله'}); } }
}

// ---------- المدينة ----------
E.cityHoods = c=>S.st.filter(s=>s.city===c.id);
E.pctWith = (c,n)=>{ const h=E.cityHoods(c); return h.length?Math.round(100*h.filter(s=>E.has(s,n)).length/h.length):0; };
E.cityDone = c=>c.bld.filter(b=>b.st==='done').length;
E.hoodName = s=>'حي '+(s.hayName||ar(s.hay));
// متطلب من الأحياء: كم حياً عنده المبنى وكم يلزم ومن الناقص
E.hreqInfo = (c,n,p)=>{ const h=E.cityHoods(c); const w=h.filter(s=>E.has(s,n)); const need=Math.ceil(p*h.length/100-1e-9); return {all:h.length,have:w.length,need,ok:h.length>0&&w.length>=need,miss:h.filter(s=>!E.has(s,n))}; };
// تقدم المرحلة: كم اكتمل وكم يلزم للمرحلة القادمة، وما الذي يمنع مباني المرحلة الحالية
E.stageInfo = c=>{ const st=E.cityStage(c), done=E.cityDone(c); if(st<1||st>=4) return {st,done,next:null};
  const left=E.D.city.filter(d=>d.st<=st&&!c.bld.some(b=>b.n===d.n&&b.st==='done'));
  return {st,done,next:STAGE_AT[st+1],left,stuck:left.filter(d=>!c.bld.some(b=>b.n===d.n)&&d.hreq.some(([n,p])=>!E.hreqInfo(c,n,p).ok))}; };
E.cityStage = c=>{ if(!c.woke) return 0; const n=E.cityDone(c); let st=1; for(let i=2;i<=4;i++) if(n>=STAGE_AT[i]) st=i; return st; };
E.l3Count = c=>E.cityHoods(c).filter(s=>E.lvlOf(s)>=2).length;
E.cityCan = (c,def)=>{
  if(c.bld.some(b=>b.n===def.n)) return 'مبني من قبل';
  if(def.st>E.cityStage(c)) return 'يُفتح في «'+CITY_STAGES[def.st]+'»';
  const m=def.req.filter(r=>!c.bld.some(b=>b.n===r&&b.st==='done')); if(m.length) return 'تحتاج المدينة أولاً: '+m.map(E.bn).join('، ');
  for(const [n,p] of def.hreq){ const h=E.hreqInfo(c,n,p); if(!h.ok) return E.bn(n)+' في '+ar(p)+'٪ من الأحياء — عند '+ar(h.have)+' من '+ar(h.all)+'، ينقص '+ar(h.need-h.have)+' حي'; }
  if(c.bld.some(b=>b.st==='build')) return 'المقاول مشغول بمشروع آخر — مشروع واحد في الوقت نفسه، انتظر انتهاءه';
  if(c.fund<def.p) return 'ينقص الصندوق '+fmt(def.p-c.fund);
  return '';
};
E.cityBuild = (c,def,opt={})=>{ const w=E.cityCan(c,def); if(w) return w; let lot=-1;
  if(def.sz){ E.ensureLots(c); const free=E.freeLots(c); if(!free.length) return 'لا أرض فارغة في المدينة'; lot=free.includes(opt.lot)?opt.lot:free[0]; }
  const col=DS.bcol.some(x=>x.k===opt.col)&&E.canColor(def.n)&&!E.designWhy(c)?opt.col:''; c.fund-=def.p; const pos=def.sz?cityFreeSpot(c,def.sz):[-1,-1];
  const b={uid:S.seq++,n:def.n,st:'build',t0:S.t,t1:S.t+def.h*HOUR,x:pos[0],y:pos[1],sz:def.sz,lot,col}; c.bld.push(b); if(def.sz) clearDecoUnder(c,b);
  E.news('مدينة '+c.name+' بدأت بناء '+E.bn(def.n),c.id); return ''; };
// ---------- تصميم المدينة: يتحكم فيه أمين المدينة خلال فترته (ورقة «تصميم المدينة» في الإكسل) ----------
const DS=D.design; E.DS=DS;
E.isAminOf = (c,s)=>!!c&&!!s&&c.amin===s.id;
// كل إضافة مربوطة بمرحلة المدينة وبمبنى تشترطه (من الإكسل): يرجع سبب المنع أو ''
E.cityHas = (c,n)=>c.bld.some(b=>b.n===n&&b.st==='done');
E.gateWhy = (c,st,breq)=>{ if(st&&E.cityStage(c)<st) return 'يُفتح في مرحلة «'+CITY_STAGES[st]+'» — المدينة الآن «'+CITY_STAGES[Math.max(0,E.cityStage(c))]+'»'; if(breq&&!E.cityHas(c,breq)) return 'ابنِ للمدينة أولاً: '+E.bn(breq); return ''; };
E.designWhy = c=>E.gateWhy(c,D.design.req.st,D.design.req.b);
const notAmin = (c,s)=>c.amin==null?'لا يوجد أمين للمدينة الآن — التصميم بيد الأمين بعد انتخابه':(c.amin!==s.id?'التصميم لأمين المدينة وحده خلال فترته':'');
E.design = c=>{ c.design=c.design||{}; DS.styles.forEach(st=>{ if(!st.opts.some(o=>o.k===c.design[st.k])) c.design[st.k]=st.opts[0].k; }); return c.design; };
E.dOpt = (c,k)=>{ const st=DS.styles.find(x=>x.k===k); const v=E.design(c)[k]; return st.opts.find(o=>o.k===v)||st.opts[0]; };
E.setStyle = (c,s,k,v)=>{ const w=notAmin(c,s)||E.designWhy(c); if(w) return w; const st=DS.styles.find(x=>x.k===k), o=st&&st.opts.find(x=>x.k===v); if(!o) return 'خيار غير معروف';
  if(E.design(c)[k]===v) return ''; c.design[k]=v; c.design.theme=null; c.design.set=true; E.news('🎨 أمين مدينة '+c.name+' غيّر '+st.n+' إلى «'+o.n+'»',c.id); return ''; };
E.setTheme = (c,s,k)=>{ const w=notAmin(c,s)||E.designWhy(c); if(w) return w; const t=DS.themes.find(x=>x.k===k); if(!t) return 'قالب غير معروف';
  Object.assign(E.design(c),t.v,{theme:k,set:true}); E.news('🎨 أمين مدينة '+c.name+' طبّق قالب «'+t.n+'» على المدينة',c.id); return ''; };
// أراضي المشاريع: لكل مبنى ذي مساحة أرض (b.lot)، والقديم يأخذ الأراضي بالترتيب
E.ensureLots = c=>{ const x=E.cx(c); const used=new Set(c.bld.filter(b=>b.sz&&b.lot>=0).map(b=>b.lot).concat(x.park,x.lake)); let i=0; c.bld.forEach(b=>{ if(!b.sz||b.lot>=0) return; while(used.has(i)) i++; b.lot=i; used.add(i); }); };
E.freeLots = c=>{ E.ensureLots(c); const x=E.cx(c); const n=E.cityLayout(c).lots.length, used=new Set(c.bld.filter(b=>b.sz).map(b=>b.lot).concat(x.park,x.lake)); const out=[]; for(let i=0;i<n;i++) if(!used.has(i)) out.push(i); return out; };
E.footprint = (c,b)=>{ const L=E.cityLayout(c).lots[b.lot]; if(!L) return null; const off=(3-b.sz)/2; return [L[0]+off,L[1]+off,L[0]+off+b.sz,L[1]+off+b.sz]; };
function clearDecoUnder(c,b){ const f=E.footprint(c,b); if(!f||!c.deco) return; const n=c.deco.length; c.deco=c.deco.filter(d=>!(d.x>f[0]-.15&&d.x<f[2]+.15&&d.z>f[1]-.15&&d.z<f[3]+.15)); if(c.deco.length<n) E.news('أُزيلت '+ar(n-c.deco.length)+' قطعة زينة من أرض مبنى '+E.bn(b.n)+' الجديد',c.id); }
const NOCOL=['سلل مهملات','صناديق بريد','لوحة إعلانات','نافورة','منتزهات','ملاعب','كورنيش البحر','ميناء الصيد','ملاهي','مطار'];
E.canColor = n=>!NOCOL.includes(n)&&!!(E.CITYN[n]&&E.CITYN[n].sz);
E.moveCost = (c,b)=>Math.max(5,Math.round(E.CITYN[b.n].p*DS.movePct/100));
E.cityMove = (c,s,b,lot)=>{ const w=notAmin(c,s)||E.designWhy(c); if(w) return w; if(!b.sz) return 'هذا المبنى لا يحتاج أرضاً'; if(b.st!=='done') return 'انتظر اكتمال البناء ثم انقله';
  if(!E.freeLots(c).includes(lot)) return 'هذه الأرض مشغولة — اختر أرضاً فارغة'; const k=E.moveCost(c,b); if(c.fund<k) return 'ينقص الصندوق '+E.fmt(k-c.fund)+' للنقل';
  c.fund-=k; b.lot=lot; clearDecoUnder(c,b); E.news('📍 أمين مدينة '+c.name+' نقل '+E.bn(b.n)+' لأرض جديدة',c.id); return ''; };
E.cityRecolor = (c,s,b,col)=>{ const w=notAmin(c,s)||E.designWhy(c); if(w) return w; if(!DS.bcol.some(x=>x.k===col)) return 'لون غير معروف'; if(!E.canColor(b.n)) return E.bn(b.n)+' ساحة مفتوحة بلا واجهات تُلوَّن'; if((b.col||'')===col) return '';
  const k=b.st==='build'?0:E.moveCost(c,b); if(c.fund<k) return 'ينقص الصندوق '+E.fmt(k-c.fund)+' لتغيير اللون'; c.fund-=k; b.col=col; E.news('🎨 '+E.bn(b.n)+' في مدينة '+c.name+' بلون جديد',c.id); return ''; };
// الزينة: قطع على أراضي المدينة فقط، تُدفع من الصندوق، بحد يزيد بالمراحل
E.decoCap = c=>DS.cap[0]+DS.cap[1]*Math.max(1,E.cityStage(c));
E.decoWhere = (c,x,z)=>{ const lay=E.cityLayout(c); E.ensureLots(c); const i=lay.lots.findIndex(([lx,lz])=>x>lx+.12&&x<lx+2.88&&z>lz+.12&&z<lz+2.88); if(i<0) return 'ضع الزينة داخل أرض من أراضي المدينة، لا على الطريق';
  if(E.cx(c).lake.includes(i)) return 'هذه بحيرة — ضع الزينة على الشاطئ في أرض أخرى'; const b=c.bld.find(q=>q.sz&&q.lot===i); if(b){ const f=E.footprint(c,b); if(x>f[0]-.1&&x<f[2]+.1&&z>f[1]-.1&&z<f[3]+.1) return 'هنا مبنى '+E.bn(b.n)+' — ضعها حوله'; }
  if((c.deco||[]).some(d=>Math.hypot(d.x-x,d.z-z)<.32)) return 'فيه قطعة زينة هنا'; return ''; };
E.cityDecoAdd = (c,s,k,x,z)=>{ const w=notAmin(c,s); if(w) return w; const it=DS.deco.find(d=>d.k===k); if(!it) return 'قطعة غير معروفة'; const gw=E.gateWhy(c,it.st,it.req); if(gw) return it.n+': '+gw; c.deco=c.deco||[];
  if(c.deco.length>=E.decoCap(c)) return 'بلغت حد الزينة ('+ar(E.decoCap(c))+') — يزيد ١٠ مع كل مرحلة جديدة للمدينة، أو أزل قطعة'; if(c.fund<it.p) return 'ينقص الصندوق '+E.fmt(it.p-c.fund)+' لشراء '+it.n;
  const ww=E.decoWhere(c,x,z); if(ww) return ww; c.fund-=it.p; c.deco.push({k,x:+x.toFixed(2),z:+z.toFixed(2)}); return ''; };
E.cityDecoDel = (c,s,x,z)=>{ if(notAmin(c,s)) return false; const i=(c.deco||[]).findIndex(d=>Math.hypot(d.x-x,d.z-z)<.3); if(i<0) return false; c.deco.splice(i,1); return true; };
// توسعات المدينة (ورقة «تصميم المدينة»): يشتريها الأمين من الصندوق ولا رجعة فيها
const EXP=Object.fromEntries((DS.exp||[]).map(x=>[x.k,x])); E.EXP=EXP;
E.spareLots = c=>E.freeLots(c).length - D.city.filter(d=>d.sz&&!c.bld.some(b=>b.n===d.n)).length;
E.lotAdj = (c,a,b)=>{ const Q=E.cityLayout(c).qr; return Q[a]&&Q[b]&&Math.abs(Q[a][0]-Q[b][0])+Math.abs(Q[a][1]-Q[b][1])===1; };
E.expPrice = (c,k)=>{ const e=EXP[k]; if(!e) return 0; return k==='park'?e.p*(E.cx(c).park.length+1):e.p; };
E.expDone = (c,k)=>{ const x=E.cx(c), e=EXP[k]; return Array.isArray(x[k])?x[k].length>=e.max:!!x[k]; };
E.expWhy = (c,s,k)=>{ const w=notAmin(c,s); if(w) return w; const e=EXP[k], x=E.cx(c); if(!e) return 'توسعة غير معروفة';
  if(E.expDone(c,k)) return Array.isArray(x[k])?'بلغت '+e.n+' حدها ('+ar(e.max)+' أراضٍ)':'تمت من قبل';
  if(e.req&&!x[e.req]) return 'تحتاج أولاً: '+EXP[e.req].n;
  const gw=E.gateWhy(c,e.st,e.breq); if(gw) return gw;
  if(Array.isArray(x[k])&&E.spareLots(c)<1) return 'الأراضي الفارغة بالكاد تكفي مباني المدينة الباقية — وسّع المدينة أولاً («'+EXP.big.n+'»)';
  const p=E.expPrice(c,k); if(c.fund<p) return 'ينقص الصندوق '+E.fmt(p-c.fund)+' — '+e.n+' بـ'+E.fmt(p); return ''; };
// تغيّر الشبكة (شوارع أو مساحة): المباني تبقى بأرقام أراضيها، والزينة تنتقل مع أرضها
function relayout(c,fn){ const L0=E.cityLayout(c).lots, rel=(c.deco||[]).map(d=>{ const i=L0.findIndex(([x,z])=>d.x>=x&&d.x<=x+3&&d.z>=z&&d.z<=z+3); return i<0?null:[i,d.x-L0[i][0],d.z-L0[i][1]]; });
  fn(); const L1=E.cityLayout(c).lots; c.deco=(c.deco||[]).filter((d,j)=>{ const r=rel[j]; if(!r) return false; d.x=+(L1[r[0]][0]+r[1]).toFixed(2); d.z=+(L1[r[0]][1]+r[2]).toFixed(2); return true; }); }
E.cityExpand = (c,s,k,lot)=>{ const w=E.expWhy(c,s,k); if(w) return w; const e=EXP[k], x=E.cx(c), p=E.expPrice(c,k);
  if(Array.isArray(x[k])){ if(!E.freeLots(c).includes(lot)) return 'اختر أرضاً فارغة'; if(x[k].length&&!x[k].some(i=>E.lotAdj(c,i,lot))) return 'التوسعة تكون بأرض ملاصقة لل'+(k==='park'?'حديقة':'بحيرة')+' الحالية (المعلَّمة بإطار)';
    c.fund-=p; x[k].push(lot); if(k==='lake'){ const [lx,lz]=E.cityLayout(c).lots[lot]; c.deco=(c.deco||[]).filter(d=>!(d.x>=lx&&d.x<=lx+3&&d.z>=lz&&d.z<=lz+3)); }
    E.news((k==='park'?'🌳 ':'💧 ')+'أمين مدينة '+c.name+(x[k].length>1?' وسّع '+e.n:' أنشأ '+e.n)+' على أرض '+ar(lot+1),c.id); return ''; }
  c.fund-=p; relayout(c,()=>{ x[k]=1; }); E.news((k==='big'?'🏗️ ':'🛣️ ')+'أمين مدينة '+c.name+': '+e.n,c.id); return ''; };
// ---------- أمن المدينة (ورقة «أمن المدينة»): لصوص كل ليلة من طريق مختلف، والمباحث تكشف الطريق والحل ----------
const SEC=D.security; E.SEC=SEC; const SECR=Object.fromEntries(SEC.routes.map(r=>[r.k,r])); E.SECR=SECR;
E.sec = c=>{ c.sec=c.sec||{}; const x=c.sec; x.fixed=x.fixed||{}; x.known=x.known||{}; x.thefts=x.thefts||[]; return x; };
E.secOpen = c=>SEC.routes.filter(r=>!E.sec(c).fixed[r.k]);
E.secSafe = c=>!E.secOpen(c).length&&!!E.sec(c).towers;
E.secPct = c=>E.sec(c).towers?SEC.towers.pct:SEC.pct;
E.towerWhy = (c,s)=>{ const w=s?notAmin(c,s):''; if(w) return w.replace('التصميم','الأمن'); if(E.sec(c).towers) return 'بُنيت من قبل'; const gw=E.gateWhy(c,SEC.towers.st,''); if(gw) return gw;
  if(E.sec(c).fixed.wall!=='wall') return 'تُبنى على السور: سدّ «أطراف المدينة» بـ«'+SEC.towers.req+'» أولاً'; if(c.fund<SEC.towers.p) return 'ينقص الصندوق '+E.fmt(SEC.towers.p-c.fund); return ''; };
E.secTowers = (c,s)=>{ const w=E.towerWhy(c,s); if(w) return w; c.fund-=SEC.towers.p; E.sec(c).towers=true; E.news('🗼 أمين مدينة '+c.name+' بنى '+SEC.towers.n+' على السور — السرقة صارت '+ar(SEC.towers.pct)+'٪ بدل '+ar(SEC.pct)+'٪',c.id);
  if(E.secSafe(c)) E.news('🛡️ مدينة '+c.name+' صارت آمنة بالكامل — لا سرقات بعد اليوم',c.id); return ''; };
E.secFixOf = (c,k)=>{ const f=E.sec(c).fixed[k]; return f?SECR[k].fix.find(x=>x.k===f):null; };
E.secPending = c=>E.sec(c).thefts.find(t=>!t.inv)||null;
E.thievesOn = c=>S.set.thieves!==false&&!!c.woke&&(c.amin!=null||c.termEnd!=null||!!c.hadAmin);
function nightTheft(c,r){ if(!E.thievesOn(c)||c.fund<SEC.min) return; const x=E.sec(c); let open=E.secOpen(c); if(!open.length) return;
  if(open.length>1) open=open.filter(o=>o.k!==x.last); const rt=open[Math.floor(r()*open.length)]; const amt=Math.max(1,Math.floor(c.fund*E.secPct(c)/100));
  c.fund-=amt; x.last=rt.k; x.thefts.unshift({id:S.seq++,day:E.dayOf(S.t),route:rt.k,amt,inv:!!x.known[rt.k]}); if(x.thefts.length>30) x.thefts.length=30;
  const kn=!!x.known[rt.k]; E.news('🚨 لصوص سرقوا '+ar(amt)+' من صندوق مدينة '+c.name+' الليلة — '+(kn?'من «'+rt.n+'» المكشوف الذي لم يُسدّ بعد':'الطريقة مجهولة، والمباحث تقدر تكشفها'),c.id);
  E.cmail(c,{cat:'theft',title:'🚨 سرقة من صندوق المدينة: '+ar(amt)+' '+E.T('cur'),body:'سرق اللصوص '+ar(E.secPct(c))+'٪ من الصندوق الليلة. الأمين يقدر يدفع '+ar(SEC.detect)+' للمباحث لتكشف الطريقة وتعطيه حلاً يسدّها.'});
  const a=c.amin!=null?S.st[c.amin]:null; if(a&&!a.ai) E.notify(a,{pr:2,kind:'theft',title:'🚨 سرقة من صندوق مدينتك',body:'سرق اللصوص '+ar(amt)+' '+E.T('cur')+' الليلة. افتح «🚨 أمن المدينة» وادفع للمباحث ('+ar(SEC.detect)+') لتعرف من أين دخلوا وكيف تسدّ الطريق.',btn:'تم'}); }
E.secInvestigate = (c,s)=>{ const w=notAmin(c,s); if(w) return w.replace('التصميم','الأمن'); const t=E.secPending(c); if(!t) return 'لا توجد سرقة لم تُكشف';
  if(c.fund<SEC.detect) return 'ينقص الصندوق '+E.fmt(SEC.detect-c.fund)+' لأجرة المباحث'; c.fund-=SEC.detect; t.inv=true; E.sec(c).known[t.route]=true;
  E.news('🕵️ المباحث كشفت سرقة مدينة '+c.name+': اللصوص جاؤوا من «'+SECR[t.route].n+'»',c.id); return ''; };
E.secFix = (c,s,k,fk)=>{ const w=notAmin(c,s); if(w) return w.replace('التصميم','الأمن'); const x=E.sec(c), rt=SECR[k]; if(!rt) return 'طريق غير معروف';
  if(x.fixed[k]) return 'هذا الطريق مؤمَّن من قبل'; if(!x.known[k]) return 'ادفع للمباحث أولاً لتكشف هذا الطريق'; const f=rt.fix.find(q=>q.k===fk); if(!f) return 'حل غير معروف';
  if(f.req&&!E.cityHas(c,f.req)) return f.n+' يحتاج أن تبني المدينة أولاً: '+E.bn(f.req)+' — أو اختر الحل الآخر';
  if(c.fund<f.p) return 'ينقص الصندوق '+E.fmt(f.p-c.fund)+' — '+f.n+' بـ'+E.fmt(f.p); c.fund-=f.p; x.fixed[k]=fk;
  E.news('🛡️ أمين مدينة '+c.name+' سدّ «'+rt.n+'» بـ«'+f.n+'»',c.id);
  if(E.secSafe(c)) E.news('🛡️ مدينة '+c.name+' صارت آمنة بالكامل — لا سرقات بعد اليوم',c.id); return ''; };
function aiSecurity(c,a){ if(E.secPending(c)) E.secInvestigate(c,a); for(const k of Object.keys(E.sec(c).known)){ if(E.sec(c).fixed[k]) continue; const f=SECR[k].fix.find(q=>!q.req||E.cityHas(c,q.req)); if(f&&c.fund>=f.p) E.secFix(c,a,k,f.k); } if(!E.towerWhy(c,a)) E.secTowers(c,a); }
function cityFreeSpot(c,sz){ const occ={}; c.bld.filter(b=>b.sz).forEach(b=>{for(let i=0;i<b.sz;i++)for(let j=0;j<b.sz;j++) occ[(b.x+i)+','+(b.y+j)]=1;});
  const C=[]; for(let y=0;y<=10-sz;y++)for(let x=0;x<=10-sz;x++) C.push([x,y,Math.hypot(x+sz/2-5,y+sz/2-5)]); C.sort((a,b)=>a[2]-b[2]);
  for(const [x,y] of C){ let ok=true; for(let i=0;i<sz&&ok;i++)for(let j=0;j<sz;j++) if(occ[(x+i)+','+(y+j)]) {ok=false;break;} if(ok) return [x,y]; } return [0,0]; }
// دخل المدينة مفصّلاً حسب المصدر (يُعرض في صندوق بريد المدينة)
E.cityIncomeParts = c=>{ const parts=[]; const hoods=E.cityHoods(c);
  const elec=S.set.elecShare*(c.bld.some(b=>b.n==='شركة الكهرباء'&&b.st==='done')?2:1)/100;
  const ev=Math.round(elec*hoods.reduce((a,s)=>a+E.consOf(s),0)*1.1); if(ev) parts.push({n:'حصة الكهرباء من الأحياء',v:ev});
  for(const b of c.bld){ if(b.st!=='done') continue; const I=CITYN[b.n].inc; let v=I.base;
    if(I.per){ const k=hoods.filter(s=>I.has.some(n=>E.has(s,n))).length; v+=I.per*Math.floor(k/I.div); }
    if(I.thufri && (E.wd(E.today())===4||E.wd(E.today())===5)) v*=2; if(v) parts.push({n:b.n,v}); }
  return parts; };
E.cityIncome = c=>E.cityIncomeParts(c).reduce((a,p)=>a+p.v,0);
E.transfer = (s,amt)=>{ amt=Math.floor(amt); const c=S.cities[s.city]; if(!c.woke) return 'المدينة نائمة — تصحو حين يبلغ نصف أحيائها «حي عامر»'; if(!(amt>=1)) return 'اكتب مبلغاً دينار أو أكثر'; if(amt>s.bal) return 'رصيدك '+E.fmt(s.bal)+' فقط — لا يكفي لتحويل '+E.fmt(amt);
  s.bal-=amt; c.fund+=amt; s.xfer+=amt; s.xferRem=(s.xferRem||0)+amt; const pts=Math.floor(s.xferRem/10); s.xferRem-=pts*10; s.pts+=pts; E.levelCheck(s);
  E.news('حي '+ar(s.hay)+' حوّل '+fmt(amt)+' لصندوق المدينة',s.city); return ''; };

// ---------- الانتخابات ----------
function openElection(c){
  const per0 = c.lastTermStart||0;
  const pool = E.cityHoods(c).filter(s=>E.lvlOf(s)>=2 && !(s.restrict&&s.restrict.until>S.t&&s.restrict.type==='stop'));
  const excl = S.set.noRepeatAmin ? c.amin : null;
  const score = s=>s.pts - (s.perStart??0);
  const cands = pool.filter(s=>s.id!==excl).sort((a,b)=>score(b)-score(a)||(a.reachedL3-b.reachedL3)).slice(0,S.set.candidates).map(s=>s.id);
  if(cands.length<2){ c.vote=null; return; }
  c.vote={open:S.t, close:S.t+S.set.voteHours*HOUR, cands, votes:{}, voted:{}};
  E.news('فُتح التصويت لأمين مدينة '+c.name,c.id);
  for(const s of E.cityHoods(c)) if(!s.ai) E.notify(s,{pr:4,kind:'vote',city:c.id,title:'انتخاب '+E.T('amin'),body:'المرشحون: '+cands.map(i=>'حي '+ar(S.st[i].hay)).join('، ')+'. صوّتك أمانة — ولا يرى أحد لمن صوّت.',btn:'صوّت الآن',go:'vote'});
}
function closeElection(c){
  const v=c.vote; const r=rng(S.t%100000+c.id);
  for(const s of E.cityHoods(c)){ if(v.voted[s.id]||!s.ai) continue; if(r()<0.85){ const opts=v.cands.filter(i=>i!==s.id); const pick=opts[Math.floor(r()*opts.length)]; v.votes[pick]=(v.votes[pick]||0)+1; v.voted[s.id]=1; } }
  const score=i=>(v.votes[i]||0)*1000 + (S.st[i].pts-(S.st[i].perStart??0));
  const win=[...v.cands].sort((a,b)=>score(b)-score(a))[0];
  const part=Math.round(100*Object.keys(v.voted).length/E.cityHoods(c).length);
  c.lastAmin=c.amin; c.amin=win; c.termStart=S.t;
  const wk=Math.floor(E.today()/7); c.termEnd=(wk+S.set.termWeeks)*7; // نهاية الفترة: بداية أسبوع لاحق
  c.elecHistory.push({day:E.today(),amin:win,part}); c.vote=null;
  E.cityHoods(c).forEach(s=>s.perStart=s.pts);
  E.news('الأمين الجديد لمدينة '+c.name+': حي '+ar(S.st[win].hay)+' — نسبة المشاركة '+ar(part)+'٪',c.id);
  for(const s of E.cityHoods(c)) if(!s.ai) E.notify(s,{pr:3,kind:'amin',title:s.id===win?'أنت '+E.T('amin')+'!':E.T('amin')+' الجديد',body:s.id===win?'أهلك اختاروك. زر «الأمانة» ظهر لك أعلى حسابك: ابنِ لمدينتك وحصّل دخلها كل يوم.':'حي '+ar(S.st[win].hay)+' أميناً لمدينة '+c.name+'. نسبة المشاركة '+ar(part)+'٪.',btn:'مبروك'});
}
E.vote = (s,cand)=>{ const c=S.cities[s.city], v=c.vote; if(!v) return 'لا تصويت مفتوح'; if(v.voted[s.id]) return 'صوّتت من قبل'; if(cand===s.id) return 'لا تصويت للنفس';
  if(!v.cands.includes(cand)) return 'ليس مرشحاً'; v.votes[cand]=(v.votes[cand]||0)+1; v.voted[s.id]=1; return ''; };
E.appointAmin = (c,sid)=>{ c.lastAmin=c.amin; c.amin=sid; c.termStart=S.t; c.termEnd=(Math.floor(E.today()/7)+S.set.termWeeks)*7; E.cityHoods(c).forEach(s=>s.perStart=s.pts);
  E.logAct('المشرف','تعيين أمين مؤقت لمدينة '+c.name+': حي '+ar(S.st[sid].hay)); const s=S.st[sid];
  if(!s.ai) E.notify(s,{pr:3,kind:'amin',title:'أنت '+E.T('amin')+' (مؤقتاً)',body:'زر «الأمانة» ظهر لك أعلى حسابك.',btn:'تم'}); };

// ---------- الذكاء البسيط لبقية العمد ----------
function aiDay(s,r){
  // يدخل ويحصّل
  if(r()<s.skill+0.15){ s.lastLogin=S.t; s.logins.push(E.today()); s.pts+=E.val('login',E.today()).p; E.collectAll(s);
    // تحدي
    if(S.set.chalOn && r()<s.skill){ E.chalQ(s); const q=D.q[s.chal.q]; E.answer(s, r()<0.7?q.a:q.b); }
    if(!s.hayName && r()<0.6){ s.hayName=['الوفاء','الهدى','الريان','السلام','النور','الفجر','الرحمة','الإحسان','البركة','الأمل','العزم','الصفا'][s.id%12]; E.quest(s,'name'); }
    // يحرث حقلاً من كل محصول مفتوح ليس عنده (الحقول متطلبات لمبانٍ بعدها)
    for(const c of E.CROPS){ if(!E.cropOpen(s,c.k)||E.has(s,c.title)||s.bal<E.PLOW) continue; const G=E.grid(s); let done=false; for(let y=-6;y<=G+5&&!done;y++) for(let x=-6;x<=G+5&&!done;x++){ if(E.fieldSpot(s,x,y)) continue; if(!E.plow(s,c.k,x,y)) done=true; } }
    // يبني الأرخص المتاح
    for(let k=0;k<4;k++){ const av=E.available(s).filter(h=>!E.canBuild(s,h)).sort((a,b)=>a.p-b.p); if(!av.length) break; E.startBuild(s,av[0]); }
    // يحوّل أحياناً
    const c=S.cities[s.city]; if(c.woke && s.bal>70 && r()<0.2) E.transfer(s,Math.floor(s.bal*0.2));
    if(r()<0.2) E.quest(s,'visit');
  }
  E.levelCheck(s);
}
function aiAmin(c){ if(c.amin==null) return; const a=S.st[c.amin]; if(!a.ai) return;
  c.fund+=c.pend; c.pend=0; aiSecurity(c,a); if(!E.design(c).set){ const t=DS.themes[c.id%DS.themes.length]; Object.assign(c.design,t.v,{theme:t.k,set:true}); }
  const opts=D.city.filter(d=>!E.cityCan(c,d)).sort((x,y)=>x.p-y.p); if(opts.length){ const r=rng(c.id*41+c.bld.length*7); E.cityBuild(c,opts[0],{col:DS.bcol[1+Math.floor(r()*(DS.bcol.length-1))].k}); } }

// ---------- نهاية اليوم ----------
function endOfDay(d){ // d = اليوم المنتهي
  genRecords(d);
  const r=rng(d*31+7);
  for(const c of S.cities){ // دخل المدينة: يُحصَّل يومياً وإلا ضاع
    if(c.woke){ const a=c.amin!=null?S.st[c.amin]:null; if(c.pend && a && !a.ai) E.news('ضاع دخل مدينة '+c.name+' أمس — لم يُحصَّل',c.id); c.pend=E.cityIncome(c);
      // جامع الحي: +١٠ لصندوق المدينة كل جمعة
      if(E.wd(d+1)===5) E.cityHoods(c).forEach(s=>{ if(E.has(s,'جامع الحي')) c.fund+=10; }); cityMail(c,r); }
  }
  const nd=d+1;
  syncNasheet(nd);
  for(const s of S.st){ if(s.ai) aiDay(s,r); else { if(s.collected.day===d&&s.collected.amt) E.mail(s,{cat:'inc',title:'💰 دخل حيّك يوم '+E.dateLabel(d)+': '+ar(s.collected.amt)+' '+E.T('cur'),body:'حصّلته من مباني الحي (حد السوق '+ar(S.set.marketCap)+' في اليوم)'}); residentMail(s,r); } s.used=0; s.usedAmin=0; }
  for(const c of S.cities){
    if(!c.woke && E.l3Count(c)>=Math.ceil(E.cityHoods(c).length/2)){
      c.woke=S.t; const first=!S.wokeFirst; S.wokeFirst=true; if(first) c.fund+=S.set.firstCityBonus;
      E.news('🌅 استيقظت مدينة '+c.name+(first?' — أول مدينة تستيقظ: +'+ar(S.set.firstCityBonus)+' لصندوقها وشارة «الفجر»':''),c.id);
      for(const s of E.cityHoods(c)) if(!s.ai) E.notify(s,{pr:3,kind:'wake',title:'استيقظت مدينتك!',body:'نصف أحياء مدينة '+c.name+' بلغت «حي عامر». تبويب «المدينة» فُتح لك، وصار للمدينة صندوق ودخل من كهرباء الأحياء. وأول انتخاب لأمينها غداً.',btn:'هيا نشوفها'});
      c.electAt=nd; }
    if(c.woke && c.electAt===nd && !c.vote) openElection(c);
    if(c.vote && c.vote.close<=S.t) closeElection(c);
    if(c.amin!=null) c.hadAmin=true; nightTheft(c,r);
    aiAmin(c);
  }
  if(E.wd(nd)===0) weekly(nd);
  for(const c of S.cities) if(c.termEnd!=null && nd>=c.termEnd && !c.vote){ E.news('انتهت فترة أمين مدينة '+c.name+' — يُفتح الترشيح',c.id); c.termEnd=null; openElection(c); }
  // يوم الهمّة: تذكير
  const me=E.me(); me.helps.himma.forEach(h=>{ if(h.day===nd) E.notify(me,{pr:6,kind:'info',title:E.T('himma')+' اليوم!',body:'احضر الحلقة وسمّع حدّك: دنانير الحضور والتسميع اليوم ×٣.',btn:'بإذن الله'}); });
  // نقطة الدخول اليومي للاعب عند دخوله
}
function weekly(nd){
  const wk=Math.floor(nd/7);
  for(const c of S.cities){
    const h=E.cityHoods(c); if(!h.length) continue;
    const best=[...h].sort((a,b)=>(b.pts-b.wk0)-(a.pts-a.wk0))[0];
    c.woty=best.id; best.wotyCount=(best.wotyCount||0)+1; best.wotyWeek=wk;
    E.news('👑 عمدة الأسبوع في مدينة '+c.name+': حي '+ar(best.hay)+' (+'+ar(best.pts-best.wk0)+' نقطة)',c.id);
    for(const s of h) if(!s.ai) E.notify(s,{pr:3,kind:'woty',title:E.T('woty'),body:s.id===best.id?'أنت '+E.T('woty')+' في مدينتك! إطار نحاسي حول حسابك أسبوعاً كاملاً.':'حي '+ar(best.hay)+' أكثر حي تطوّراً في مدينتك هذا الأسبوع. الأسبوع الجديد بدأ — والباب مفتوح لك.',btn:'تم'});
  }
  const growth=c=>{ const h=E.cityHoods(c); return h.reduce((a,s)=>a+s.pts-s.wk0,0)/h.length; };
  const bc=[...S.cities].sort((a,b)=>growth(b)-growth(a))[0]; S.coty=bc.id; bc.wins++;
  E.news('🏙️ '+E.T('coty')+': '+bc.name);
  S.st.forEach(s=>s.wk0=s.pts);
}

// ---------- الحلقة الزمنية ----------
E.tick = (dt)=>{ // dt بالمللي ثانية الحقيقية
  if(S.paused) return;
  E.advance(dt*S.speed);
};
E.advance = (ms)=>{
  const target=S.t+ms;
  while(true){
    const nextDay=(E.dayOf(S.t)+1)*DAY;
    if(target<nextDay){ S.t=target; settleAll(); break; }
    S.t=nextDay-1; settleAll(); const d=E.dayOf(S.t); S.t=nextDay; S.day=d+1; endOfDay(d); settleAll();
  }
};
E.skipDay = ()=>{ E.advance((E.today()+1)*DAY + 16*HOUR - S.t); };
function settleAll(){
  for(const s of S.st){ E.edgeFollow(s); for(const b of s.bld){ if(b.st==='build' && b.t1<=S.t) E.complete(s,b); else if(b.st==='move' && b.t1<=S.t){ b.st='done'; } else if(b.st==='up' && b.t1<=S.t){ b.st='done'; s.pts+=Math.round(HAYN[b.n].pts*.5); if(Math.random()<.4||!s.ai) E.news('حي '+ar(s.hay)+' طوّر '+E.bn(b.n),s.city); } } }
  for(const c of S.cities) for(const b of c.bld){ if(b.st==='build'&&b.t1<=S.t){ b.st='done'; E.news('اكتمل '+E.bn(b.n)+' في مدينة '+c.name,c.id);
      const st=E.cityStage(c); if(st>(c.stage||0)){ c.stage=st; if(st>1) E.news('مدينة '+c.name+' صارت «'+CITY_STAGES[st]+'»',c.id); } } }
  for(const c of S.cities) if(c.vote && c.vote.close<=S.t) closeElection(c);
}
E.loginToday = s=>{ const d=E.today(); if(s.logins[s.logins.length-1]!==d){ s.logins.push(d); s.lastLogin=S.t; s.pts+=E.val('login',d).p; E.levelCheck(s); return true; } s.lastLogin=S.t; return false; };
E.isOpen = ()=>{ if(!S.set.enforceHours) return true; const h=E.hourOf(S.t); return h>=S.set.openFrom && h<S.set.openTo; };
E.restricted = s=>s.restrict && s.restrict.until>S.t ? s.restrict : null;
E.limitOf = s=>s.limit??S.set.dailyLimit;
E.canAct = s=>{ const r=E.restricted(s); if(r) return r.type==='stop'?'حسابك موقوف حتى '+E.dateLabel(E.dayOf(r.until))+' — '+r.reason:'حسابك للمشاهدة فقط حتى '+E.dateLabel(E.dayOf(r.until))+' — '+r.reason;
  if(!E.isOpen()) return 'الموقع مفتوح للبناء من '+ar(S.set.openFrom)+' إلى '+ar(S.set.openTo)+' — حيّك ينتظرك';
  if(s.used/60 >= E.limitOf(s)) return 'انتهى وقتك اليوم ('+ar(E.limitOf(s))+' دقيقة) — حيّك يكمل البناء وأنت مرتاح'; return ''; };
E.result = s=>{ const peers=S.st.filter(x=>x.city===s.city); const top=Math.max(1,...peers.map(x=>x.pts)); return Math.round(85*s.pts/top + 15*((s.personal??12)/20)); };
E.cityAvg = c=>{ const h=E.cityHoods(c); return h.reduce((a,s)=>a+s.pts,0)/h.length; };
E.newState=newState; E.rng=rng; E.SHOPS=SHOPS;
window.E = E;
})();
