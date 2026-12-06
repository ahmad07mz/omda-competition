/* ===== لوحة المعلم والمشرف ===== */
(function(){
const $=U.$, esc=U.esc, ar=E.ar, fmt=E.fmt;
const S=()=>E.get();
const AD={}; window.AD=AD;
let mAllV='', mWhyV='', mAnnV=false;
let page='today', tCity=0, recDay=null, mFilter='all', mRows={}, lastBatch=null, deedSel=new Set(), mediaKind='rank', valDraft=null;
const PAGES=[['today','لوحة التحكم'],['recs','الرصد ونشيط'],['manual','الرصيد اليدوي'],['limits','القيود وأوقات اللعب'],['accounts','الحسابات والصكوك'],['cities','المدن والانتخابات'],['settings','الإعدادات'],['names','المسميات'],['media','المركز الإعلامي'],['log','سجل الإجراءات']];
const isAdmin=()=>S().role==='admin';
const who=()=>isAdmin()?'المشرف العام':'معلم حلقة '+E.city(tCity).name;
function visibleSt(){ return S().st.filter(s=>isAdmin()?(mFilter==='all'||String(s.city)===mFilter):s.city===tCity); }

AD.render=()=>{
  $('#adNav').innerHTML='<div class="row" style="padding:6px 4px 12px"><div class="mk">'+$('#markT').innerHTML+'</div><div class="ttl"><b class="k" style="font-size:22px;color:#F4EDE3">العمدة</b><br><span class="small" style="color:#bbb">'+(isAdmin()?'لوحة المشرف العام':'لوحة المعلم')+'</span></div></div>'+
    (isAdmin()?'':'<select id="tCity" style="margin:0 4px 10px;background:#4a4a4a;color:#fff;border:0">'+S().cities.map(c=>'<option value="'+c.id+'"'+(c.id===tCity?' selected':'')+'>حلقة مدينة '+esc(c.name)+'</option>').join('')+'</select>')+
    PAGES.filter(p=>isAdmin()||!['settings','names','log'].includes(p[0])).map(([k,n])=>'<button data-p="'+k+'" class="'+(k===page?'on':'')+'">'+n+'</button>').join('');
  $('#adNav').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ page=b.dataset.p; AD.render(); });
  const tc=$('#tCity'); if(tc) tc.onchange=()=>{ tCity=+tc.value; AD.render(); };
  if(!isAdmin()&&['settings','names','log'].includes(page)) page='today';
  ({today,recs,manual,limits,accounts,cities,settings,names,media,log})[page]($('#adMain'));
};
AD.tickRender=()=>{ if(page==='today') AD.render(); };
const save=()=>{ E.save(); };

// ---------- لوحة التحكم ----------
function today(m){
  const st=visibleSt(); const d=E.today();
  const active=st.filter(s=>s.logins.includes(d)).length, week=st.filter(s=>s.logins.some(x=>x>d-7)).length;
  const recsY=S().recs.filter(r=>r.day===d-1&&st.some(s=>s.id===r.sid));
  const att=recsY.filter(r=>r.k==='att'||r.k==='late').length, tas=recsY.filter(r=>r.k==='tas').length;
  m.innerHTML='<h2>لوحة التحكم</h2><p class="muted" style="margin-top:0">'+esc(who())+' · '+E.dateLabel(d)+' '+E.clock(E.now())+'</p>'+
   '<div class="stats">'+[[st.length,'عمدة في نطاقك'],[active,'دخلوا اليوم'],[week,'دخلوا آخر ٧ أيام'],[att,'حضور أمس'],[tas,'تسميع مكتمل أمس'],[Math.round(st.reduce((a,s)=>a+s.pts,0)/st.length),'متوسط نقاط المستوى']].map(([v,l])=>'<div class="stat"><b>'+ar(v)+'</b><span>'+l+'</span></div>').join('')+'</div>'+
   '<h3 class="k" style="font-size:22px">المدن</h3><div class="scroll"><table><thead><tr><th>المدينة</th><th>المرحلة</th><th class="num">متوسط المستوى</th><th class="num">مباني المدينة</th><th class="num">الصندوق</th><th>الأمين</th><th>التصويت</th></tr></thead><tbody>'+
   S().cities.map(c=>'<tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:'+c.color+'"></span> '+esc(c.name)+'</td><td>'+E.CITY_STAGES[E.cityStage(c)]+(c.woke?'':' ('+ar(E.l3Count(c))+'/'+ar(Math.ceil(E.cityHoods(c).length/2))+')')+'</td><td class="num">'+ar(Math.round(E.cityAvg(c)))+'</td><td class="num">'+ar(E.cityDone(c))+'</td><td class="num">'+fmt(c.fund)+'</td><td>'+(c.amin!=null?'حي '+ar(E.st(c.amin).hay):'—')+'</td><td>'+(c.vote?'<span class="tag t-wait">مفتوح</span>':'—')+'</td></tr>').join('')+'</tbody></table></div>'+
   '<h3 class="k" style="font-size:22px">أكثر الأحياء تقدماً</h3><div class="scroll"><table><thead><tr><th>الحي</th><th>العمدة</th><th>المدينة</th><th>المستوى</th><th class="num">النقاط</th><th class="num">الرصيد</th><th class="num">المباني</th><th>آخر دخول</th></tr></thead><tbody>'+
   [...st].sort((a,b)=>b.pts-a.pts).slice(0,12).map(s=>'<tr><td>'+ar(s.hay)+'</td><td>'+esc(s.name)+'</td><td>'+esc(E.city(s.city).name)+'</td><td>'+E.LEVELS[E.lvlOf(s)].n+'</td><td class="num">'+ar(s.pts)+'</td><td class="num">'+fmt(s.bal)+'</td><td class="num">'+ar(s.bld.filter(b=>b.st==='done').length)+'</td><td>'+(s.lastLogin>=0?E.dateLabel(E.dayOf(s.lastLogin)):'لم يدخل')+'</td></tr>').join('')+'</tbody></table></div>'+
   '<h3 class="k" style="font-size:22px">شريط الأخبار</h3><div class="card">'+S().news.slice(0,12).map(n=>'<span class="small">'+E.dateLabel(E.dayOf(n.t))+' '+E.clock(n.t)+' — '+esc(n.txt)+'</span>').join('')+'</div>';
}

