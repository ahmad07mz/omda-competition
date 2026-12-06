# يولّد مفاتيح «design» و«security» في site/data.js من content.py (الإكسل هو المرجع)
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content as C
design = {
 "styles":[{"k":k,"n":n,"opts":[{"k":a,"n":b,"c":c} for (a,b,c) in o]} for (k,n,o) in C.DESIGN_STYLES],
 "themes":[{"k":k,"n":n,"v":v} for (k,n,v) in C.DESIGN_THEMES],
 "bcol":[{"k":k,"n":n,"c":c} for (k,n,c) in C.BUILD_COLORS],
 "deco":[{"k":k,"n":n,"em":em,"p":p,"st":st,"req":rq} for (k,n,em,p,st,rq) in C.CITY_DECO],
 "cap":list(C.DESIGN_CAP), "movePct":C.DESIGN_MOVE_PCT, "req":{"st":C.DESIGN_REQ[0],"b":C.DESIGN_REQ[1]},
 "exp":[{"k":k,"n":n,"p":p,"max":m,"req":r,"st":st,"breq":rb,"why":d} for (k,n,p,m,r,st,rb,d) in C.CITY_EXP],
}
t = C.SEC_TOWERS
security = {"pct":C.SEC_PCT,"detect":C.SEC_DETECT,"min":C.SEC_MIN,
 "routes":[{"k":k,"n":n,"story":st,"fix":[{"k":fk,"n":fn,"p":fp,"d":fd,"req":rq} for (fk,fn,fp,fd,rq) in fx]} for (k,n,st,fx) in C.SEC_ROUTES],
 "towers":{"n":t[0],"p":t[1],"st":t[2],"req":t[3],"pct":t[4]}}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'data.js')
s = open(p, encoding='utf8').read()
pre = 'window.OMDA_DATA='
j = json.loads(s[len(pre):].rstrip().rstrip(';'))
j["design"] = design; j["security"] = security
open(p, 'w', encoding='utf8').write(pre + json.dumps(j, ensure_ascii=False, separators=(',',':')) + ';\n')
print('data.js: design + security updated')
