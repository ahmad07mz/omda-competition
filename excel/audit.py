# فحص آلي: هل مباني الإكسل (الحي والمدينة) مطابقة لما في site/data.js؟
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content as C
s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','site','data.js'),encoding='utf8').read()
D=json.loads(s[len('window.OMDA_DATA='):].rstrip().rstrip(';'))
AR='٠١٢٣٤٥٦٧٨٩'
def hours(t):
    t=str(t).translate(str.maketrans(AR,'0123456789'))
    if 'نصف' in t: return .5
    m=re.search(r'(\d+(\.\d+)?)',t); n=float(m.group(1)) if m else (2 if 'ساعتان' in t or 'يومان' in t else 1)
    if 'يوم' in t or 'أيام' in t: return n*24
    if 'دقيق' in t: return n/60
    return n
bad=[]
H={h['n']:h for h in D['hay']}
for r in C.HAY:
    n,cat,p,t,r1,r2,r3,inc,cons,pts,lvl=r[:11]
    if n not in H:
        bad.append(('الحي: غير موجود في الموقع',n)); continue
    h=H[n]; req=[x for x in (r1,r2,r3) if x]
    for k,a,b in [('السعر',p,h['p']),('المدة',hours(t),h['h']),('الدخل',inc,h['inc']),('الاستهلاك',cons,h['cons']),('النقاط',pts,h['pts']),('المستوى',lvl,h['lvl'])]:
        if a!=b: bad.append(('الحي',n,k,a,b))
    if sorted(req)!=sorted(h['req']): bad.append(('الحي',n,'المتطلبات',req,h['req']))
for h in D['hay']:
    if h['n'] not in {r[0] for r in C.HAY}: bad.append(('الموقع فقط (الحي)',h['n']))
CT={c['n']:c for c in D['city']}
ST={'المدينة تستيقظ':1,'مدينة عامرة':2,'مدينة مزدهرة':3,'العاصمة':4}
for r in C.CITY:
    n,p,t,reqs,inc=r[:5]; st=r[7]
    if n not in CT: bad.append(('المدينة: غير موجود في الموقع',n)); continue
    c=CT[n]
    if p!=c['p']: bad.append(('المدينة',n,'السعر',p,c['p']))
    if hours(t)!=c.get('h'): bad.append(('المدينة',n,'المدة',hours(t),c.get('h')))
    if ST.get(st)!=c.get('st'): bad.append(('المدينة',n,'المرحلة',st,c.get('st')))
    rq=[x.strip() for x in re.split(r'\+',reqs) if x.strip() and x.strip()!='—' and 'من الأحياء' not in x]
    if sorted(rq)!=sorted(c['req']): bad.append(('المدينة',n,'المتطلبات',rq,c['req']))
for c in D['city']:
    if c['n'] not in {r[0] for r in C.CITY}: bad.append(('الموقع فقط (المدينة)',c['n']))
print(len(C.HAY),'مبنى حي،',len(C.CITY),'مبنى مدينة — فروقات:',len(bad))
for b in bad: print(' ',b)