// ---------- الرصد ----------
function recs(m){
  const d0=E.today(); if(recDay==null||recDay>d0) recDay=d0;
  const st=visibleSt(); const set=S().set;
  const status=day=>set.nasheet?(day<=d0-1-set.nasheetDelay?'sync':(day>=d0?'open':'wait')):(day<d0?'sync':'open');
  const stt=status(recDay); const isH=E.isTahfeez(recDay), isO=E.isOuting(recDay);
  const days=[]; for(let i=0;i<8;i++){ const x=d0-i; if(x>=0) days.push(x); }
  const get=(sid,k)=>S().recs.find(r=>r.sid===sid&&r.day===recDay&&r.k===k);
  m.innerHTML='<h2>الرصد والربط مع نشيط</h2><p class="muted" style="margin-top:0">'+(set.nasheet?'الربط مفعّل: يُسحب رصد كل يوم بعد '+ar(set.nasheetDelay)+' يوم، ثم يُجمَّد ولا يتغير ولو عُدّل في نشيط. ويبقى الرصد اليدوي متاحاً قبل السحب.':'الربط موقوف: رصد المعلم يُعتمد عند نهاية اليوم.')+' تُحسب القيمة بتاريخ اليوم المرصود لا يوم السحب.</p>'+
   '<div class="tabs">'+days.map(x=>'<button data-d="'+x+'" class="'+(x===recDay?'on':'')+'">'+E.dateLabel(x)+'</button>').join('')+'</div>'+
   '<div class="row" style="margin-bottom:10px">'+(stt==='sync'?'<span class="tag t-ok">سُحب واعتُمد — مُجمّد</span>':stt==='wait'?'<span class="tag t-wait">بانتظار السحب: يُعتمد '+E.dateLabel(recDay+set.nasheetDelay+1)+'</span>':'<span class="tag t-off">اليوم الجاري — يُرصد بعد الحلقة</span>')+
   (isH?'<span class="tag t-off">يوم تحفيظ</span>':isO?'<span class="tag t-off">يوم الطلعة</span>':'<span class="tag t-off">إجازة — لا رصد</span>')+'</div>'+
   ((isH||isO)?'<div class="scroll"><table><thead><tr><th>الحي</th><th>العمدة</th><th>'+(isO?'الطلعة':'الحضور')+'</th>'+(isH?'<th>التسميع</th><th>جزء كامل</th><th>يوم الهمّة</th>':'')+'<th>المصدر</th></tr></thead><tbody>'+st.map(s=>{
     const a=isO?(get(s.id,'out')?'out':get(s.id,'outl')?'outl':''):(get(s.id,'att')?'att':get(s.id,'late')?'late':''); const t=get(s.id,'tas'), j=get(s.id,'juz');
     const any=S().recs.find(r=>r.sid===s.id&&r.day===recDay); const lock=stt==='sync'; const LK=lock?U.no('رصد هذا اليوم سُحب من نشيط واعتُمد — مُجمّد ولا يتعدّل'):'';
     const opts=isO?[['','غائب'],['out','حاضر'],['outl','متأخر']]:[['','غائب'],['att','حاضر'],['late','متأخر']];
     return '<tr><td>'+ar(s.hay)+'</td><td>'+esc(s.name)+'</td><td><select data-a="'+s.id+'"'+LK+'>'+opts.map(([v,n])=>'<option value="'+v+'"'+(a===v?' selected':'')+'>'+n+'</option>').join('')+'</select></td>'+
      (isH?'<td><input type="checkbox" data-t="'+s.id+'" '+(t?'checked':'')+LK+' style="width:22px;height:22px"></td><td><input type="checkbox" data-j="'+s.id+'" '+(j?'checked':'')+LK+' style="width:22px;height:22px"></td><td>'+(s.helps.himma.some(h=>h.day===recDay)?'<span class="tag t-wait">×٣</span>':'')+'</td>':'')+
      '<td class="small">'+(any?(any.src==='t'?'المعلم':'نشيط'):'—')+(lock&&any?' · +'+ar(S().recs.filter(r=>r.sid===s.id&&r.day===recDay).reduce((x,r)=>x+(r.d||0),0)):'')+'</td></tr>'; }).join('')+'</tbody></table></div>':'<p class="muted">لا رصد في هذا اليوم.</p>')+
   (stt==='open'&&(isH||isO)?'<p class="small muted">اليوم الجاري: ما تعبئه الآن يُعتمد بدل بيانات نشيط لهذا اليوم.</p>':'');
  m.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ recDay=+b.dataset.d; AD.render(); });
  const setRec=(sid,k,on,group)=>{ S().recs=S().recs.filter(r=>!(r.sid===sid&&r.day===recDay&&(group?group.includes(r.k):r.k===k))); if(on) S().recs.push({sid,day:recDay,k,src:'t',sync:false}); E.logAct(who(),'رصد '+E.ITEMS.find(i=>i.k===(k||group[0])).n+' لحي '+ar(E.st(sid).hay)+' ليوم '+E.dateLabel(recDay)); save(); };
  m.querySelectorAll('[data-a]').forEach(x=>x.onchange=()=>{ const g=isO?['out','outl']:['att','late']; setRec(+x.dataset.a,x.value,!!x.value,g); AD.render(); });
  m.querySelectorAll('[data-t]').forEach(x=>x.onchange=()=>{ setRec(+x.dataset.t,'tas',x.checked); });
  m.querySelectorAll('[data-j]').forEach(x=>x.onchange=()=>{ setRec(+x.dataset.j,'juz',x.checked); });
}

