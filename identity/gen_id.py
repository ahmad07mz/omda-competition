import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mark3 import mark, P, VW, VH
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'design','project')+'/'
CU="#C47E4A"; CH="#3A3A3A"; GR="#2F6B57"; SA="#F4EDE3"; WH="#FFFFFF"; MU="#5A5148"; LN="#D8CCBC"; DK="#9C5A2B"; BL="#2E5A7A"; RD="#B3412E"
KUFI="font-family: 'Reem Kufi', sans-serif; font-weight: 700"
def board(title,w,h,body,bg=WH,pad="48px 56px"):
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@500;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
p,h1,h2,h3{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="width: {w}px; height: {h}px; box-sizing: border-box; background: {bg}; padding: {pad}; display: flex; flex-direction: column; gap: 24px; font-family: 'IBM Plex Sans Arabic', sans-serif; color: {CH}; overflow: hidden">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
def h1(t,sub=None,c=CH):
    s=f'<h1 style="{KUFI}; font-size: 40px; color: {c}">{t}</h1>'
    if sub: s=f'<div style="display:flex;flex-direction:column;gap:6px">{s}<p style="font-size: 16px; color: {MU if c==CH else c}">{sub}</p></div>'
    return s
def word(px,c=CH): return f'<p style="{KUFI}; font-size: {px}px; color: {c}; line-height: 1">العمدة</p>'
def vlock(w,cu=CU,ch=CH,label=None):
    return f'<div style="display:flex;flex-direction:column;align-items:center;gap:{int(w*0.06)}px">{mark("",w,cu,ch,label=label)}{word(int(w*0.4),ch)}</div>'
def hlock(w,cu=CU,ch=CH):
    return f'<div style="display:flex;flex-direction:row;align-items:center;gap:{int(w*0.18)}px">{mark("",w,cu,ch)}{word(int(w*0.62),ch)}</div>'
def card(inner,bg=WH,border=True,pad="22px",extra=""):
    b=f"border: 1px solid {LN};" if border else ""
    return f'<div style="background:{bg};{b} border-radius: 16px; padding: {pad}; display:flex; flex-direction:column; gap:12px; {extra}">{inner}</div>'
def cap(t,c=MU,s=14): return f'<p style="font-size:{s}px;color:{c};line-height:1.5">{t}</p>'
def lab(t,s=17,c=CH): return f'<p style="font-size:{s}px;font-weight:600;color:{c}">{t}</p>'

# ---------------- icons (24 grid, stroke) ----------------
I={
'dinar':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9.5v5"/>',
'points':'<path d="M4 17c0-6.5 3.6-10 8-10s8 3.5 8 10z"/><path d="M5 13.5h14M6.5 10.5h11"/>',
'attend':'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M8 3v4M16 3v4"/><path d="M8.5 14.5l2.3 2.2 4.7-4.7"/>',
'quran':'<path d="M3 6.5c3-1.4 6-1.2 9 1 3-2.2 6-2.4 9-1V19c-3-1.4-6-1.2-9 1-3-2.2-6-2.4-9-1z"/><path d="M12 7.5V20"/>',
'word':'<path d="M4 5h16v11H10l-4 3.5V16H4z"/><path d="M10 9.2c.3-1.2 1.2-1.7 2.2-1.7 1.3 0 2.1.8 2.1 1.8 0 1.5-2.1 1.6-2.1 3"/><path d="M12.2 14.2v.1"/>',
'builder':'<path d="M3.5 16.5h17"/><path d="M5.5 16.5c0-4.6 2.9-7.5 6.5-7.5s6.5 2.9 6.5 7.5"/><path d="M10 9.3V6.5h4v2.8"/><path d="M5 19.5h14"/>',
'move':'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
'house':'<path d="M4 11l8-6.5 8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
'shop':'<path d="M4 9l1.5-4.5h13L20 9"/><path d="M4 9c0 1.5 1.3 2.5 2.7 2.5S9.3 10.5 9.3 9c0 1.5 1.3 2.5 2.7 2.5s2.7-1 2.7-2.5c0 1.5 1.3 2.5 2.6 2.5S20 10.5 20 9"/><path d="M5.5 11.5V20h13v-8.5M10 20v-4.5h4V20"/>',
'farm':'<path d="M12 21V8"/><path d="M12 12c-3 0-4.5-2-4.5-4.5 3 0 4.5 2 4.5 4.5zM12 12c3 0 4.5-2 4.5-4.5-3 0-4.5 2-4.5 4.5zM12 16.5c-3 0-4.5-2-4.5-4.5 3 0 4.5 2 4.5 4.5zM12 16.5c3 0 4.5-2 4.5-4.5-3 0-4.5 2-4.5 4.5z"/><path d="M12 8V4"/>',
'factory':'<path d="M3.5 20V10l5 3V10l5 3V5h3v15z"/><path d="M3.5 20h17V12"/><path d="M7 16.5h2M11.5 16.5h2"/>',
'mosque':'<path d="M6 20v-6.5c0-3.3 2.7-5.5 6-6.5 3.3 1 6 3.2 6 6.5V20z"/><path d="M12 7V4.5"/><path d="M3.5 20V9.5M3 9.5h1.2M20.5 20V9.5M20 9.5h1.2"/><path d="M2.5 20h19"/><path d="M10.5 20v-3.5a1.5 1.5 0 013 0V20"/>',
'school':'<path d="M4 20V10l8-4 8 4v10z"/><path d="M12 6V2.5l3 1.2-3 1.1"/><path d="M8 13h2M14 13h2M10.5 20v-3.5h3V20"/>',
'plane':'<path d="M21 11.5l-7-1.5L10 3.5H8.5l1.8 6.5-4.6-1L4 7H3l1 5-1 5h1l1.7-2 4.6-1-1.8 6.5H10l4-6.5 7-1.5z"/>',
'ballot':'<path d="M4 12h16v8H4z"/><path d="M8.5 12V4h7v8"/><path d="M10.5 7.5l1.2 1.2 2.3-2.3"/><path d="M9 15.5h6"/>',
'cane':'<path d="M14 21V8.5C14 5.5 12.6 4 10.5 4S7 5.5 7 7.5"/>',
'city':'<path d="M3 20h18"/><path d="M4.5 20V11h4v9M8.5 20V5h6v15M14.5 20v-7h5v7"/><path d="M10.5 8.5h2M10.5 12h2M10.5 15.5h2"/>',
'bell':'<path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
'clock':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
'speed':'<path d="M13.5 3L5 13.5h6l-1 7.5L19 10.5h-6z"/>',
'twobuild':'<path d="M2 14h9.5M3.3 14c0-3 1.7-5 3.5-5s3.5 2 3.5 5"/><path d="M12.5 17.5H22M13.8 17.5c0-3 1.7-5 3.5-5s3.5 2 3.5 5"/>',
'himma':'<path d="M12 3.5l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z"/>',
'deed':'<path d="M7 3.5h10.5V17a3 3 0 01-3 3.5H6a2.5 2.5 0 01-2.5-2.5V17H14"/><path d="M7 3.5A2.5 2.5 0 004.5 6v.5H7M10 8h5M10 11.5h5"/>',
'key':'<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2.5"/>',
'user':'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
'trophy':'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 5.5H5c0 2.8 1.3 4.5 3.4 4.8M16 5.5h3c0 2.8-1.3 4.5-3.4 4.8"/><path d="M12 13v4M8.5 20.5h7M9.5 20.5c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5"/>',
'grid':'<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
}
def ic(n,s=24,c=CH,sw=1.8):
    return f'<svg aria-hidden="true" viewBox="0 0 24 24" width="{s}" height="{s}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{I[n]}</svg>'

# ---------------- level badge (turban wraps) ----------------
def badge(n,size=110,uid="b",ring=CH,fill=SA,cu=CU,dome=WH):
    top=28; base=78; hgt=base-top
    stripes=''.join(f'<rect x="18" y="{base-(i+1)*hgt/(n+1)-3:.1f}" width="84" height="6" fill="{cu}"/>' for i in range(n))
    return (f'<svg aria-hidden="true" viewBox="0 0 120 120" width="{size}" height="{size}">'
      f'<circle cx="60" cy="60" r="55" fill="{fill}" stroke="{ring}" stroke-width="5"/>'
      f'<clipPath id="{uid}{n}"><path d="M24 {base}c0-30 16-50 36-50s36 20 36 50z"/></clipPath>'
      f'<path d="M24 {base}c0-30 16-50 36-50s36 20 36 50z" fill="{dome}" stroke="{ring}" stroke-width="3"/>'
      f'<g clip-path="url(#{uid}{n})">{stripes}</g>'
      f'<text x="60" y="102" text-anchor="middle" font-family="Reem Kufi" font-weight="700" font-size="20" fill="{ring}">{"١٢٣٤٥٦٧"[n-1]}</text></svg>')

boards={}
# ===== 1. Lockups =====
def tile(inner,title,note,bg=WH,border=True,h=300,tc=CH):
    b=f"border:1px solid {LN};" if border else ""
    return (f'<div style="display:flex;flex-direction:column;gap:10px">'
            f'<div style="height:{h}px;background:{bg};{b}border-radius:18px;display:flex;align-items:center;justify-content:center;position:relative">{inner}</div>'
            f'{lab(title,16)}{cap(note,s=13)}</div>')
cs=(f'<div style="position:relative;padding:34px;border:2px dashed {CU};border-radius:6px">'
    f'<div style="outline:1px solid {LN}">{vlock(76)}</div>'
    f'<span style="position:absolute;top:6px;right:8px;font-size:12px;color:{DK};font-weight:600">س</span>'
    f'<span style="position:absolute;bottom:6px;left:8px;font-size:12px;color:{DK};font-weight:600">س</span></div>')
mins=(f'<div style="display:flex;flex-direction:column;align-items:center;gap:16px">'
      f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{vlock(64)}<span style="font-size:12px;color:{MU}">٢٢ مم / ٦٤ بكسل</span></div>'
      f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{mark("",28)}<span style="font-size:12px;color:{MU}">الرمز ١٦ بكسل</span></div></div>')
def dont(inner,t):
    return (f'<div style="display:flex;flex-direction:column;gap:8px"><div style="height:150px;border:1px solid {LN};border-radius:14px;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden">{inner}'
            f'<svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" style="position:absolute;top:8px;left:8px"><circle cx="12" cy="12" r="11" fill="{RD}"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg></div>{cap(t,s=13)}</div>')
dn=''.join([
 dont(f'<div style="transform:scaleX(1.6)">{mark("",70)}</div>','لا تمطّه ولا تضغطه'),
 dont(mark("",70,GR,GR),'لا تغيّر ألوانه — الأخضر للقرآن وحده'),
 dont(f'<div style="filter:drop-shadow(4px 6px 3px rgba(0,0,0,.45))">{mark("",70)}</div>','لا ظلال ولا تدرّجات'),
 dont(f'<div style="display:flex;align-items:center;gap:10px">{word(34)}{mark("",56)}</div>','لا تقدّم الكلمة على الرمز في السطر'),
 dont(f'<div style="display:flex;flex-direction:column;align-items:center;gap:0">{mark("",70)}<p style="font-family:serif;font-size:30px;font-weight:700;line-height:1">العمدة</p></div>','لا تكتب الاسم بخط آخر'),
])
body=(h1("نظام الشعار","كل صيغ الشعار ومتى تُستعمل — الرمز والمسافات كما رسمتها، والكلمة بخط ريم كوفي")+
 f'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px">'
 +tile(vlock(150),"الصيغة الرئيسية","الرمز فوق الكلمة. للصك والشهادة وشاشة الدخول والمطبوعات")
 +tile(hlock(92),"الصيغة الأفقية","للترويسة في الموقع وأعلى المنشورات والبنر العريض")
 +tile(mark("",150),"الرمز وحده","حين يكون الاسم مكتوباً قريباً: أيقونة الموقع وختم الصك والوسام")
 +tile(f'<div style="width:170px;height:170px;border-radius:40px;background:{SA};border:1px solid {LN};display:flex;align-items:center;justify-content:center">{mark("",112)}</div>',"أيقونة التطبيق","خلفية رملية وزوايا دائرية — تُضاف للشاشة الرئيسية في الجوال")
 +tile(vlock(140,CU,WH),"على الفحمي","البشت والعصا أبيض، والعمامة نحاسية — للمنشورات الداكنة",bg=CH,border=False)
 +tile(vlock(140,WH,WH),"أبيض كامل","فوق صور المدينة أو لون المدينة",bg=CU,border=False)
 +tile(vlock(140,CH,CH),"فحمي كامل","للطباعة بلون واحد والختم والتصوير",bg=SA)
 +tile(f'<div style="display:flex;align-items:center;gap:26px">{cs}{mins}</div>',"المسافة الآمنة وأصغر حجم","س = عرض العمامة ÷ ٤ حول الشعار من كل جهة",h=300)
 +'</div>'
 +f'<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px">{dn}</div>')
boards['Lockups']=("نظام الشعار",1500,1150,board("نظام الشعار",1500,1150,body))

# ===== 2. Type & voice =====
scale=[("عنوان الصفحة","Reem Kufi 700 · 44","حيّ رقم ١٠٣",44,True),("عنوان القسم","Reem Kufi 700 · 30","مباني المستوى الثالث",30,True),("عنوان البطاقة","Reem Kufi 500 · 22","المخبز",22,"m"),
       ("نص أساسي","IBM Plex Sans Arabic 400 · 17","يكتمل بناء المخبز بعد ٣ ساعات، ويعطيك ٤ دنانير كل يوم.",17,False),
       ("نص ثانوي","IBM Plex Sans Arabic 500 · 14","آخر تحديث: الأحد ٦ ديسمبر",14,False),("الأرقام البارزة","Reem Kufi 700 · 56","٣٤٥",56,True)]
rows=''
for n,spec,ex,sz,k in scale:
    ff=KUFI if k is True else ("font-family:'Reem Kufi',sans-serif;font-weight:500" if k=="m" else "font-weight:400")
    rows+=(f'<div style="display:grid;grid-template-columns:170px 260px 1fr;gap:18px;align-items:baseline;padding:12px 0;border-bottom:1px solid {LN}">'
           f'{lab(n,15)}<p style="font-size:13px;color:{MU};direction:ltr;text-align:right">{spec}</p><p style="{ff};font-size:{sz}px;line-height:1.3">{ex}</p></div>')
lex=[("العمدة","لا «طالب» ولا «مستخدم»"),("حيّك","لا «حسابك» ولا «ملفك»"),("الدينار","عملة اللعبة — لا «نقاط» ولا «فلوس»"),("نقاط المستوى","ترفع الحي ولا تُصرف"),("أمين المدينة","لا «رئيس» ولا «قائد»"),("الصك","ورقة الدخول المطبوعة"),("إخوانك","لا «منافسيك»")]
lx=''.join(f'<div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid {LN}"><span style="{KUFI};font-size:19px">{a}</span><span style="font-size:14px;color:{MU}">{b}</span></div>' for a,b in lex)
voice=[("حيّك صار عامراً — وصلك البنّاء الثالث","مبروك! تمت ترقية المستوى بنجاح"),("فاتك دينار الحضور اليوم، وبكرة فرصتك","تم خصم النقاط بسبب الغياب"),("أُضيف لك ٥ دنانير: ختمت سورة الملك","عملية ناجحة: +5")]
vc=''.join(f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div style="background:#EAF2EE;border-radius:12px;padding:12px 14px;font-size:15px">✓ {a}</div><div style="background:#F6E7E3;border-radius:12px;padding:12px 14px;font-size:15px;color:{MU}">✕ {b}</div></div>' for a,b in voice)
body=(h1("الخطوط ونبرة الكلام","خطّان فقط: ريم كوفي للاسم والعناوين والأرقام البارزة، وآي بي إم بلكس عربي لكل نص يُقرأ")+
 f'<div style="display:grid;grid-template-columns:1.35fr 1fr;gap:40px">'
 f'<div style="display:flex;flex-direction:column">{rows}'
 f'<div style="margin-top:18px;display:flex;flex-direction:column;gap:8px">{lab("الأرقام")}{cap("أرقام عربية مشرقية (١٢٣) في كل ما يقرؤه العمدة: الرصيد والمستوى والمنشورات والصك. والأرقام الإنجليزية (123) فقط في اسم الدخول وكلمة المرور لأنها تُكتب بلوحة المفاتيح.",s=15)}</div></div>'
 f'<div style="display:flex;flex-direction:column;gap:22px">'
 f'<div>{lab("قاموس المسابقة")}{lx}</div>'
 f'<div style="display:flex;flex-direction:column;gap:10px">{lab("نبرة الكلام: أخ كبير يشجّع، لا نظام يحاسب")}{vc}</div>'
 f'</div></div>')
boards['Type']=("الخطوط ونبرة الكلام",1500,740,board("الخطوط ونبرة الكلام",1500,740,body))

# ===== 3. Icons =====
groups=[("الكسب والقرآن",[('attend','الحضور'),('quran','التسميع',GR),('word','تحدي الكلمة',GR),('dinar','الدينار',CU),('points','نقاط المستوى',CU)]),
        ("البناء",[('builder','البنّاء'),('move','نقل مبنى'),('grid','أرض الحي'),('house','بيت'),('shop','دكان'),('farm','مزرعة'),('factory','مصنع'),('mosque','جامع الحي'),('school','مدرسة'),('plane','المطار')]),
        ("المدينة والأمانة",[('city','المدينة'),('cane','أمين المدينة',CU),('ballot','الانتخابات'),('key','مفتاح المدينة',CU),('trophy','الترتيب')]),
        ("المساعدات",[('speed','التسريع'),('twobuild','البنّاء الإضافي'),('himma','يوم الهمّة',CU)]),
        ("الحساب",[('user','حسابي'),('deed','الصك'),('bell','الإشعارات'),('clock','وقت اللعب')])]
gh=''
for g,items in groups:
    cells=''.join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:112px"><div style="width:76px;height:76px;border-radius:20px;background:{SA};display:flex;align-items:center;justify-content:center">{ic(t[0],40,t[2] if len(t)>2 else CH)}</div><span style="font-size:14px;text-align:center">{t[1]}</span></div>' for t in items)
    gh+=f'<div style="display:flex;flex-direction:column;gap:12px">{lab(g,16,DK)}<div style="display:flex;flex-wrap:wrap;gap:14px 8px">{cells}</div></div>'
body=(h1("الأيقونات","خط واحد بسماكة ١٫٨ وزوايا مستديرة مثل حواف الشعار. فحمي للأشياء، نحاسي لما يُكسب ويُفتخر به، أخضر لما يخص القرآن")+
 f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px 40px">{gh}'
 f'<div style="display:flex;flex-direction:column;gap:10px">{lab("الأحجام",16,DK)}<div style="display:flex;align-items:flex-end;gap:22px">'+''.join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{ic("dinar",s,CU)}<span style="font-size:12px;color:{MU}">{a}</span></div>' for s,a in [(16,"١٦"),(24,"٢٤"),(32,"٣٢"),(48,"٤٨")])+'</div></div></div>')
boards['Icons']=("الأيقونات",1500,780,board("الأيقونات",1500,780,body))

# ===== 4. Badges =====
LV=["أرض خلاء","حي ناشئ","حي عامر","حي مكتمل الخدمات","حي نموذجي","حي متميّز","حي العمدة"]
LP=["٠","٤٠","١٣٠","٢٨٠","٤٣٠","٥٦٠","٧٢٠"]
lv=''.join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center">{badge(i+1,118,"lv",CH if i<6 else CU,SA if i<6 else CH,CU if i<6 else WH,WH if i<6 else CU)}<span style="{KUFI};font-size:18px">{LV[i]}</span><span style="font-size:13px;color:{MU}">من {LP[i]} نقطة</span></div>' for i in range(7))
def tbadge(inner,bg,ring,name,who,fg=WH):
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">'
            f'<div style="width:150px;height:150px;border-radius:50%;background:{bg};border:6px solid {ring};box-sizing:border-box;display:flex;align-items:center;justify-content:center">{inner}</div>'
            f'<span style="{KUFI};font-size:22px">{name}</span>{cap(who,s=13)}</div>')
tb=(tbadge(mark("",78,CU,WH),CH,CU,"عمدة الأسبوع","إطار نحاسي حول حسابه أسبوعاً كاملاً")
   +tbadge(ic('city',70,WH,1.6),GR,CU,"مدينة الأسبوع","بلون المدينة الفائزة وإطار نحاسي")
   +tbadge(ic('cane',78,CU,2),SA,CH,"أمين المدينة","العصا: تظهر بجوار اسمه مدة أمانته فقط")
   +tbadge(ic('key',74,CH,1.8),CU,CH,"مفتاح المدينة","يسلّمه الأمين علناً لمن بعده")
   +tbadge(ic('trophy',72,CU,1.7),WH,CU,"أفضل خمسة","في الإعلان الأسبوعي لكل مدينة"))
body=(h1("المستويات والألقاب","وسام المستوى عمامة تُلفّ: كل مستوى لفّة نحاسية جديدة، حتى «حي العمدة» فتصير العمامة كلها نحاسية")+
 f'<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:12px">{lv}</div>'
 +f'<div style="height:1px;background:{LN}"></div>'
 +f'<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px">{tb}</div>'
 +cap("الألقاب الأسبوعية تُمنح مساء السبت وتُرفع بعد أسبوع، أما وسام المستوى فلا ينزل أبداً — مثل مبدأ «لا يُهدم حي».",s=15))
boards['Badges']=("المستويات والألقاب",1500,690,board("المستويات والألقاب",1500,690,body))

# ===== 5. UI components =====
def btn(t,bg,fg=WH,border=None,icon=None,op=1):
    b=f"border:2px solid {border};" if border else "border:none;"
    i=ic(icon,22,fg,2) if icon else ''
    return f'<button style="height:54px;padding:0 26px;border-radius:14px;{b}background:{bg};color:{fg};font-family:inherit;font-size:18px;font-weight:600;display:inline-flex;align-items:center;gap:10px;opacity:{op}">{i}{t}</button>'
def chip(icon,val,label,c):
    return f'<div style="display:inline-flex;align-items:center;gap:10px;background:{WH};border:1px solid {LN};border-radius:999px;padding:8px 16px 8px 12px">{ic(icon,26,c,2)}<span style="{KUFI};font-size:24px">{val}</span><span style="font-size:13px;color:{MU}">{label}</span></div>'
def tracker(done,big=False):
    d=["الأحد","الاثنين","الثلاثاء","الأربعاء"]
    return '<div style="display:flex;gap:8px">'+''.join(f'<div style="flex:1;display:flex;flex-direction:column;gap:6px;align-items:center"><div style="width:100%;height:14px;border-radius:7px;background:{CU if i<done else "#E9DFD2"}"></div><span style="font-size:12px;color:{MU}">{d[i]}</span></div>' for i in range(4))+'</div>'
popup=(f'<div style="position:relative;width:340px">'
  f'<div style="position:absolute;inset:16px -10px -16px 10px;background:{WH};border:1px solid {LN};border-radius:20px"></div>'
  f'<div style="position:absolute;inset:8px -5px -8px 5px;background:{WH};border:1px solid {LN};border-radius:20px"></div>'
  f'<div style="position:relative;background:{WH};border:1px solid {LN};border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center">'
  f'<span style="font-size:12px;color:{MU};align-self:flex-start">١ من ٣</span>{ic("dinar",44,CU,1.8)}'
  f'<p style="{KUFI};font-size:34px;color:{DK}">+٥ دنانير</p><p style="font-size:15px">من معلمك: ختمت سورة الملك</p>'
  f'<button style="height:46px;width:100%;border:none;border-radius:12px;background:{CH};color:{WH};font-family:inherit;font-size:16px;font-weight:600">تم — التالي</button></div></div>')
bcard=(f'<div style="width:240px;background:{WH};border:1px solid {LN};border-radius:18px;overflow:hidden">'
  f'<div style="height:110px;background:{SA};display:flex;align-items:center;justify-content:center">{ic("shop",64,CH,1.4)}</div>'
  f'<div style="padding:14px 16px;display:flex;flex-direction:column;gap:8px"><p style="font-family:\'Reem Kufi\',sans-serif;font-weight:500;font-size:22px">المخبز</p>'
  f'<div style="display:flex;justify-content:space-between;font-size:14px"><span style="display:flex;gap:6px;align-items:center">{ic("dinar",18,CU,2)} ٦٠ ديناراً</span><span style="display:flex;gap:6px;align-items:center">{ic("clock",18,CH,2)} ٣ ساعات</span></div>'
  f'<p style="font-size:13px;color:{MU}">يعطيك ٤ دنانير يومياً</p>'
  f'<button style="height:42px;border:none;border-radius:12px;background:{CU};color:{WH};font-family:inherit;font-size:16px;font-weight:600">ابنِ</button></div></div>')
def lrow(r,hay,lvl,val,me=False,wk=False):
    bd=f"border:3px solid {CU};" if wk else f"border:1px solid {LN};"
    return (f'<div style="display:flex;align-items:center;gap:12px;background:{SA if me else WH};{bd}border-radius:14px;padding:8px 14px">'
            f'<span style="{KUFI};font-size:22px;width:28px;color:{DK}">{r}</span>{badge(lvl,44,"lr"+str(r),CH,SA,CU)}'
            f'<span style="flex:1;font-size:16px;font-weight:600">{hay}</span>'
            +(f'<span style="font-size:12px;background:{CU};color:{WH};border-radius:999px;padding:3px 10px">عمدة الأسبوع</span>' if wk else '')
            +f'<span style="{KUFI};font-size:20px">{val}</span></div>')
lb=lrow("١","حي ١٠٧",4,"٣١٢",wk=True)+lrow("٢","حي ١٠٣ — حيّك",3,"٢٨٨",me=True)+lrow("٣","حي ١١٢",3,"٢٤٠")
body=(h1("عناصر الواجهة","المكوّنات التي يُبنى منها الموقع — زوايا ١٤ بكسل، بلا ظلال، والنحاسي يُحفظ للفعل المهم")+
 f'<div style="display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:34px">'
 f'<div style="display:flex;flex-direction:column;gap:16px">{lab("الأزرار",16,DK)}'
 f'<div style="display:flex;flex-wrap:wrap;gap:12px">{btn("ابنِ الآن",CU,icon="builder")}{btn("ادخل حيّي",CH)}{btn("أجب التحدي",GR,icon="word")}{btn("رجوع",WH,CH,LN)}{btn("مقفل",CH,op=.3,icon="clock")}</div>'
 f'<div style="display:flex;flex-wrap:wrap;gap:12px">{btn("انتقل للمدينة",CH,CU,CU,"cane")}{btn("شاهد المدينة",WH,CH,LN,"city")}</div>'
 f'{cap("زر الأمين بعصا نحاسية للإدارة، وزر المدينة لغيره للمشاهدة فقط",s=13)}'
 f'{lab("الرصيد",16,DK)}<div style="display:flex;flex-wrap:wrap;gap:10px">{chip("dinar","٣٤٥","دينار",CU)}{chip("points","١٨٠","نقطة مستوى",CU)}</div>'
 f'{lab("أيام التحفيظ — خطوط الشال الأربعة",16,DK)}{tracker(3)}'
 f'{lab("ألوان الحالة",16,DK)}<div style="display:flex;gap:10px;font-size:13px">'
 f'<span style="background:#EAF2EE;color:{GR};border-radius:999px;padding:5px 12px;font-weight:600">تمّ</span><span style="background:#F8EDE3;color:{DK};border-radius:999px;padding:5px 12px;font-weight:600">قيد البناء</span><span style="background:#F6E7E3;color:{RD};border-radius:999px;padding:5px 12px;font-weight:600">موقوف</span><span style="background:#EEEDEB;color:{MU};border-radius:999px;padding:5px 12px;font-weight:600">مقفل</span></div></div>'
 f'<div style="display:flex;flex-direction:column;gap:16px">{lab("بطاقة المبنى",16,DK)}{bcard}</div>'
 f'<div style="display:flex;flex-direction:column;gap:16px">{lab("إشعار الرصيد اليدوي — طابور بلا تداخل",16,DK)}{popup}<div style="height:12px"></div>{lab("صف الترتيب",16,DK)}<div style="display:flex;flex-direction:column;gap:8px">{lb}</div></div>'
 f'</div>')
boards['UI']=("عناصر الواجهة",1500,780,board("عناصر الواجهة",1500,780,body))

# ===== 6. Screens =====
def nav(active):
    items=[("grid","حيّي"),("city","المدينة"),("word","التحدي"),("trophy","الترتيب"),("user","حسابي")]
    return (f'<div style="margin-top:auto;display:flex;justify-content:space-around;background:{WH};border-top:1px solid {LN};padding:10px 6px 18px">'
      +''.join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:{CU if n==active else MU};font-weight:{600 if n==active else 400}">{ic(i,24,CU if n==active else MU,2)}{n}</div>' for i,n in items)+'</div>')
def phone(inner,bg=SA): return f'<div style="width:390px;height:844px;border-radius:36px;overflow:hidden;background:{bg};border:1px solid {LN};display:flex;flex-direction:column;flex:none">{inner}</div>'
def topbar(t,sub):
    return (f'<div style="display:flex;align-items:center;gap:12px;padding:44px 20px 12px">{mark("",40)}'
            f'<div style="flex:1"><p style="{KUFI};font-size:24px;line-height:1.1">{t}</p><p style="font-size:12px;color:{MU}">{sub}</p></div>'
            f'<div style="position:relative">{ic("bell",26,CH,1.8)}<span style="position:absolute;top:-4px;left:-6px;background:{CU};color:{WH};font-size:10px;border-radius:999px;padding:1px 5px">٢</span></div></div>')
# land grid
cellsz=38; gcols=8
bld={(1,1):'house',(1,2):'house',(2,5):'shop',(3,3):'mosque',(5,1):'farm',(5,2):'farm',(6,6):'factory',(2,1):'house',(4,6):'school'}
gcells=''
for r in range(gcols):
    for c in range(gcols):
        k=(r,c)
        if k in bld: inner=f'<div style="width:{cellsz}px;height:{cellsz}px;background:{WH};border-radius:8px;display:flex;align-items:center;justify-content:center">{ic(bld[k],24,CH,1.7)}</div>'
        elif k==(4,3): inner=f'<div style="width:{cellsz}px;height:{cellsz}px;background:#F8EDE3;border:2px dashed {CU};box-sizing:border-box;border-radius:8px;display:flex;align-items:center;justify-content:center">{ic("builder",22,CU,1.8)}</div>'
        else: inner=f'<div style="width:{cellsz}px;height:{cellsz}px;background:#E9DFD2;border-radius:8px"></div>'
        gcells+=inner
home=(topbar("حي ١٠٣","مدينة النخيل · حي عامر")+
 f'<div style="padding:0 20px;display:flex;flex-direction:column;gap:14px">'
 f'<div style="display:flex;gap:8px">{chip("dinar","٣٤٥","دينار",CU)}{chip("points","١٨٠","نقطة",CU)}</div>'
 f'<div style="background:{WH};border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;font-size:13px"><span style="font-weight:600">هذا الأسبوع</span><span style="color:{MU}">٣ من ٤ أيام</span></div>{tracker(3)}</div>'
 f'<div style="height:340px;border-radius:18px;border:2px dashed {CU};background:repeating-linear-gradient(135deg,#EFE5D8 0 12px,{SA} 12px 24px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:20px">'f'{ic("grid",40,DK,1.6)}<span style="background:{CU};color:{WH};font-size:13px;font-weight:600;border-radius:999px;padding:5px 14px">يُصمَّم عند بناء الموقع</span>'f'<p style="{KUFI};font-size:20px">مساحة عرض الحي</p><p style="font-size:13px;color:{MU};line-height:1.6">شكل الحي والمدينة ومبانيهما وحركة الناس<br>يُرسم مع مصمم الموقع لا في الهوية</p></div>'
 f'<div style="background:{WH};border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:14px">'
 f'<div style="display:flex;align-items:center;gap:10px">{ic("builder",22,CU,2)}<span style="flex:1">البنّاء ١ يبني <b>المدرسة</b></span><span style="color:{MU}">باقي ٢:١٥</span></div>'
 f'<div style="height:6px;border-radius:3px;background:#E9DFD2"><div style="width:62%;height:6px;border-radius:3px;background:{CU}"></div></div>'
 f'<div style="display:flex;align-items:center;gap:10px">{ic("builder",22,MU,2)}<span style="flex:1;color:{MU}">البنّاء ٢ ينتظرك</span><span style="color:{DK};font-weight:600">ابنِ</span></div></div>'
 f'</div>'+nav("حيّي"))
opts=["سورة الكهف","سورة مريم","سورة طه"]
chal=(topbar("تحدي الكلمة","اليوم · مكافأة ٣ دنانير ونقطة")+
 f'<div style="padding:8px 20px;display:flex;flex-direction:column;gap:16px">'
 f'<div style="background:{GR};border-radius:22px;padding:30px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;color:{WH};text-align:center">{ic("quran",44,WH,1.6)}'
 f'<p style="font-size:15px;opacity:.85">في أي سورة وردت هذه الكلمة؟</p><p style="{KUFI};font-size:46px">الرَّقِيم</p></div>'
 +''.join(f'<button style="height:60px;border-radius:16px;border:{"3px solid "+GR if i==0 else "1px solid "+LN};background:{"#EAF2EE" if i==0 else WH};font-family:inherit;font-size:18px;font-weight:600;color:{CH};display:flex;align-items:center;justify-content:space-between;padding:0 20px">{o}{ic("attend",22,GR,2) if i==0 else ""}</button>' for i,o in enumerate(opts))
 +f'<div style="background:{WH};border-radius:16px;padding:16px;display:flex;align-items:center;gap:12px">{ic("dinar",36,CU,1.8)}<div><p style="{KUFI};font-size:22px;color:{DK}">+٣ دنانير · +١ نقطة</p><p style="font-size:13px;color:{MU}">أحسنت! سؤال جديد غداً</p></div></div>'
 f'</div>'+nav("التحدي"))
def ctab(t,c,on): return f'<span style="flex:1;text-align:center;padding:9px 4px;border-radius:12px;font-size:13px;font-weight:600;background:{c if on else WH};color:{WH if on else CH};border:1px solid {c if on else LN}">{t}</span>'
cityrow=lambda r,n,c,v,w=False: (f'<div style="display:flex;align-items:center;gap:12px;background:{WH};border-radius:14px;padding:12px 14px;{"border:3px solid "+CU if w else ""}"><span style="{KUFI};font-size:22px;color:{DK};width:24px">{r}</span><span style="width:14px;height:36px;border-radius:7px;background:{c}"></span><span style="flex:1;font-weight:600;font-size:15px;white-space:nowrap">{n}</span>'+(f'<span style="font-size:11px;background:{CU};color:{WH};border-radius:999px;padding:3px 8px">مدينة الأسبوع</span>' if w else '')+f'<span style="{KUFI};font-size:20px">{v}</span></div>')
rank=(topbar("الترتيب","الأسبوع السابع · يُحدَّث مساء السبت")+
 f'<div style="padding:4px 20px;display:flex;flex-direction:column;gap:10px">{lab("المدن — بمتوسط المستوى",15)}'
 +cityrow("١","مدينة الرواشن",DK,"٢٤٦",True)+cityrow("٢","مدينة النخيل",GR,"٢٣١")+cityrow("٣","مدينة الساحل",BL,"٢١٨")
 +f'<div style="height:6px"></div>{lab("أفضل الأحياء",15)}<div style="display:flex;gap:6px">{ctab("النخيل",GR,True)}{ctab("الرواشن",DK,False)}{ctab("الساحل",BL,False)}</div>'
 +f'<div style="display:flex;flex-direction:column;gap:8px">{lb}</div></div>'+nav("الترتيب"))
body=(h1("شاشات الموقع","الحي والتحدي والترتيب — نفس الألوان والأيقونات والوسوم")+
 f'<div style="display:flex;gap:40px">{phone(home)}{phone(chal)}{phone(rank)}</div>')
boards['Screens']=("شاشات الموقع",1430,1060,board("شاشات الموقع",1430,1060,body))

# ===== 7. Media stories =====
def story(inner,bg): return f'<div style="width:405px;height:720px;flex:none;border-radius:22px;overflow:hidden;background:{bg};display:flex;flex-direction:column;align-items:center;padding:34px 30px;box-sizing:border-box;gap:18px;text-align:center">{inner}</div>'
def foot(c=MU): return f'<p style="margin-top:auto;font-size:13px;color:{c}">مسابقة العمدة · حلقات المرحلة المتوسطة</p>'
cand=''.join(f'<div style="display:flex;align-items:center;gap:12px;background:{WH};border-radius:14px;padding:12px 16px;width:100%;box-sizing:border-box">{badge(l,48,"st"+h,CH,SA,CU)}<span style="flex:1;text-align:right;{KUFI};font-size:22px">حي {h}</span><span style="font-size:13px;color:{MU}">{w} نقطة عمل</span></div>' for h,l,w in [("١٠٧",4,"٩٤"),("١١٢",3,"٨١"),("١٠٣",3,"٧٨")])
s1=story(f'{hlock(50)}<div style="height:6px"></div>{ic("ballot",64,CU,1.6)}<p style="{KUFI};font-size:40px;line-height:1.2">انتخاب أمين<br>مدينة النخيل</p><p style="font-size:15px;color:{MU}">المرشحون الثلاثة الأكثر عملاً في أحيائهم</p>{cand}<p style="font-size:14px;font-weight:600;background:{CH};color:{WH};border-radius:999px;padding:8px 18px">صوّت من حسابك حتى الخميس</p>{foot()}',SA)
s2=story(f'{hlock(50,CU,WH)}<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">{ic("himma",92,CU,1.5)}<p style="{KUFI};font-size:56px;color:{WH};line-height:1.1">يوم الهمّة</p><p style="{KUFI};font-size:88px;color:{CU};line-height:1">×٣</p><p style="font-size:17px;color:#E9DFD2;line-height:1.7">دنانير الحضور والتسميع ثلاثة أضعاف<br>اطلبه قبل يومين · الأحد إلى الأربعاء<br>مرتان فقط طوال المسابقة</p></div>{foot("#BDB3A6")}',CH)
s3=story(f'{hlock(50)}<p style="{KUFI};font-size:40px">ترتيب المدن</p><p style="font-size:14px;color:{MU}">الأسبوع السابع — بمتوسط مستوى الأحياء</p>'
  +''.join(f'<div style="width:100%;background:{c};color:{WH};border-radius:18px;padding:{p}px 18px;display:flex;align-items:center;gap:14px;box-sizing:border-box{";border:5px solid "+CU if r=="١" else ""}"><span style="{KUFI};font-size:{f}px">{r}</span><span style="flex:1;text-align:right;{KUFI};font-size:22px">{n}</span><span style="{KUFI};font-size:26px">{v}</span></div>' for r,n,c,v,p,f in [("١","مدينة الرواشن",DK,"٢٤٦",22,44),("٢","مدينة النخيل",GR,"٢٣١",16,34),("٣","مدينة الساحل",BL,"٢١٨",16,34)])
  +f'<div style="background:{WH};border-radius:16px;padding:14px;display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;border:3px solid {CU}">{mark("",44)}<div style="text-align:right"><p style="font-size:12px;color:{MU}">عمدة الأسبوع في النخيل</p><p style="{KUFI};font-size:22px">حي ١٠٧</p></div></div>{foot()}',WH)
body=(h1("قوالب الإعلام","قصص ١٠٨٠×١٩٢٠ لمجموعات الواتساب والسناب — الأحياء بأرقامها لا بصور الطلاب")+f'<div style="display:flex;gap:30px">{s1}{s2}{s3}</div>')
boards['Media']=("قوالب الإعلام",1440,920,board("قوالب الإعلام",1440,920,body,bg=WH))

# ===== 8. Certificate =====
cert=(f'<div style="flex:1;border:3px solid {CU};border-radius:6px;padding:8px;display:flex"><div style="flex:1;border:1px solid {CU};border-radius:3px;display:flex;flex-direction:column;align-items:center;padding:34px 70px 30px;gap:12px;text-align:center;position:relative">'
 f'{vlock(96)}'
 f'<p style="{KUFI};font-size:46px;color:{DK};margin-top:8px">شهادة تكريم</p>'
 f'<p style="font-size:19px;line-height:2">يسرّ إدارة الحلقات أن تشهد بأن العمدة</p>'
 f'<p style="{KUFI};font-size:36px;border-bottom:2px dotted {LN};padding:0 60px 4px">عبدالله محمد</p>'
 f'<p style="font-size:19px;line-height:2">عمدة <b>حي ١٠٧</b> في <b>مدينة النخيل</b> قد بلغ مستوى <b style="color:{DK}">«حي العمدة»</b><br>وحاز المركز <b>الأول</b> في مدينته، فبارك الله في حفظه وعمله، وجعله قدوة لإخوانه.</p>'
 f'<div style="margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:flex-end">'
 f'<div style="display:flex;flex-direction:column;gap:6px;width:200px"><div style="border-bottom:1px solid {CH};height:30px"></div><span style="font-size:14px">معلم الحلقة</span></div>'
 f'<div style="width:104px;height:104px;border-radius:50%;border:3px solid {CU};display:flex;align-items:center;justify-content:center">{mark("",58)}</div>'
 f'<div style="display:flex;flex-direction:column;gap:6px;width:200px"><div style="border-bottom:1px solid {CH};height:30px"></div><span style="font-size:14px">المشرف العام</span></div>'
 f'</div></div></div>')
boards['Certificate']=("شهادة التكريم",1123,794,board("شهادة التكريم",1123,794,cert,bg=WH,pad="28px"))

for k,(t,w,h,html) in boards.items():
    open(OUT+k+'.dc.html','w').write(html)
json.dump({k:(t,w,h) for k,(t,w,h,_) in boards.items()},open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sizes.json'),'w'),ensure_ascii=False)
print({k:len(v[3]) for k,v in boards.items()})