// ---------- الرصيد اليدوي ----------
function manual(m){
  const st=visibleSt(); const adm=isAdmin();
  m.innerHTML='<h2>الرصيد اليدوي</h2><p class="muted" style="margin-top:0">أضف أو اخصم '+E.T('curs')+' لعمدة أو أكثر بضغطة، ويصل لكل متأثر إشعار منبثق بالمبلغ والسبب. الخصم للمشرف وحده، ولا ينزل رصد تحت الصفر، ولا يمسّ المباني ولا المستوى.</p>'+
   (adm?'<div class="tabs">'+[['all','الكل']].concat(S().cities.map(c=>[String(c.id),'مدينة '+c.name])).map(([k,n])=>'<button data-f="'+k+'" class="'+(mFilter===k?'on':'')+'">'+esc(n)+'</button>').join('')+'</div>':'')+
   '<div class="card" style="margin-bottom:10px"><div class="row"><label>مبلغ للمجموع <input id="mAll" type="number" style="width:100px" placeholder="+١٠" value="'+esc(mAllV)+'"></label><label style="flex:1">السبب العام <input id="mWhy" style="width:100%" placeholder="مثال: حضور درس الجمعة" value="'+esc(mWhyV)+'"></label></div>'+
   '<div class="row"><button class="b-line" id="mShown">طبّق على المعروضين</button><button class="b-line" id="mSel">طبّق على المحددين</button><label class="small"><input type="checkbox" id="mAnn" '+(mAnnV?'checked':'')+'> أعلن للمجموعة (للإضافة فقط)</label><span style="flex:1"></span><button class="b-cu" id="mGo">مراجعة واعتماد</button>'+(lastBatch&&Date.now()-lastBatch.at<600000?'<button class="b-line" id="mUndo">↶ تراجع عن آخر عملية</button>':'')+'</div></div>'+
   '<div class="scroll"><table><thead><tr><th><input type="checkbox" id="mAllChk"></th><th>الحي</th><th>العمدة</th><th>المدينة</th><th class="num">الرصيد</th><th>المبلغ</th><th>سبب خاص</th></tr></thead><tbody>'+st.map(s=>{ const r=mRows[s.id]||{};
     return '<tr><td><input type="checkbox" data-c="'+s.id+'" '+(r.sel?'checked':'')+'></td><td>'+ar(s.hay)+'</td><td>'+esc(s.name)+'</td><td>'+esc(E.city(s.city).name)+'</td><td class="num">'+fmt(s.bal)+'</td><td><input type="number" data-v="'+s.id+'" value="'+(r.v??'')+'" style="width:90px"></td><td><input data-w="'+s.id+'" value="'+esc(r.w||'')+'" placeholder="يغلب السبب العام"></td></tr>'; }).join('')+'</tbody></table></div>'+
   (adm?'<h3 class="k" style="font-size:22px">صناديق المدن</h3><div class="row">'+S().cities.map(c=>'<div class="card"><b>صندوق '+esc(c.name)+': '+fmt(c.fund)+'</b><div class="row"><input type="number" data-cf="'+c.id+'" style="width:90px" placeholder="+٥٠"><button class="b-line" data-cfb="'+c.id+'">طبّق</button></div></div>').join('')+'</div>':'');
  $('#mAll').oninput=e=>mAllV=e.target.value; $('#mWhy').oninput=e=>mWhyV=e.target.value; $('#mAnn').onchange=e=>mAnnV=e.target.checked;
  const upd=()=>{ m.querySelectorAll('[data-v]').forEach(x=>{ const id=+x.dataset.v; mRows[id]=Object.assign(mRows[id]||{}, {v:x.value===''?null:+x.value}); }); m.querySelectorAll('[data-w]').forEach(x=>{ const id=+x.dataset.w; mRows[id]=Object.assign(mRows[id]||{},{w:x.value}); }); m.querySelectorAll('[data-c]').forEach(x=>{ const id=+x.dataset.c; mRows[id]=Object.assign(mRows[id]||{},{sel:x.checked}); }); };
  m.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ upd(); mFilter=b.dataset.f; AD.render(); });
  $('#mAllChk').onchange=e=>{ m.querySelectorAll('[data-c]').forEach(x=>x.checked=e.target.checked); };
  const apply=only=>{ upd(); const v=$('#mAll').value; if(v==='') return U.toast('اكتب المبلغ أولاً'); st.forEach(s=>{ if(only&&!(mRows[s.id]||{}).sel) return; mRows[s.id]=Object.assign(mRows[s.id]||{},{v:+v}); }); AD.render(); };
  $('#mShown').onclick=()=>apply(false); $('#mSel').onclick=()=>apply(true);
  $('#mGo').onclick=()=>{ upd(); const why=$('#mWhy').value.trim(); const rows=st.filter(s=>mRows[s.id]&&mRows[s.id].v).map(s=>({s,v:mRows[s.id].v,w:(mRows[s.id].w||'').trim()||why}));
    if(!rows.length) return U.toast('لا مبالغ مكتوبة'); if(rows.some(r=>!r.w)) return U.toast('لا يُعتمد صف بلا سبب'); if(!adm&&rows.some(r=>r.v<0)) return U.toast('الخصم للمشرف وحده — أرسل «طلب خصم» للمشرف');
    const plus=rows.filter(r=>r.v>0).reduce((a,r)=>a+r.v,0), minus=rows.filter(r=>r.v<0).reduce((a,r)=>a+r.v,0); const warn=rows.some(r=>r.v>30);
    U.sheet('مراجعة قبل الاعتماد','<div class="kv"><b>المتأثرون</b><span>'+ar(rows.length)+' عمدة</span><b>مجموع الإضافة</b><span>+'+fmt(plus)+'</span><b>مجموع الخصم</b><span>'+fmt(minus)+'</span><b>أول الأسماء</b><span>'+rows.slice(0,5).map(r=>esc(r.s.name)).join('، ')+'</span></div>'+(warn?'<p class="tag t-wait">تنبيه: منحة تتجاوز ٣٠ '+E.T('cur')+'اً لعمدة واحد</p>':'')+'<button class="b-cu" id="mOK" style="margin-top:10px">اعتمد</button>',b=>b.querySelector('#mOK').onclick=()=>{
      const ann=$('#mAnn')&&$('#mAnn').checked; const batch={at:Date.now(),rows:[]};
      rows.forEach(({s,v,w})=>{ let real=v; if(v<0) real=-Math.min(s.bal,-v); s.bal+=real; batch.rows.push([s.id,real]);
        S().manual.unshift({t:E.now(),sid:s.id,v:real,why:w,by:who()});
        E.notify(s,{pr:2,kind:real>=0?'manual+':'manual-',title:real>=0?'أُضيف لرصيدك '+ar(real)+' '+E.T('curs'):'خُصم من رصيدك '+ar(-real)+' '+E.T('curs'),body:'السبب: '+w+(v<0&&real!==v?' (خُصم ما عندك فقط)':''),btn:real>=0?'الحمد لله':'فهمت'}); });
      if(ann&&plus>0) E.news('أُضيف '+ar(rows[0].v)+' '+E.T('curs')+' لـ'+ar(rows.length)+' عمدة — '+(why||''));
      E.logAct(who(),'رصيد يدوي: '+ar(rows.length)+' عمدة، +'+fmt(plus)+' / '+fmt(minus)); lastBatch=batch; mRows={}; mAllV=''; mWhyV=''; mAnnV=false; save(); U.close(); U.toast('تمت إضافة '+fmt(plus)+(minus?' وخصم '+fmt(-minus):'')+' لـ'+ar(rows.length)+' عمدة'); AD.render(); }); };
  const un=$('#mUndo'); if(un) un.onclick=()=>{ lastBatch.rows.forEach(([id,v])=>{ const s=E.st(id); s.bal-=v; E.notify(s,{pr:2,kind:'info',title:'تصحيح رصيد',body:'أُلغيت عملية سابقة ('+(v>0?'+':'')+ar(v)+') لخطأ في الإدخال.',btn:'فهمت'}); }); E.logAct(who(),'تراجع عن عملية رصيد يدوي'); lastBatch=null; save(); AD.render(); };
  m.querySelectorAll('[data-cfb]').forEach(b=>b.onclick=()=>{ const c=E.city(+b.dataset.cfb); const v=+m.querySelector('[data-cf="'+c.id+'"]').value; if(!v) return; c.fund=Math.max(0,c.fund+v); E.logAct(who(),'صندوق مدينة '+c.name+': '+v); E.news('أُضيف '+ar(v)+' لصندوق مدينة '+c.name,c.id); save(); AD.render(); });
}

// ---------- القيود ----------
function limits(m){
  const st=visibleSt(); const set=S().set; const adm=isAdmin();
  m.innerHTML='<h2>القيود وأوقات اللعب</h2><p class="muted" style="margin-top:0">حتى تبقى المسابقة عوناً على الحلقة لا بديلاً عنها. التقييد لا يمسّ المباني ولا المستوى، وسببه يظهر للعمدة وحده.</p>'+
   (adm?'<div class="card" style="margin-bottom:12px"><b>أوقات المسابقة العامة</b><div class="row"><label><input type="checkbox" id="lE" '+(set.enforceHours?'checked':'')+'> تطبيق ساعات الفتح</label><label>من <input id="lF" type="number" min="0" max="23" value="'+set.openFrom+'" style="width:70px"></label><label>إلى <input id="lT" type="number" min="1" max="24" value="'+set.openTo+'" style="width:70px"></label><label>الحد اليومي <input id="lD" type="number" min="15" max="180" value="'+set.dailyLimit+'" style="width:80px"> دقيقة</label><label>وقت الأمانة <input id="lA" type="number" min="15" max="60" value="'+set.aminLimit+'" style="width:70px"> دقيقة</label><button class="b-cu" id="lS">حفظ</button></div><span class="small muted">في التجربة: ساعات الفتح موقوفة افتراضياً حتى تجرّب في أي وقت.</span></div>':'')+
   '<div class="scroll"><table><thead><tr><th>الحي</th><th>العمدة</th><th>الحالة</th><th>وقت اليوم</th><th>حد مخصّص</th><th>إجراء</th></tr></thead><tbody>'+st.map(s=>{ const r=E.restricted(s);
     return '<tr><td>'+ar(s.hay)+'</td><td>'+esc(s.name)+'</td><td>'+(r?'<span class="tag '+(r.type==='stop'?'t-stop':'t-wait')+'">'+(r.type==='stop'?'موقوف':'مشاهدة فقط')+' حتى '+E.dateLabel(E.dayOf(r.until))+'</span><br><span class="small">'+esc(r.reason)+'</span>':'<span class="tag t-ok">نشط</span>')+'</td><td class="num">'+ar(Math.floor(s.used/60))+' / '+ar(E.limitOf(s))+' د</td>'+
      '<td><input type="number" data-lim="'+s.id+'" value="'+(s.limit??'')+'" placeholder="'+ar(set.dailyLimit)+'" style="width:80px"></td><td>'+(r?'<button class="b-line" data-un="'+s.id+'">رفع التقييد</button>':'<button class="b-line" data-rs="'+s.id+'">تقييد…</button>')+'</td></tr>'; }).join('')+'</tbody></table></div>';
  const ls=$('#lS'); if(ls) ls.onclick=()=>{ set.enforceHours=$('#lE').checked; set.openFrom=+$('#lF').value; set.openTo=+$('#lT').value; set.dailyLimit=+$('#lD').value; set.aminLimit=+$('#lA').value; E.logAct(who(),'تعديل أوقات المسابقة'); save(); U.toast('حُفظ'); };
  m.querySelectorAll('[data-lim]').forEach(x=>x.onchange=()=>{ const s=E.st(+x.dataset.lim); s.limit=x.value===''?null:+x.value; E.logAct(who(),'حد مخصّص لحي '+ar(s.hay)+': '+(x.value||'الافتراضي')); save(); });
  m.querySelectorAll('[data-un]').forEach(b=>b.onclick=()=>{ const s=E.st(+b.dataset.un); s.restrict=null; E.logAct(who(),'رفع التقييد عن حي '+ar(s.hay)); save(); AD.render(); });
  m.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{ const s=E.st(+b.dataset.rs); U.sheet('تقييد حي '+ar(s.hay),'<label>النوع <select id="rT"><option value="view">للمشاهدة فقط (أخف)</option>'+(adm?'<option value="stop">إيقاف الحساب</option>':'')+'</select></label><label>المدة <select id="rD"><option value="1">يوم</option><option value="3">٣ أيام</option><option value="7">أسبوع (الحد الأعلى)</option></select></label><label>السبب (يراه العمدة)<input id="rW" style="width:100%"></label><button class="b-ch" id="rGo" style="margin-top:10px">طبّق</button><p class="small muted">نص جاهز لوليّ الأمر يظهر بعد التطبيق.</p>',x=>x.querySelector('#rGo').onclick=()=>{
    const w=x.querySelector('#rW').value.trim(); if(!w) return U.toast('لا تقييد بلا سبب مكتوب'); const type=x.querySelector('#rT').value, days=+x.querySelector('#rD').value;
    s.restrict={type,until:(E.today()+days)*E.DAY+16*E.HOUR,reason:w,by:who()}; E.notify(s,{pr:1,kind:'stop',title:type==='stop'?'حسابك موقوف مؤقتاً':'حسابك للمشاهدة فقط مؤقتاً',body:'حتى '+E.dateLabel(E.today()+days)+' — السبب: '+w+'. مبانيك ومستواك محفوظة، والبناء الجاري يكمل.',btn:'فهمت'});
    E.logAct(who(),'تقييد حي '+ar(s.hay)+' ('+type+') '+ar(days)+' يوم: '+w); save();
    x.innerHTML='<p>نص لوليّ الأمر:</p><textarea style="width:100%" rows="4">السلام عليكم، نفيدكم أن حساب ابنكم '+esc(s.name)+' في مسابقة العمدة '+(type==='stop'?'موقوف':'للمشاهدة فقط')+' حتى '+E.dateLabel(E.today()+days)+' بسبب: '+esc(w)+'. نرجو تشجيعه، ومبانيه ومستواه محفوظة. شاكرين تعاونكم.</textarea><button class="b-line" id="cp">انسخ</button>';
    x.querySelector('#cp').onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText(x.querySelector('textarea').value).then(()=>U.toast('نُسخ'),()=>U.toast('انسخه يدوياً')); }; AD.render(); }); });
}

// ---------- الحسابات والصكوك ----------
function accounts(m){
  const st=visibleSt(); const d=E.today();
  m.innerHTML='<h2>الحسابات والصكوك</h2><p class="muted" style="margin-top:0">كلمة المرور مخفية وتُظهر بضغطة، وتُعاد بضغطة. حدد أسماء واطبع صكوكها.</p><div class="row" style="margin-bottom:10px"><button class="b-line" id="dAll">حدد الكل</button><button class="b-cu" id="dPrint">صكوك المحددين ('+ar(deedSel.size)+')</button></div>'+
   '<div class="scroll"><table><thead><tr><th></th><th>الحي</th><th>العمدة</th><th>المرحلة</th><th>المدينة</th><th>دخول العمدة</th><th>كلمة المرور</th><th>دخل اليوم</th><th class="num">آخر ٧ أيام</th><th>آخر دخول</th></tr></thead><tbody>'+st.map(s=>'<tr><td><input type="checkbox" data-ds="'+s.id+'" '+(deedSel.has(s.id)?'checked':'')+'></td><td>'+ar(s.hay)+'</td><td>'+esc(s.name)+'</td><td>'+esc(s.grade)+'</td><td>'+esc(E.city(s.city).name)+'</td><td dir="ltr">omda'+s.hay+'</td><td><span data-pw="'+s.id+'" dir="ltr">••••••</span> <button class="b-line small" data-sh="'+s.id+'" style="min-height:28px">إظهار</button> <button class="b-line small" data-rp="'+s.id+'" style="min-height:28px">إعادة</button></td><td>'+(s.logins.includes(d)?'✓':'—')+'</td><td class="num">'+ar(new Set(s.logins.filter(x=>x>d-7)).size)+'</td><td>'+(s.lastLogin>=0?E.dateLabel(E.dayOf(s.lastLogin))+' '+E.clock(s.lastLogin):'لم يدخل')+'</td></tr>').join('')+'</tbody></table></div><div id="deeds"></div>';
  m.querySelectorAll('[data-ds]').forEach(x=>x.onchange=()=>{ x.checked?deedSel.add(+x.dataset.ds):deedSel.delete(+x.dataset.ds); $('#dPrint').textContent='صكوك المحددين ('+ar(deedSel.size)+')'; });
  $('#dAll').onclick=()=>{ st.forEach(s=>deedSel.add(s.id)); AD.render(); };
  m.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{ const s=E.st(+b.dataset.sh); m.querySelector('[data-pw="'+s.id+'"]').textContent=s.pass; });
  m.querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>{ const s=E.st(+b.dataset.rp); s.pass=String(100000+Math.floor(Math.random()*899999)); E.logAct(who(),'إعادة كلمة مرور حي '+ar(s.hay)); save(); m.querySelector('[data-pw="'+s.id+'"]').textContent=s.pass; U.toast('كلمة مرور جديدة — اطبع له صكاً جديداً'); });
  $('#dPrint').onclick=()=>{ const sel=st.filter(s=>deedSel.has(s.id)); if(!sel.length) return U.toast('حدد اسماً واحداً على الأقل');
    $('#deeds').innerHTML='<h3 class="k" style="font-size:22px">معاينة الصكوك ('+ar(sel.length)+')</h3><p class="small muted">في الموقع الفعلي يطبعها زر «اطبع» مباشرة على ورق A4 — صكّان في الصفحة.</p><div class="deeds">'+sel.map(s=>'<div class="deed"><div class="row" style="justify-content:space-between"><div><span class="small" style="color:var(--cu2);font-weight:600">مسابقة العمدة</span><br><b class="k" style="font-size:28px">'+esc(E.T('deed'))+'</b></div><div style="width:54px;height:68px">'+$('#markT').innerHTML+'</div></div><span>يُشهد بأن العمدة <b>'+esc(s.name)+'</b> استلم أرض الحي رقم <b>'+ar(s.hay)+'</b></span><div class="kv"><b>المدينة</b><span>'+esc(E.city(s.city).name)+'</span><b>المرحلة</b><span>'+esc(s.grade)+'</span><b>دخول العمدة</b><span dir="ltr">omda'+s.hay+'</span><b>كلمة المرور</b><span dir="ltr">'+s.pass+'</span></div><span class="small" style="color:var(--cu2)">«استلم هذه الأرض خلاءً، وعليه أن يعمرها بالقرآن والهمّة»</span></div>').join('')+'</div>'; };
}

// ---------- المدن والانتخابات ----------
function cities(m){
  const list=isAdmin()?S().cities:[E.city(tCity)];
  m.innerHTML='<h2>المدن والانتخابات</h2><p class="muted" style="margin-top:0">الأمين يُنتخب كل '+ar(S().set.termWeeks)+' أسبوع من أكثر '+ar(S().set.candidates)+' عمد عملاً ممن بلغوا «حي عامر»، ولا يُرشَّح لفترتين متتاليتين. الأصوات سرية: المشرف وحده يرى التفاصيل.</p>'+
   list.map(c=>{ const v=c.vote; return '<div class="card" style="margin-bottom:12px"><div class="row"><b class="k" style="font-size:24px">مدينة '+esc(c.name)+'</b><span class="tag t-off">'+E.CITY_STAGES[E.cityStage(c)]+'</span>'+(c.woke?'':'<span class="small muted">'+ar(E.l3Count(c))+' من '+ar(Math.ceil(E.cityHoods(c).length/2))+' للاستيقاظ</span>')+'</div>'+
     '<div class="kv"><b>الأمين</b><span>'+(c.amin!=null?'حي '+ar(E.st(c.amin).hay)+' — '+esc(E.st(c.amin).name)+(c.termEnd!=null?' (تنتهي فترته '+E.dateLabel(c.termEnd)+')':''):'—')+'</span><b>الأمين السابق</b><span>'+(c.lastAmin!=null?'حي '+ar(E.st(c.lastAmin).hay)+' (لا يُرشَّح الآن)':'—')+'</span><b>الصندوق</b><span>'+fmt(c.fund)+' + دخل ينتظر التحصيل '+fmt(c.pend)+'</span><b>المباني</b><span>'+ar(E.cityDone(c))+' مكتمل'+(c.bld.some(b=>b.st==='build')?' + مشروع جارٍ':'')+'</span></div>'+
     (v?'<div class="card" style="background:#FBF4EA"><b>التصويت مفتوح — يُغلق '+E.dateLabel(E.dayOf(v.close))+' '+E.clock(v.close)+'</b>'+v.cands.map(i=>'<span>حي '+ar(E.st(i).hay)+' — '+(isAdmin()?ar(v.votes[i]||0)+' صوت':'سري')+'</span>').join('')+'<span class="small muted">المشاركة حتى الآن '+ar(Math.round(100*Object.keys(v.voted).length/E.cityHoods(c).length))+'٪</span>'+(isAdmin()?'<div class="row"><button class="b-line" data-ext="'+c.id+'">مدّد ١٢ ساعة</button><button class="b-line" data-cls="'+c.id+'">أغلق الآن</button></div>':'')+'</div>':'')+
     (isAdmin()?'<div class="row">'+(c.woke?'':'<button class="b-line" data-wake="'+c.id+'">أيقظ المدينة (للتجربة)</button>')+(c.woke&&!v?'<button class="b-line" data-open="'+c.id+'">افتح انتخاباً الآن</button>':'')+'<select data-ap="'+c.id+'"><option value="">تعيين أمين مؤقت…</option>'+E.cityHoods(c).map(s=>'<option value="'+s.id+'">حي '+ar(s.hay)+' — '+esc(s.name)+'</option>').join('')+'</select></div>':'')+
     (c.elecHistory.length?'<span class="small muted">سجل الأمناء: '+c.elecHistory.map(h=>'حي '+ar(E.st(h.amin).hay)+' ('+E.dateLabel(h.day)+'، مشاركة '+ar(h.part)+'٪)').join(' · ')+'</span>':'')+'</div>'; }).join('');
  m.querySelectorAll('[data-ext]').forEach(b=>b.onclick=()=>{ const c=E.city(+b.dataset.ext); c.vote.close+=12*E.HOUR; E.logAct(who(),'تمديد تصويت '+c.name); save(); AD.render(); });
  m.querySelectorAll('[data-cls]').forEach(b=>b.onclick=()=>{ const c=E.city(+b.dataset.cls); c.vote.close=E.now(); E.advance(1); save(); AD.render(); });
  m.querySelectorAll('[data-wake]').forEach(b=>b.onclick=()=>{ const c=E.city(+b.dataset.wake); c.woke=E.now(); c.electAt=E.today()+1; c.fund+=50; E.news('🌅 استيقظت مدينة '+c.name+' (بقرار المشرف للتجربة)',c.id); E.cityHoods(c).filter(s=>!s.ai).forEach(s=>E.notify(s,{pr:3,kind:'wake',title:'استيقظت مدينتك!',body:'تبويب «المدينة» فُتح لك.',btn:'هيا'})); E.logAct(who(),'إيقاظ مدينة '+c.name); save(); AD.render(); });
  m.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{ const c=E.city(+b.dataset.open); c.electAt=E.today()+1; c.termEnd=E.today()+1; E.skipDay(); save(); AD.render(); U.toast('انتقلنا لليوم التالي وفُتح الترشيح إن توفر مرشحان من «حي عامر» فأعلى'); });
  m.querySelectorAll('[data-ap]').forEach(x=>x.onchange=()=>{ if(x.value==='') return; const c=E.city(+x.dataset.ap); E.appointAmin(c,+x.value); save(); AD.render(); U.toast('عُيّن أمين مؤقت — مع إعلان السبب للمدينة'); });
}

// ---------- الإعدادات ----------
function settings(m){
  const set=S().set; const d=E.today(); const cur=Object.fromEntries(E.ITEMS.map(i=>[i.k,E.val(i.k,d+1)]));
  const num=(k,l,min,max,suf='')=>'<label class="row" style="justify-content:space-between;border-bottom:1px solid #EEE6DA;padding:6px 0"><span>'+l+'</span><span><input type="number" data-s="'+k+'" value="'+set[k]+'" min="'+min+'" max="'+max+'" style="width:90px"> '+suf+'</span></label>';
  const tog=(k,l)=>'<label class="row" style="justify-content:space-between;border-bottom:1px solid #EEE6DA;padding:6px 0"><span>'+l+'</span><input type="checkbox" data-t="'+k+'" '+(set[k]?'checked':'')+' style="width:22px;height:22px"></label>';
  m.innerHTML='<h2>الإعدادات</h2><p class="muted" style="margin-top:0">كل ما يغيّره المشرف دون برمجة، ويُسجَّل في سجل الإجراءات.</p>'+
   '<div class="card" style="margin-bottom:12px"><b class="k" style="font-size:20px">قيم بنود الكسب — تسري من الغد</b><span class="small muted">يسري التعديل من منتصف الليل، ولا يرجع على ما مضى: كل بند يُحسب بقيمة يومه ولو سُحب بعد التعديل. ويُعلن للعمد قبل أن يسري.</span>'+
   '<div class="scroll"><table><thead><tr><th>البند</th><th>الدينار</th><th>نقاط المستوى</th></tr></thead><tbody>'+E.ITEMS.map(i=>'<tr><td>'+esc(i.n)+'</td><td><input type="number" min="0" data-vd="'+i.k+'" value="'+cur[i.k].d+'" style="width:80px"></td><td><input type="number" min="0" data-vp="'+i.k+'" value="'+cur[i.k].p+'" style="width:70px"></td></tr>').join('')+'</tbody></table></div><button class="b-cu" id="vSave">احفظ (يسري '+E.dateLabel(d+1)+')</button>'+
   (S().values.length>1?'<span class="small muted">سجل القيم: '+S().values.map(v=>'من '+E.dateLabel(v.from)).join(' · ')+'</span>':'')+'</div>'+
   '<div class="card"><b class="k" style="font-size:20px">إعدادات المسابقة</b>'+
   num('marketCap','حدّ السوق (أقصى دخل يومي للحي)',12,30)+num('moveCost','كلفة نقل مبنى',0,25,'٪')+num('movers','فريق النقل (مبانٍ في الوقت نفسه)',1,4)+
   tog('nasheet','الربط مع منصة نشيط')+num('nasheetDelay','مهلة سحب البيانات من نشيط',0,7,'يوم')+
   tog('chalOn','تحدي الكلمة')+num('chalReward','مكافأة التحدي',0,10)+num('chalTime','مهلة الإجابة (٠ = بلا مهلة)',0,120,'ث')+
   num('termWeeks','مدة فترة أمين المدينة',1,4,'أسبوع')+num('candidates','عدد المرشحين',2,5)+num('voteHours','مدة التصويت',12,48,'ساعة')+tog('noRepeatAmin','منع ترشح الأمين للفترة التالية مباشرة')+
   tog('showOtherCities','إظهار المدن الأخرى للعمد')+num('elecShare','حصة المدينة من الكهرباء',10,50,'٪')+num('himmaCount','عدد مرات يوم الهمّة',1,3)+num('himmaLead','مهلة طلب يوم الهمّة',1,7,'يوم')+
   num('launchDays','أسبوع الانطلاقة',3,14,'يوم')+num('launchCut','تخفيض مدة البناء في الانطلاقة',25,50,'٪')+tog('adhan','صوت الأذان في الأحياء')+tog('thieves','لصوص المدينة (سرقة ليلية ١٠٪ من الصندوق حتى تُؤمَّن)')+'<button class="b-cu" id="sSave" style="margin-top:8px">احفظ الإعدادات</button></div>';
  $('#vSave').onclick=()=>{ const v={}; let big=false; E.ITEMS.forEach(i=>{ const dd=+m.querySelector('[data-vd="'+i.k+'"]').value, pp=+m.querySelector('[data-vp="'+i.k+'"]').value; v[i.k]={d:Math.max(0,dd),p:Math.max(0,pp)}; if(cur[i.k].d&&Math.abs(dd-cur[i.k].d)/cur[i.k].d>.3) big=true; });
    if(v.late.d>v.att.d) return U.toast('الحضور متأخراً لا يزيد على الحضور في وقته'); if(v.outl.d>v.out.d) return U.toast('الطلعة متأخراً لا تزيد على الطلعة في وقتها');
    const go=()=>{ S().values=S().values.filter(x=>x.from<=d); S().values.push({from:d+1,v}); E.logAct(who(),'تعديل قيم بنود الكسب من '+E.dateLabel(d+1));
      const ch=E.ITEMS.filter(i=>v[i.k].d!==cur[i.k].d).map(i=>i.n+' ← '+v[i.k].d); if(ch.length) S().st.filter(s=>!s.ai).forEach(s=>E.notify(s,{pr:6,kind:'value',title:'تعديل من الغد',body:'من '+E.dateLabel(d+1)+': '+ch.join('، ')+' '+E.T('curs')+'.',btn:'تم'})); save(); U.close(); U.toast('حُفظ — يسري من الغد'); AD.render(); };
    if(big) U.sheet('تنبيه التوازن','<p>غيّرت قيمة بأكثر من ٣٠٪. هذا يغيّر سرعة إكمال الأحياء (ميزان الصعوبة صُمم على القيم الحالية: القوي يكمل في الأسبوع ١٢).</p><button class="b-cu" id="bg">احفظ على أي حال</button>',x=>x.querySelector('#bg').onclick=go); else go(); };
  $('#sSave').onclick=()=>{ m.querySelectorAll('[data-s]').forEach(x=>set[x.dataset.s]=+x.value); m.querySelectorAll('[data-t]').forEach(x=>set[x.dataset.t]=x.checked); E.logAct(who(),'تعديل الإعدادات'); save(); U.toast('حُفظت الإعدادات'); };
}

// ---------- المسميات ----------
function names(m){
  const T=S().terms, D0={comp:'اسم المسابقة',omda:'لقب المشارك',omdas:'جمع لقب المشارك',hay:'ملك المشارك',city:'المجموعة',amin:'مسؤول المدينة',cur:'العملة (مفرد)',curs:'العملة (جمع)',pts:'نقاط التقدّم',speed:'المساعدة ١',extra:'المساعدة ٢',himma:'المساعدة ٣',chal:'التحدي اليومي',deed:'الوثيقة المطبوعة',fund:'الصندوق',builder:'العامل',woty:'اللقب الأسبوعي للعمدة',coty:'اللقب الأسبوعي للمدينة'};
  m.innerHTML='<h2>المسميات</h2><p class="muted" style="margin-top:0">كل اسم في المسابقة يتغير في الموقع والمنشورات والصكوك دفعة واحدة، ولا يمسّ سعراً ولا رصيداً. ويُعلن للعمد عند تغييره.</p>'+
   '<div class="card" style="margin-bottom:12px">'+Object.entries(D0).map(([k,l])=>'<label class="row" style="justify-content:space-between;border-bottom:1px solid #EEE6DA;padding:6px 0"><span>'+l+'</span><input data-tm="'+k+'" value="'+esc(T[k])+'" style="width:220px"></label>').join('')+'<div class="row" style="margin-top:8px"><button class="b-cu" id="tmS">احفظ</button><button class="b-line" id="tmR">استرجاع الافتراضي</button></div></div>'+
   '<div class="card"><b class="k" style="font-size:20px">أسماء المدن</b><div class="row">'+S().cities.map(c=>'<label>'+'<input data-cn="'+c.id+'" value="'+esc(c.name)+'" style="width:140px"></label>').join('')+'</div><b class="k" style="font-size:20px">أسماء المباني</b><span class="small muted">تتبعها المتطلبات تلقائياً.</span><div class="grid-cards">'+E.D.hay.concat(E.D.city).map(h=>'<input data-bn="'+esc(h.n)+'" value="'+esc(E.bn(h.n))+'" title="'+esc(h.n)+'">').join('')+'</div><button class="b-cu" id="bnS">احفظ أسماء المدن والمباني</button></div>';
  $('#tmS').onclick=()=>{ const ch=[]; m.querySelectorAll('[data-tm]').forEach(x=>{ const v=x.value.trim(); if(v&&v!==T[x.dataset.tm]){ ch.push('«'+T[x.dataset.tm]+'» إلى «'+v+'»'); T[x.dataset.tm]=v; } });
    if(ch.length){ S().st.filter(s=>!s.ai).forEach(s=>E.notify(s,{pr:6,kind:'rename',title:'تغيّر اسم',body:'تغيّر '+ch.join('، ')+'.',btn:'تم'})); E.logAct(who(),'تعديل المسميات: '+ch.join('، ')); } save(); U.toast('حُفظ'); };
  $('#tmR').onclick=()=>{ S().terms=E.get().terms=Object.assign({}, {comp:'العمدة',omda:'العمدة',omdas:'العمد',hay:'الحي',city:'المدينة',amin:'أمين المدينة',cur:'دينار',curs:'دنانير',pts:'نقاط المستوى',speed:'التسريع',extra:'البنّاء الإضافي',himma:'يوم الهمّة',chal:'تحدي الكلمة',deed:'صكّ الأرض',fund:'صندوق المدينة',builder:'البنّاء',woty:'عمدة الأسبوع',coty:'مدينة الأسبوع'}); save(); AD.render(); };
  $('#bnS').onclick=()=>{ m.querySelectorAll('[data-cn]').forEach(x=>{ const c=E.city(+x.dataset.cn); if(x.value.trim()&&x.value.trim()!==c.name){ E.logAct(who(),'اسم مدينة '+c.name+' ← '+x.value.trim()); c.name=x.value.trim(); } });
    m.querySelectorAll('[data-bn]').forEach(x=>{ const o=x.dataset.bn, v=x.value.trim(); if(v&&v!==o) S().rename[o]=v; else delete S().rename[o]; }); save(); U.toast('حُفظت الأسماء'); };
}

// ---------- المركز الإعلامي ----------
function media(m){
  const kinds=[['rank','ترتيب المدن الأسبوعي'],['woty',E.T('woty')],['amin',E.T('amin')+' الجديد'],['himma','إعلان '+E.T('himma')],['wake','استيقاظ مدينة']];
  m.innerHTML='<h2>المركز الإعلامي</h2><p class="muted" style="margin-top:0">قصص ١٠٨٠×١٩٢٠ جاهزة لقروبات الواتساب والسناب، بشعار المسابقة ولون المدينة — والأحياء بأرقامها لا بصور الطلاب. اضغط مطولاً على الصورة أو انقر بالزر الأيمن لحفظها.</p>'+
   '<div class="tabs">'+kinds.map(([k,n])=>'<button data-mk="'+k+'" class="'+(k===mediaKind?'on':'')+'">'+esc(n)+'</button>').join('')+'</div><div class="row" style="align-items:flex-start;gap:20px"><img id="mImg" alt="منشور" style="width:300px;border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.15)"><div class="card" style="flex:1;min-width:240px"><b>نص مرافق للقروب</b><textarea id="mTxt" rows="6" style="width:100%"></textarea><button class="b-line" id="mCp">انسخ النص</button></div></div>';
  m.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{ mediaKind=b.dataset.mk; AD.render(); });
  const [img,txt]=story(mediaKind); $('#mImg').src=img; $('#mTxt').value=txt;
  $('#mCp').onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText($('#mTxt').value).then(()=>U.toast('نُسخ'),()=>U.toast('انسخه يدوياً')); };
}
function story(kind){
  const W=1080,H=1920; const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  const dark=kind==='himma'; x.fillStyle=dark?'#3A3A3A':'#F4EDE3'; x.fillRect(0,0,W,H);
  // الشعار من القالب
  const svg=$('#markT').innerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="824" height="1041" ').replace(/var\(--bisht,#3A3A3A\)/g,dark?'#FFFFFF':'#3A3A3A');
  const im=new Image(); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  const K=(s,w='700')=>w+' '+s+'px "Reem Kufi","IBM Plex Sans Arabic",sans-serif', B=s=>'500 '+s+'px "IBM Plex Sans Arabic",sans-serif';
  const ink=dark?'#FFFFFF':'#3A3A3A', mu=dark?'#D9CFC2':'#5A5148'; x.textAlign='center'; x.direction='rtl';
  const draw=()=>{ try{ x.drawImage(im,W/2-110,90,220,278); }catch(e){} x.fillStyle=ink; x.font=K(80); x.fillText(E.T('comp'),W/2,470);
    const S0=S(); let txt='';
    if(kind==='rank'){ const cs=[...S0.cities].sort((a,b)=>E.cityAvg(b)-E.cityAvg(a)); x.font=K(96); x.fillText('ترتيب المدن',W/2,640); x.font=B(40); x.fillStyle=mu; x.fillText('الأسبوع '+ar(Math.floor(E.today()/7)+1)+' — بمتوسط مستوى الأحياء',W/2,710);
      cs.forEach((c,i)=>{ const y=800+i*230, h=i?170:200; x.fillStyle=c.color; x.beginPath(); x.roundRect(110,y,860,h,40); x.fill(); if(!i){ x.strokeStyle='#C47E4A'; x.lineWidth=14; x.stroke(); }
        x.fillStyle='#fff'; x.textAlign='right'; x.font=K(i?80:104); x.fillText(ar(i+1),920,y+h/2+32); x.font=K(58); x.fillText('مدينة '+c.name,820,y+h/2+22); x.textAlign='left'; x.font=K(66); x.fillText(ar(Math.round(E.cityAvg(c))),160,y+h/2+24); x.textAlign='center'; });
      const c0=E.city(0); if(c0.woty!=null){ x.fillStyle='#fff'; x.beginPath(); x.roundRect(110,1530,860,150,36); x.fill(); x.strokeStyle='#C47E4A'; x.lineWidth=8; x.stroke(); x.fillStyle=mu; x.font=B(36); x.fillText(E.T('woty')+' في '+c0.name,W/2,1590); x.fillStyle='#3A3A3A'; x.font=K(60); x.fillText('حي '+ar(E.st(c0.woty).hay),W/2,1655); }
      txt='🏙️ ترتيب المدن — الأسبوع '+ar(Math.floor(E.today()/7)+1)+'\n'+cs.map((c,i)=>ar(i+1)+'. مدينة '+c.name+' — '+ar(Math.round(E.cityAvg(c)))).join('\n')+'\nكل دينار من حلقتك يبني حيّك 💪'; }
    if(kind==='woty'){ x.font=K(100); x.fillText(E.T('woty'),W/2,650); S0.cities.forEach((c,i)=>{ const y=760+i*300; x.fillStyle='#fff'; x.beginPath(); x.roundRect(110,y,860,250,40); x.fill(); x.strokeStyle=c.color; x.lineWidth=10; x.stroke();
      x.fillStyle=mu; x.font=B(40); x.fillText('مدينة '+c.name,W/2,y+80); x.fillStyle='#3A3A3A'; x.font=K(84); x.fillText(c.woty!=null?'حي '+ar(E.st(c.woty).hay):'يُعلن مساء السبت',W/2,y+185); });
      txt='👑 '+E.T('woty')+'\n'+S0.cities.map(c=>'مدينة '+c.name+': '+(c.woty!=null?'حي '+ar(E.st(c.woty).hay):'—')).join('\n')+'\nأكثر حي تطوّراً هذا الأسبوع — والأسبوع الجديد مفتوح للجميع'; }
    if(kind==='amin'){ const c=S0.cities.find(c=>c.amin!=null)||S0.cities[0]; x.font=K(92); x.fillText(E.T('amin')+' الجديد',W/2,650); x.fillStyle=c.color; x.beginPath(); x.roundRect(110,760,860,560,50); x.fill(); x.fillStyle='#fff'; x.font=B(48); x.fillText('مدينة '+c.name,W/2,880); x.font=K(150); x.fillText(c.amin!=null?'حي '+ar(E.st(c.amin).hay):'—',W/2,1110); x.font=B(40); x.fillText('🔑 يتسلّم مفتاح المدينة في حلقة الاثنين',W/2,1240);
      txt='🔑 '+E.T('amin')+' الجديد لمدينة '+c.name+': '+(c.amin!=null?'حي '+ar(E.st(c.amin).hay):'—')+'\nمبروك — والأمانة تُؤدّى ثم تُسلَّم'; }
    if(kind==='himma'){ x.font=K(130); x.fillText(E.T('himma'),W/2,820); x.fillStyle='#C47E4A'; x.font=K(260); x.fillText('×٣',W/2,1130); x.fillStyle=mu; x.font=B(46); ['دنانير الحضور والتسميع ثلاثة أضعاف','اطلبه قبل يومين · الأحد إلى الأربعاء','مرتان فقط طوال المسابقة'].forEach((l,i)=>x.fillText(l,W/2,1300+i*80));
      txt='⭐ '+E.T('himma')+' ×٣\nاختر يوم تحفيظ واطلبه قبل يومين من حسابك — يومها الحضور والتسميع ثلاثة أضعاف. مرتان فقط!'; }
    if(kind==='wake'){ const c=S0.cities.find(c=>c.woke)||S0.cities[0]; x.font=K(110); x.fillText('🌅 استيقظت',W/2,700); x.fillStyle=c.color; x.font=K(130); x.fillText('مدينة '+c.name,W/2,880); x.fillStyle=mu; x.font=B(46); x.fillText('نصف أحيائها بلغت «حي عامر»',W/2,1000); x.fillText('صار لها صندوق، وأول انتخاب لأمينها',W/2,1080);
      txt='🌅 استيقظت مدينة '+c.name+'!\nنصف أحيائها بلغت حي عامر — والباقون يلحقون 💪'; }
    x.fillStyle=mu; x.font=B(34); x.fillText('مسابقة '+E.T('comp')+' · حلقات المرحلة المتوسطة',W/2,H-90); return txt; };
  let t=draw(); const out=[c.toDataURL('image/png'),t];
  im.onload=()=>{ x.fillStyle=dark?'#3A3A3A':'#F4EDE3'; x.fillRect(0,0,W,H); draw(); const el=$('#mImg'); if(el) el.src=c.toDataURL('image/png'); };
  return out;
}

// ---------- السجل ----------
function log(m){
  m.innerHTML='<h2>سجل الإجراءات</h2><p class="muted" style="margin-top:0">كل تغيير بالاسم والتاريخ — لا يُحذف.</p><div class="scroll"><table><thead><tr><th>الوقت</th><th>من</th><th>الإجراء</th></tr></thead><tbody>'+
   (S().log.length?S().log.map(l=>'<tr><td>'+E.dateLabel(E.dayOf(l.t))+' '+E.clock(l.t)+'</td><td>'+esc(l.who)+'</td><td>'+esc(l.txt)+'</td></tr>').join(''):'<tr><td colspan="3" class="muted">لا إجراءات بعد</td></tr>')+'</tbody></table></div>'+
   '<h3 class="k" style="font-size:22px">سجل الرصيد اليدوي</h3><div class="scroll"><table><thead><tr><th>الوقت</th><th>الحي</th><th class="num">المبلغ</th><th>السبب</th><th>من</th></tr></thead><tbody>'+(S().manual.length?S().manual.slice(0,100).map(r=>'<tr><td>'+E.dateLabel(E.dayOf(r.t))+'</td><td>'+ar(E.st(r.sid).hay)+'</td><td class="num">'+(r.v>0?'+':'')+ar(r.v)+'</td><td>'+esc(r.why)+'</td><td>'+esc(r.by)+'</td></tr>').join(''):'<tr><td colspan="5" class="muted">لا عمليات</td></tr>')+'</tbody></table></div>';
}
})();
