/* ===== العمدة — محرك رسم ثلاثي الأبعاد (Three.js) بطراز المزرعة السعيدة ===== */
(function(){
const T = THREE;
const R = {};
let renderer, scene, camera, cv, ov, octx, W=0, H=0;
let world=null, ghostG=null, worldKey='', updaters=[], picks=[], bubbles=[];
let sceneSpec={type:'hay',sid:0}, ghost=null, lastT=0, anim=0;
const target=new T.Vector3(4,0,4); let dist=22; const DIR=new T.Vector3(1,1.3,1).normalize(); const FOV=15, FK=28/FOV;
const sun=new T.DirectionalLight(0xfff1d6,1.15), hemi=new T.HemisphereLight(0xdff0ff,0x7a8a50,.55), amb=new T.AmbientLight(0xffffff,.05);
const ray=new T.Raycaster(), ground=new T.Plane(new T.Vector3(0,1,0),0);
const Z=v=>v/32;   // تحويل ارتفاعات الرسم القديمة (بكسل) إلى وحدات

// ---------- خامات إجرائية ----------
const texCache={};
function canvasTex(key,w,h,draw,rep=[1,1]){ if(texCache[key]) return texCache[key]; const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); draw(x,w,h);
  const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(rep[0],rep[1]); t.encoding=T.sRGBEncoding; t.anisotropy=4; texCache[key]=t; return t; }
function noise(x,w,h,n,cols,rmin,rmax){ for(let i=0;i<n;i++){ x.fillStyle=cols[i%cols.length]; x.beginPath(); x.arc(Math.random()*w,Math.random()*h,rmin+Math.random()*(rmax-rmin),0,7); x.fill(); } }
const TX={
  grass:()=>canvasTex('grass',256,256,(x,w,h)=>{ x.fillStyle='#78B946'; x.fillRect(0,0,w,h); noise(x,w,h,900,['#6DAE3D','#86C552','#5E9E33','#8FCB5B'],1,3.5); x.lineWidth=1.4; for(let i=0;i<500;i++){ const a=Math.random()*w,b=Math.random()*h; x.strokeStyle=['#4F8F2A','#9AD466','#6BA83E'][i%3]; x.beginPath(); x.moveTo(a,b); x.lineTo(a+(Math.random()-.5)*4,b-5-Math.random()*4); x.stroke(); } }),
  soil:()=>canvasTex('soil',256,256,(x,w,h)=>{ x.fillStyle='#9A6536'; x.fillRect(0,0,w,h); noise(x,w,h,1400,['#8A582D','#A8713F','#7C4E27','#B37C49'],1,4); noise(x,w,h,60,['#C9B79A','#B5A486','#D8CAB0'],1.5,3.5);
    x.strokeStyle='rgba(70,40,18,.45)'; x.lineWidth=1; for(let i=0;i<14;i++){ let a=Math.random()*w,b=Math.random()*h; x.beginPath(); x.moveTo(a,b); for(let k=0;k<4;k++){ a+=(Math.random()-.5)*20; b+=(Math.random()-.5)*20; x.lineTo(a,b);} x.stroke(); }
    for(let i=0;i<24;i++){ const a=Math.random()*w,b=Math.random()*h; x.strokeStyle='#5E9E33'; x.lineWidth=1.3; for(let k=0;k<4;k++){ x.beginPath(); x.moveTo(a,b); x.lineTo(a+(k-1.5)*2.5,b-5-Math.random()*3); x.stroke(); } } }),
  tilled:()=>canvasTex('tilled',256,256,(x,w,h)=>{ x.fillStyle='#7A4A22'; x.fillRect(0,0,w,h); for(let r=0;r<8;r++){ const y=r*32; const g=x.createLinearGradient(0,y,0,y+32); g.addColorStop(0,'#5C3416'); g.addColorStop(.5,'#9A6234'); g.addColorStop(1,'#5C3416'); x.fillStyle=g; x.fillRect(0,y,w,32); } noise(x,w,h,700,['#6B3F1C','#A86E3C','#83532A'],1,2.5); }),
  lawn:()=>canvasTex('lawn',128,128,(x,w,h)=>{ x.fillStyle='#FFFFFF'; x.fillRect(0,0,w,h); noise(x,w,h,260,['#EEF5E4','#F7FBF0','#E4EEDA'],1,3); x.lineWidth=1.2; for(let i=0;i<90;i++){ const a=Math.random()*w,b=Math.random()*h; x.strokeStyle='rgba(60,110,30,.18)'; x.beginPath(); x.moveTo(a,b); x.lineTo(a+(Math.random()-.5)*3,b-4); x.stroke(); } }),
  sand:()=>canvasTex('sand',256,256,(x,w,h)=>{ x.fillStyle='#E6CE97'; x.fillRect(0,0,w,h); noise(x,w,h,1200,['#DCC285','#EDD9A9','#D4B677'],1,2.5); }),
  path:()=>canvasTex('path',256,256,(x,w,h)=>{ x.fillStyle='#D9BE86'; x.fillRect(0,0,w,h); noise(x,w,h,900,['#CBAE74','#E3CA95','#BFA066'],1,3); noise(x,w,h,40,['#B8AC98','#A89C88'],2,4); }),
  asphalt:()=>canvasTex('asphalt',256,256,(x,w,h)=>{ x.fillStyle='#6E6A66'; x.fillRect(0,0,w,h); noise(x,w,h,2000,['#625E5A','#7A7671','#57534F','#85807A'],.6,1.6); }),
  cliff:()=>canvasTex('cliff',256,128,(x,w,h)=>{ const bands=['#8B5A2E','#9E6A39','#7A4C25','#A87645','#6E4321']; for(let i=0;i<5;i++){ x.fillStyle=bands[i]; x.fillRect(0,i*h/5,w,h/5+1); } noise(x,w,h,400,['#5E3A1C','#B5834F','#C9A06A'],1,3.5); x.fillStyle='#6DAE3D'; for(let i=0;i<w;i+=6){ x.beginPath(); x.arc(i,0,5+Math.random()*3,0,Math.PI); x.fill(); } },[6,1]),
  plaster:c=>canvasTex('pl'+c,128,128,(x,w,h)=>{ x.fillStyle=c; x.fillRect(0,0,w,h); noise(x,w,h,500,['rgba(0,0,0,.035)','rgba(255,255,255,.06)'],1,3); }),
  brick:c=>canvasTex('br'+c,128,128,(x,w,h)=>{ x.fillStyle='#E8DCCB'; x.fillRect(0,0,w,h); for(let r=0;r<8;r++) for(let k=0;k<5;k++){ x.fillStyle=k%2^r%2?c:shadeHex(c,-.08); x.fillRect(k*28+(r%2)*14-14,r*16+1,26,14); } }),
  roof:c=>canvasTex('rf'+c,128,128,(x,w,h)=>{ x.fillStyle=shadeHex(c,-.25); x.fillRect(0,0,w,h); for(let r=0;r<8;r++) for(let k=0;k<9;k++){ const g=x.createLinearGradient(0,r*16,0,r*16+16); g.addColorStop(0,shadeHex(c,.18)); g.addColorStop(1,shadeHex(c,-.15)); x.fillStyle=g; x.beginPath(); x.ellipse(k*16+(r%2)*8,r*16+8,8.5,9,0,0,Math.PI); x.fill(); } }),
  wood:()=>canvasTex('wood',128,128,(x,w,h)=>{ for(let i=0;i<8;i++){ x.fillStyle=['#A86A35','#B97A42','#9A5F2E'][i%3]; x.fillRect(0,i*16,w,15); } x.strokeStyle='rgba(60,30,10,.3)'; for(let i=0;i<30;i++){ x.beginPath(); const y=Math.random()*h; x.moveTo(Math.random()*w,y); x.lineTo(Math.random()*w,y+2); x.stroke(); } }),
  stone:()=>canvasTex('stone',128,128,(x,w,h)=>{ x.fillStyle='#9E968A'; x.fillRect(0,0,w,h); for(let r=0;r<6;r++) for(let k=0;k<5;k++){ x.fillStyle=['#B8AFA2','#C7BFB3','#A89F92'][(r+k)%3]; x.beginPath(); x.roundRect(k*28+(r%2)*12-10,r*22+2,25,19,5); x.fill(); } }),
  stripes:(a,b)=>canvasTex('st'+a+b,128,32,(x,w,h)=>{ for(let i=0;i<8;i++){ x.fillStyle=i%2?b:a; x.fillRect(i*16,0,16,h); } }),
  water:()=>canvasTex('water',256,256,(x,w,h)=>{ x.fillStyle='#3FA3D9'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(255,255,255,.55)'; x.lineWidth=2; for(let i=0;i<40;i++){ const a=Math.random()*w,b=Math.random()*h; x.beginPath(); x.arc(a,b,6+Math.random()*8,Math.PI*1.1,Math.PI*1.9); x.stroke(); } },[4,4]),
  glassBand:()=>canvasTex('gb',64,64,(x,w,h)=>{ x.fillStyle='#8FC8E8'; x.fillRect(0,0,w,h); x.fillStyle='#E8F4FA'; x.fillRect(0,0,w,8); x.fillRect(0,32,w,8); x.fillStyle='rgba(255,255,255,.35)'; x.fillRect(4,12,10,16); },[2,6]),
};
function shadeHex(c,f){ const n=parseInt(c.slice(1),16); let r=n>>16,g=n>>8&255,b=n&255; if(f<0){ r*=1+f; g*=1+f; b*=1+f; } else { r+=(255-r)*f; g+=(255-g)*f; b+=(255-b)*f; } return '#'+((1<<24)+((r|0)<<16)+((g|0)<<8)+(b|0)).toString(16).slice(1); }

// ---------- مواد ----------
const matCache={};
function M(key,make){ return matCache[key]||(matCache[key]=make()); }
const lin=m=>{ if(m.color) m.color.convertSRGBToLinear(); if(m.emissive) m.emissive.convertSRGBToLinear(); return m; };
// تظليل كرتوني (Toon) بثلاث درجات ناعمة — طابع ألعاب المزارع المرسومة
const TOON=(()=>{ const d=new Uint8Array([145,200,240]); const t=new T.DataTexture(d,3,1,T.LuminanceFormat); t.minFilter=t.magFilter=T.NearestFilter; t.generateMipmaps=false; t.needsUpdate=true; return t; })();
function toonOpts(o){ const r=Object.assign({},o); delete r.roughness; delete r.metalness; r.gradientMap=TOON; return r; }
const mat=(c,o={})=>M('c'+c+JSON.stringify(o),()=>lin(new T.MeshToonMaterial(toonOpts(Object.assign({color:c},o)))));
const mtex=(k,tex,o={})=>M('t'+k+JSON.stringify(o),()=>lin(new T.MeshToonMaterial(toonOpts(Object.assign({map:tex},o)))));
// تحويل مواد المجسمات الجاهزة إلى نفس التظليل الكرتوني
function toonify(m){ if(!m||m.isMeshToonMaterial) return m; const n=new T.MeshToonMaterial({color:m.color?m.color.clone():0xffffff,map:m.map||null,gradientMap:TOON,transparent:m.transparent,opacity:m.opacity,emissive:m.emissive?m.emissive.clone():0x000000,emissiveIntensity:m.emissiveIntensity??1,side:m.side,vertexColors:m.vertexColors}); n.name=m.name; return n; }
const GLASS=lin(new T.MeshStandardMaterial({color:0x9fd6f2,roughness:.15,metalness:.2,emissive:0xffc95a,emissiveIntensity:0}));
const GLASS_T=lin(new T.MeshStandardMaterial({color:0xcdefff,roughness:.1,transparent:true,opacity:.45}));
const LAMP=lin(new T.MeshStandardMaterial({color:0xfff6d8,emissive:0xffd27a,emissiveIntensity:.2}));

// ---------- أدوات بناء ----------
function sh(m){ m.castShadow=true; m.receiveShadow=true; return m; }
function Box(w,h,d,m,x=0,y=0,z=0){ const o=sh(new T.Mesh(new T.BoxGeometry(w,h,d),m)); o.position.set(x,y+h/2,z); return o; }
function Cyl(rt,rb,h,m,x=0,y=0,z=0,seg=16){ seg=Math.max(5,Math.round(seg*LOD)); const o=sh(new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),m)); o.position.set(x,y+h/2,z); return o; }
let LOD=1; // يُخفَّض عند رسم الديكور البعيد والمصغّرات
function Sph(r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,seg=14){ seg=Math.max(5,Math.round(seg*LOD)); const o=sh(new T.Mesh(new T.SphereGeometry(r,seg,Math.max(4,seg*.7|0)),m)); o.position.set(x,y,z); o.scale.set(sx,sy,sz); return o; }
function Cone(r,h,m,x=0,y=0,z=0,seg=12){ const o=sh(new T.Mesh(new T.ConeGeometry(r,h,seg),m)); o.position.set(x,y+h/2,z); return o; }
function G(...ch){ const g=new T.Group(); ch.forEach(c=>c&&g.add(c)); return g; }
// سقف جملوني: الحافة على طول x
function gable(w,d,h,color,ov=.07){ const g=new T.Group(); const sl=Math.hypot(d/2+ov,h); const ang=Math.atan2(h,d/2+ov); const rm=mtex('roof'+color,TX.roof(color)); rm.map.repeat.set(w*3,sl*3);
  for(const s of [-1,1]){ const p=sh(new T.Mesh(new T.BoxGeometry(w+ov*2,.05,sl),rm)); p.position.set(0,h/2,s*(d/2+ov)/2); p.rotation.x=s*ang; g.add(p); }
  const shp=new T.Shape(); shp.moveTo(-d/2,0); shp.lineTo(d/2,0); shp.lineTo(0,h*.97); shp.lineTo(-d/2,0);
  const tri=sh(new T.Mesh(new T.ExtrudeGeometry(shp,{depth:w,bevelEnabled:false}),mat('#F3E6CF'))); tri.rotation.y=Math.PI/2; tri.position.set(-w/2,0,0); g.add(tri);
  const ridge=Box(w+ov*2,.05,.07,mat(shadeHex(color,.2)),0,h-.02,0); g.add(ridge); return g; }
function hipRoof(w,d,h,color){ const c=sh(new T.Mesh(new T.ConeGeometry(.5,1,4),mtex('roof'+color,TX.roof(color)))); c.rotation.y=Math.PI/4; c.scale.set(w*1.5,h,d*1.5); c.position.y=h/2; return c; }
function windowOn(face,u,y,ww,hh,parent,o={}){ // face: 'z' (الأمامي +z) أو 'x' (الأمامي +x)
  const g=new T.Group(); const fr=Box(ww+.05,hh+.05,.03,mat('#FFFDF5'),0,-.025,0); const gl=new T.Mesh(new T.BoxGeometry(ww,hh,.035),GLASS); gl.position.y=hh/2; g.add(fr,gl);
  const mx=Box(.012,hh,.04,mat('#FFFDF5'),0,0,0), my=Box(ww,.012,.04,mat('#FFFDF5'),0,hh/2-.006,0); g.add(mx,my);
  if(o.shut){ g.add(Box(.06,hh+.04,.03,mat(o.shut),-ww/2-.05,-.02,0), Box(.06,hh+.04,.03,mat(o.shut),ww/2+.05,-.02,0)); }
  g.add(Box(ww+.1,.03,.07,mat('#E8D2A8'),0,-.05,.01));
  if(face==='x'){ g.rotation.y=Math.PI/2; g.position.set(o.at,y,u); } else g.position.set(u,y,o.at); parent.add(g); return g; }
function doorOn(face,u,ww,hh,col,parent,at){ const d=Box(ww,hh,.04,mat(col),0,0,0); const top=new T.Mesh(new T.CylinderGeometry(ww/2,ww/2,.04,16,1,false,0,Math.PI),mat(col)); top.rotation.x=Math.PI/2; top.rotation.z=Math.PI/2; top.position.y=hh;
  const knob=Sph(.015,mat('#F4C430'),ww*.3,hh*.5,.03); const g=G(d,top,knob); if(face==='x'){ g.rotation.y=Math.PI/2; g.position.set(at,0,u); } else g.position.set(u,0,at); parent.add(g); }
function textCanvas(label,bg,fg,fs=44){ const c=document.createElement('canvas'); const x=c.getContext('2d'); x.font='700 '+fs+'px "IBM Plex Sans Arabic",sans-serif'; const w=Math.ceil(x.measureText(label).width)+40; c.width=w; c.height=fs+30;
  x.font='700 '+fs+'px "IBM Plex Sans Arabic",sans-serif'; x.fillStyle=bg; x.strokeStyle='#4A2E1A'; x.lineWidth=5; x.beginPath(); x.roundRect(3,3,w-6,fs+24,12); x.fill(); x.stroke(); x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle'; x.direction='rtl'; x.fillText(label,w/2,(fs+30)/2+2); return c; }
function signSprite(label,bg='#9B5B2E',fg='#FFF6E2',h=.22){ const c=textCanvas(label,bg,fg); const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:true})); s.scale.set(h*c.width/c.height,h,1); s.renderOrder=5; return s; }
function signBoard(label,bg='#9B5B2E',w=.6){ // لوحة خشبية ثلاثية الأبعاد
  const c=textCanvas(label,bg,'#FFF6E2',40); const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; const h=w*c.height/c.width; const g=new T.Group();
  const p=new T.Mesh(new T.BoxGeometry(w,h,.03),[mat(bg),mat(bg),mat(bg),mat(bg),new T.MeshStandardMaterial({map:t,roughness:.8}),mat(bg)]); p.castShadow=true; g.add(p); return g; }

// ---------- طبيعة ----------
function tree(s=1,col='#5DB040',fruit=false){ const g=new T.Group(); g.add(Cyl(.05*s,.07*s,.35*s,mat('#8A5A2E')));
  const lm=mat(col); [[0,.5,0,.26],[.13,.42,.06,.18],[-.12,.44,-.04,.19],[0,.62,.02,.18]].forEach(([x,y,z,r])=>g.add(Sph(r*s,lm,x*s,y*s,z*s)));
  if(fruit) for(let i=0;i<6;i++){ const a=i*1.1; g.add(Sph(.035*s,mat('#E8463A'),Math.cos(a)*.22*s,(.45+(i%3)*.07)*s,Math.sin(a)*.22*s)); }
  g.userData.sway=Math.random()*6; return g; }
function pine(s=1,col='#2F7A3A'){ const g=new T.Group(); g.add(Cyl(.04*s,.06*s,.22*s,mat('#7A4E2A'))); const lm=mat(col); for(let i=0;i<3;i++){ const c=Cone((.26-i*.06)*s,(.34-i*.05)*s,lm,0,(.16+i*.17)*s,0,7); g.add(c); } g.userData.sway=Math.random()*6; return g; }
function palm(s=1,dates=0){ const g=new T.Group(); let y=0; for(let i=0;i<6;i++){ const seg=Cyl(.045*s,.055*s,.1*s,mat(i%2?'#A87445':'#B9854F')); seg.position.y=y+.05*s; seg.position.x=i*.008*s; g.add(seg); y+=.1*s; }
  const top=new T.Group(); top.position.set(.05*s,y,0); g.add(top); const lm=mat('#4FA83A',{side:T.DoubleSide});
  for(let i=0;i<8;i++){ const lf=sh(new T.Mesh(new T.ConeGeometry(.06*s,.5*s,4,1),lm)); lf.scale.set(1,1,.25); lf.rotation.z=Math.PI/2+.5; const holder=new T.Group(); holder.rotation.y=i/8*Math.PI*2; lf.position.set(.22*s,-.06*s,0); holder.add(lf); top.add(holder); }
  if(dates){ const dm=mat(dates===2?'#8A3E14':'#E2A93B'); for(let i=0;i<4;i++){ const a=i/4*6.28; top.add(Sph(.04*s,dm,Math.cos(a)*.07*s,-.08*s,Math.sin(a)*.07*s,1,1.4,1)); } }
  g.userData.sway=Math.random()*6; return g; }
function rock(s=1){ const m=sh(new T.Mesh(new T.DodecahedronGeometry(.12*s,0),mat('#B4AC9E'))); m.scale.set(1,.6,1); m.position.y=.04*s; m.rotation.y=Math.random()*3; return m; }
function bush(s=1){ const g=new T.Group(); const m=mat('#4E9A35'); g.add(Sph(.12*s,m,0,.08*s,0),Sph(.09*s,m,.1*s,.06*s,.03*s),Sph(.09*s,m,-.09*s,.06*s,-.02*s)); return g; }
function flowers(seed=0){ const g=new T.Group(); const cs=['#FF6B8A','#FFD23F','#FFFFFF','#B58CFF','#FF8C42']; for(let i=0;i<6;i++){ const x=((i*37+seed*13)%10)/10*.3-.15, z=((i*53+seed*7)%10)/10*.3-.15; g.add(Cyl(.006,.006,.09,mat('#3F8A2A'),x,0,z,4)); g.add(Sph(.028,mat(cs[(i+seed)%5]),x,.1,z)); } return g; }
function mushroom(){ return G(Cyl(.02,.025,.06,mat('#FFF6E2')), Sph(.05,mat('#E8463A'),0,.07,0,1,.6,1)); }
function hayBale(){ const c=Cyl(.09,.09,.16,mtex('hay',canvasTex('hay',64,64,(x,w,h)=>{ x.fillStyle='#E9C25A'; x.fillRect(0,0,w,h); x.strokeStyle='#C9962B'; for(let i=0;i<30;i++){ x.beginPath(); x.moveTo(Math.random()*w,Math.random()*h); x.lineTo(Math.random()*w,Math.random()*h); x.stroke(); } })),0,0,0,14); c.rotation.z=Math.PI/2; c.position.y=.09; return c; }
function person(o={}){ const g=new T.Group(); const s=o.kid?.75:1; const body=o.vest?'#FF8C2B':(o.col||'#FFFFFF');
  const legs=[-1,1].map(sd=>{ const l=new T.Group(); l.position.set(sd*.022*s,.085*s,0); l.add(Box(.026*s,.085*s,.026*s,mat(o.kid?'#3A5A8A':'#F4F1EA'),0,-.085*s,0)); g.add(l); return l; }); g.userData.legs=legs;
  g.add(Cyl(.045*s,.065*s,.13*s,mat(body),0,.075*s,0)); const head=Sph(.06*s,mat('#E9B98F'),0,.27*s,0); g.add(head);
  if(o.vest) g.add(Sph(.066*s,mat('#FFD23F'),0,.3*s,0,1,.55,1));
  else if(!o.kid){ g.add(Sph(.068*s,mat(o.shemagh||'#E8463A'),0,.285*s,0,1,.85,1)); g.add(Cyl(.06*s,.075*s,.12*s,mat(o.shemagh||'#E8463A'),0,.17*s,-.01*s,10)); const ig=new T.Mesh(new T.TorusGeometry(.05*s,.012*s,6,16),mat('#222')); ig.rotation.x=Math.PI/2; ig.position.y=.33*s; g.add(ig); }
  else g.add(Sph(.062*s,mat('#3A2A1A'),0,.3*s,0,1,.6,1));
  if(o.carry) g.add(Box(.16,.1,.12,mat('#C68A4C'),0,.36,0));
  return g; }
function cow(){ const g=new T.Group(); g.add(Sph(.12,mat('#FFFFFF'),0,.14,0,1.5,.85,.9)); g.add(Sph(.05,mat('#2B2B2B'),-.05,.19,.07,1,.8,.6)); g.add(Sph(.04,mat('#2B2B2B'),.07,.15,-.08,1,.8,.6));
  g.add(Sph(.07,mat('#FFFFFF'),.19,.2,0)); g.add(Sph(.045,mat('#F7B6A8'),.25,.18,0,1,.7,1)); for(const [x,z] of [[-.1,.06],[-.1,-.06],[.1,.06],[.1,-.06]]) g.add(Cyl(.018,.018,.09,mat('#4A3A2A'),x,0,z,6)); return g; }
function sheep(){ const g=new T.Group(); const w=mat('#F6F4EE'); for(const [x,y,z] of [[0,.13,0],[.06,.15,.03],[-.06,.14,-.02],[0,.17,-.04]]) g.add(Sph(.075,w,x,y,z)); g.add(Sph(.05,mat('#3A3A3A'),.12,.16,0)); for(const [x,z] of [[-.05,.04],[.05,-.04]]) g.add(Cyl(.014,.014,.07,mat('#333'),x,0,z,5)); return g; }
function chick(){ return G(Sph(.045,mat('#FFFFFF'),0,.05,0), Sph(.03,mat('#FFFFFF'),.04,.1,0), Cone(.012,.03,mat('#FFB020'),.07,.09,0,6), Sph(.012,mat('#E8463A'),.04,.135,0)); }
function car(col){ const g=new T.Group(); g.add(Box(.34,.1,.18,mat(col,{roughness:.4,metalness:.2}),0,.04,0)); g.add(Box(.18,.08,.16,mat(shadeHex(col,.1),{roughness:.4}),-.02,.14,0)); g.add(Box(.17,.06,.165,GLASS,-.02,.15,0));
  for(const [x,z] of [[-.11,.09],[.11,.09],[-.11,-.09],[.11,-.09]]){ const w=new T.Mesh(new T.CylinderGeometry(.04,.04,.03,10),mat('#222')); w.rotation.x=Math.PI/2; w.position.set(x,.04,z); g.add(w); } return g; }

// ---------- المباني ----------
const A={};
const plinth=(s,c='#D9C49A')=>Box(s-.08,.05,s-.08,mtex('st'+c,TX.stone(),{color:c}),s/2,0,s/2);
function walls(w,h,d,color,tex){ return Box(w,h,d,tex||mtex('pl'+color,TX.plaster(color))); }
A.well=(s,o)=>{ const g=new T.Group(); g.add(plinth(1,'#E8DCC4')); const st=sh(new T.Mesh(new T.CylinderGeometry(.27,.29,.3,20,1,true),mtex('stone',TX.stone()))); st.material.side=T.DoubleSide; st.position.set(.5,.2,.5); g.add(st);
  const wt=new T.Mesh(new T.CircleGeometry(.25,20),mat('#3C8FC0',{roughness:.2})); wt.rotation.x=-Math.PI/2; wt.position.set(.5,.27,.5); g.add(wt);
  g.add(Box(.05,.6,.05,mtex('wood',TX.wood()),.24,.05,.5),Box(.05,.6,.05,mtex('wood',TX.wood()),.76,.05,.5)); const r=gable(.62,.5,.22,'#E8463A'); r.position.set(.5,.62,.5); g.add(r);
  const bucket=Cyl(.05,.04,.07,mat('#8A5A2E'),.5,.4,.5); g.add(bucket); g.userData.anim=t=>{ bucket.position.y=.42+Math.sin(t/600)*.08; }; return g; };
A.crusher=(s,o)=>{ const g=new T.Group(); g.add(plinth(1)); g.add(walls(.4,.4,.45,'#F2B33D',mat('#F2B33D',{roughness:.6})).translateX(.32).translateZ(.45)); const r=gable(.4,.45,.18,'#3D7DBF'); r.rotation.y=Math.PI/2; r.position.set(.32,.45,.45); g.add(r);
  const conv=Box(.45,.04,.14,mat('#555'),0,0,0); conv.position.set(.72,.3,.5); conv.rotation.z=-.5; g.add(conv); for(let i=0;i<7;i++){ const rk=rock(.55); rk.position.set(.8+Math.random()*.12,.05,.75+Math.random()*.15); g.add(rk); }
  const pile=Sph(.16,mat('#C8BFB0'),.85,.02,.82,1,.55,1); g.add(pile); const stones=[]; for(let i=0;i<3;i++){ const sn=Sph(.03,mat('#A89F90'),0,0,0); g.add(sn); stones.push(sn); } g.userData.anim=t=>stones.forEach((sn,i)=>{ const k=(t/900+i/3)%1; sn.position.set(.52+k*.42,.45-k*.33,.5); }); return g; };
A.factory=(s,o)=>{ const g=new T.Group(); g.add(plinth(s)); const w=s*.84,d=s*.76,h=Z(14+s*5)+.05; const x0=s/2,z0=s/2+.02;
  const body=walls(w,h,d,o.c||'#E8D2B0',o.brick?mtex('br'+o.c,TX.brick(o.c)):null); body.position.set(x0,.05+h/2,z0); g.add(body);
  const n=Math.max(2,Math.round(s*2)); for(let i=0;i<n;i++) windowOn('z',x0-w/2+(i+.5)*w/n,.05+h*.38,.14,.16,g,{at:z0+d/2+.005});
  doorOn('x',z0,.18,.24,'#6B4A2E',g,x0+w/2+.005);
  const rm=mtex('roof'+(o.r||'#3D7DBF'),TX.roof(o.r||'#3D7DBF')); for(let i=0;i<n;i++){ const xx=x0-w/2+(i+.5)*w/n; const shp=new T.Shape(); shp.moveTo(0,0); shp.lineTo(w/n,0); shp.lineTo(w/n,.2); shp.lineTo(0,0);
    const pr=sh(new T.Mesh(new T.ExtrudeGeometry(shp,{depth:d,bevelEnabled:false}),[rm,rm])); pr.position.set(xx-w/n/2,.05+h,z0-d/2); g.add(pr); const gl=Box(.02,.2,d,GLASS,xx+w/n/2-.01,.05+h,z0); g.add(gl); }
  const cx=x0+w*.32, cz=z0-d*.25, ch=Z(16+s*5)+.35; g.add(Cyl(.08*s+.04,.1*s+.05,ch,mtex('brc',TX.brick(o.c2||'#C0533A')),cx,.05+h,cz)); g.add(Cyl(.1*s+.05,.1*s+.05,.05,mat('#FFF6E2'),cx,.05+h+ch*.7,cz));
  g.userData.smoke=[cx,.05+h+ch,cz];
  if(o.label){ const sb=signBoard(o.label,o.sc||'#9B5B2E',.42); sb.position.set(x0,.05+h+.02,z0+d/2+.03); g.add(sb); } return g; };
A.transformer=(s,o)=>{ const g=new T.Group(); g.add(plinth(1,'#D6D0C6')); g.add(Box(.45,.42,.35,mat('#9AA7AE',{roughness:.5,metalness:.3}),.5,.05,.5)); g.add(Box(.2,.16,.01,mat('#FFD23F'),.5,.18,.68));
  for(let i=0;i<3;i++) g.add(Cyl(.03,.035,.14,mat('#FFF6E2'),.36+i*.14,.47,.42,8)); g.add(Cyl(.03,.035,1.2,mtex('wood',TX.wood()),.12,0,.86,8));
  const led=Sph(.025,new T.MeshStandardMaterial({color:0x7CFF5A,emissive:0x7CFF5A,emissiveIntensity:1}),.65,.35,.68); g.add(led); g.userData.anim=t=>{ led.visible=Math.sin(t/300)>0; }; return g; };
A.tank=(s,o)=>{ const g=new T.Group(); g.add(plinth(1,'#D6D0C6')); for(const [x,z] of [[.28,.28],[.72,.28],[.28,.72],[.72,.72]]) g.add(Cyl(.025,.025,.75,mat('#9AA7AE',{metalness:.4}),x,.05,z,8));
  g.add(Cyl(.36,.36,.5,mat('#4BA7E0',{roughness:.35,metalness:.2}),.5,.78,.5,24)); g.add(Cone(.38,.18,mat('#3D8CC0',{roughness:.4}),.5,1.28,.5,24)); return g; };
A.nursery=(s,o)=>{ const g=new T.Group(); g.add(Box(.9,.05,.8,mtex('soil',TX.soil()),.5,0,.5)); for(let i=0;i<5;i++)for(let j=0;j<2;j++){ g.add(Cyl(.04,.03,.06,mat('#C0533A'),.18+i*.16,.05,.35+j*.3,8)); g.add(Sph(.06,mat('#4FA83A'),.18+i*.16,.16,.35+j*.3)); }
  const gh=sh(new T.Mesh(new T.CylinderGeometry(.38,.38,.82,16,1,false,0,Math.PI),GLASS_T)); gh.rotation.z=Math.PI/2; gh.position.set(.5,.08,.5); gh.scale.set(1,1,.95); g.add(gh); for(let i=0;i<=4;i++){ const r=new T.Mesh(new T.TorusGeometry(.38,.012,6,20,Math.PI),mat('#FFFFFF')); r.position.set(.09+i*.205,.08,.5); r.rotation.y=Math.PI/2; g.add(r); } return g; };
function houseUnit(w,d,h,wall,roofC,shut){ const g=new T.Group(); const b=walls(w,h,d,wall); b.position.y=h/2; g.add(b); windowOn('z',-w*.22,h*.4,.12,.14,g,{at:d/2+.005,shut}); windowOn('z',w*.22,h*.4,.12,.14,g,{at:d/2+.005,shut}); doorOn('x',0,.13,.2,'#9B5B2E',g,w/2+.005); const r=gable(w,d,.25,roofC); r.position.y=h; g.add(r);
  g.add(Box(.08,.18,.08,mtex('br#B96A4A',TX.brick('#B96A4A')),-w*.3,h+.08,-d*.1)); return g; }
A.house=(s,o)=>{ const g=new T.Group(); g.add(Box(1.92,.04,1.92,mtex('path',TX.path()),1,0,1));
  if(AH()){ [['kn/building-small-a',.5,.5],['kn/building-small-b',1.5,.5],['kn/building-small-c',.5,1.5],['kn/building-small-d',1.5,1.5]].forEach(([f,x,z],i)=>{ const m=AF(f,.82,x,z,.04,0,1.1); if(m) g.add(m); }); const b=AF('city/bush',.18,1,1.92,.04); if(b) g.add(b); const bn=AF('city/bench',.3,1,1,.04); if(bn) g.add(bn); return g; } [[.5,.48,'#FFF2D6','#E8463A'],[1.48,.5,'#FCE3C0','#3D7DBF'],[.52,1.5,'#FFF6E2','#F28C28'],[1.5,1.5,'#FFE9C7','#4FA83A']].forEach(([x,z,w,r],i)=>{ const u=houseUnit(.74,.66,.5+(i%2)*.1,w,r,'#4FA83A'); u.position.set(x,.04,z); g.add(u); });
  const f=flowers(2); f.position.set(1,.04,1.92); g.add(f); const b=bush(); b.position.set(1.92,.04,1); g.add(b); return g; };
A.farm=(s,o)=>{ const g=new T.Group(); g.add(Box(1.95,.03,1.95,mtex('grass',TX.grass()),1,0,1)); const crops=[];
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){ const bx=.52+i*.96, bz=.52+j*.96; g.add(Box(.84,.08,.84,mtex('tilled',TX.tilled()),bx,.03,bz)); const fr=mtex('wood',TX.wood()); g.add(Box(.88,.06,.03,fr,bx,.03,bz+.43),Box(.88,.06,.03,fr,bx,.03,bz-.43),Box(.03,.06,.88,fr,bx+.43,.03,bz),Box(.03,.06,.88,fr,bx-.43,.03,bz));
    for(let r=0;r<4;r++)for(let c=0;c<5;c++){ const p=new T.Group(); p.position.set(bx-.32+c*.16,.11,bz-.3+r*.2); const st=Cyl(.008,.01,.22,mat('#5DB040'),0,0,0,4); const hd=Sph(.026,mat('#8ED16A'),0,.24,0,1,1.8,1); p.add(st,hd); g.add(p); crops.push({p,st,hd}); } }
  [['med/sack',.14,.1,1.9],['med/sack',.12,.22,1.95],['med/wheelbarrow',.25,1.0,1.95,.4]].forEach(([f,w,x,z,ro])=>{ const p=AF(f,w,x,z,.03,ro||0); if(p) g.add(p); });
  const sb=signBoard('مزرعة','#9B5B2E',.4); sb.position.set(1.85,.25,1.98); g.add(sb); g.add(Box(.03,.25,.03,mtex('wood',TX.wood()),1.85,0,1.97));
  g.userData.crop=(t,ripe)=>crops.forEach((c,i)=>{ const k=Math.max(.08,Math.min(1,ripe)); c.p.scale.set(1,k,1); c.p.rotation.z=Math.sin(t/700+i)*.12*k; c.hd.material=ripe>=1?mat('#F2C43D'):(ripe>.5?mat('#B9DB6A'):mat('#7CC24A')); c.hd.visible=ripe>.3; });
  return g; };
A.palms=(s,o)=>{ const g=new T.Group(); g.add(Box(1.95,.03,1.95,mtex('sand',TX.sand()),1,0,1)); const ps=[]; for(let i=0;i<3;i++)for(let j=0;j<3;j++){ const ring=new T.Mesh(new T.RingGeometry(.08,.16,16),mat('#8A6A3A')); ring.rotation.x=-Math.PI/2; ring.position.set(.35+i*.65,.035,.35+j*.65); g.add(ring); const p=palm(1,2); p.position.set(.35+i*.65,.03,.35+j*.65); g.add(p); ps.push(p); }
  g.userData.crop=(t,ripe)=>ps.forEach(p=>{ const top=p.children[p.children.length-1]; top.children.forEach(ch=>{ if(ch.isMesh&&ch.geometry.type==='SphereGeometry'){ ch.visible=ripe>.4; ch.material=ripe>=1?mat('#8A3E14'):mat('#E2A93B'); } }); }); return g; };
function fence(len,axis,col='#FFF6E2',h=.22){ const g=new T.Group(); const m=mat(col); const n=Math.round(len*6); for(let i=0;i<=n;i++){ const p=Box(.035,h,.035,m,0,0,0); if(axis==='x') p.position.x=i*len/n; else p.position.z=i*len/n; g.add(p); const cap=Cone(.028,.04,m,0,h,0,4); cap.position.copy(p.position); cap.position.y=h; g.add(cap); }
  for(const y of [h*.35,h*.75]){ const r=Box(axis==='x'?len:.02,.025,axis==='x'?.02:len,m,0,y,0); if(axis==='x') r.position.x=len/2; else r.position.z=len/2; g.add(r); } return g; }
// حظيرة بساحة: المبنى في الزاوية الخلفية والحيوانات تتمشى بحرية داخل السياج
function wanderers(list,box,speed){ // list: [{o, x,y, tx,ty, wait}] داخل box=[x0,z0,x1,z1]
  const pickT=a=>{ a.tx=box[0]+Math.random()*(box[2]-box[0]); a.ty=box[1]+Math.random()*(box[3]-box[1]); };
  list.forEach(a=>{ a.x=box[0]+Math.random()*(box[2]-box[0]); a.y=box[1]+Math.random()*(box[3]-box[1]); pickT(a); a.wait=Math.random()*3000; a.o.position.set(a.x,0,a.y); });
  return (t,dt=16)=>list.forEach((a,i)=>{ const o=a.o; if(a.wait>0){ a.wait-=dt; if(a.head) a.head.rotation.z=Math.sin(t/260+i)*.25-.25; return; }
    const dx=a.tx-a.x, dy=a.ty-a.y, d=Math.hypot(dx,dy); if(d<.03){ a.wait=800+Math.random()*(a.kid?1200:4200); pickT(a); return; }
    const st=Math.min(d,speed*(a.sp||1)*dt); a.x+=dx/d*st; a.y+=dy/d*st; o.position.set(a.x,a.hop?Math.abs(Math.sin(t/170+i))*.02:0,a.y); const w=Math.atan2(dx,dy)-Math.PI/2; if(a.ry==null) a.ry=w; a.ry+=Math.atan2(Math.sin(w-a.ry),Math.cos(w-a.ry))*Math.min(1,dt/260); o.rotation.y=a.ry; }); }
A.barn=(s,o)=>{ const g=new T.Group(); const S3=s||3, chickK=o.kind==='chick';
  const yard=Box(S3-.06,.03,S3-.06,mtex(chickK?'yardS':'yardG',chickK?TX.path():TX.grass(),{color:chickK?'#F0DDB4':'#B5DB86'}),S3/2,0,S3/2); yard.castShadow=false; g.add(yard);
  // المبنى
  const bw=chickK?1.0:1.25, bd=chickK?.8:.95, bh=chickK?.42:.58; const bx=bw/2+.12, bz=bd/2+.12;
  const b=walls(bw,bh,bd,chickK?'#F2E2C2':'#D8433A'); b.position.set(bx,.03+bh/2,bz); g.add(b);
  const dr=new T.Group(); dr.add(Box(bw*.38,bh*.72,.02,mat('#FFF6E2'))); const x1=Box(bw*.5,.03,.025,mat(chickK?'#C98A4B':'#D8433A')); x1.rotation.z=.82; x1.position.y=bh*.36; const x2=x1.clone(); x2.rotation.z=-.82; dr.add(x1,x2); dr.position.set(bx,.03,bz+bd/2+.012); g.add(dr);
  const r=gable(bw,bd,bh*.6,chickK?'#C0533A':'#7A3A2A'); r.position.set(bx,.03+bh,bz); g.add(r);
  if(!chickK){ const silo=Cyl(.2,.2,.9,mat('#E8E2D6'),bw+.38,.03,.3,14); const cap=sh(new T.Mesh(new T.SphereGeometry(.2,14,8,0,Math.PI*2,0,Math.PI/2),mat('#9E3A2E'))); cap.position.set(bw+.38,.93,.3); g.add(silo,cap); }
  else { for(let i=0;i<3;i++) g.add(Box(.16,.14,.16,mtex('wood',TX.wood()),bw+.3+i*.2,.03,.25)); }
  // معلف وماء وقش
  const trough=G(Box(.6,.08,.16,mtex('wood',TX.wood()),0,.03,0),Box(.54,.02,.11,mat(chickK?'#E8C96A':'#9CCB5C'),0,.11,0)); trough.position.set(S3*.68,0,S3*.5); g.add(trough);
  const water=G(Cyl(.13,.13,.08,mat('#8A8A8A'),0,.03,0,14),Cyl(.11,.11,.005,mat('#6FC3EE'),0,.11,0,14)); water.position.set(S3*.3,0,S3*.62); g.add(water);
  for(const [x,z] of [[S3-.35,.35],[S3-.35,.62]]){ const hb=hayBale(); hb.scale.setScalar(1.3); hb.position.set(x,.03,z); g.add(hb); }
  // السياج حول الساحة مع بوابة صغيرة
  const fc='#C98A4B'; const fx=fence(S3-.1,'x',fc,.24); fx.position.set(.05,.03,S3-.05); g.add(fx); const fz=fence(S3-.1,'z',fc,.24); fz.position.set(S3-.05,.03,.05); g.add(fz);
  const fz2=fence(S3-bd-.4,'z',fc,.24); fz2.position.set(.05,.03,bd+.35); g.add(fz2); const fx2=fence(S3-bw-.7,'x',fc,.24); fx2.position.set(bw+.65,.03,.05); g.add(fx2);
  // الحيوانات
  const list=[]; const box=[.35,bd+.45,S3-.35,S3-.35];
  if(chickK){ for(let i=0;i<12;i++){ const c=chick(); c.scale.setScalar(1.25); if(i%4===0) c.children.forEach(m=>{ if(m.material&&m.material.color&&m.material.color.getHexString()!=='e8463a') m.material=mat('#C98A4B'); }); g.add(c); list.push({o:c,hop:1,kid:1,sp:1.6}); } const rooster=chick(); rooster.scale.setScalar(1.7); g.add(rooster); list.push({o:rooster,hop:1,sp:1.2}); }
  else { for(let i=0;i<3;i++){ const c=cow(); c.scale.setScalar(1.25); g.add(c); list.push({o:c,sp:.6}); } for(let i=0;i<5;i++){ const sp=sheep(); sp.scale.setScalar(1.15); g.add(sp); list.push({o:sp,sp:.8}); } const calf=cow(); calf.scale.setScalar(.75); g.add(calf); list.push({o:calf,sp:1.1,kid:1}); }
  g.userData.anim=wanderers(list,box,.0001); return g; };
A.shop=(s,o)=>{ const g=new T.Group(); g.add(plinth(1,'#E2C998')); const w=.76,d=.72,h=.55; const b=walls(w,h,d,o.c||'#FFF2D6'); b.position.set(.5,.05+h/2,.46); g.add(b);
  windowOn('z',.36,.18,.28,.26,g,{at:.82+.005}); doorOn('z',.72,.14,.26,'#9B5B2E',g,.82+.005); windowOn('x',.46,.25,.22,.18,g,{at:.88+.005});
  const aw=sh(new T.Mesh(new T.BoxGeometry(w+.04,.02,.24),mtex('aw'+o.aw,TX.stripes(o.aw||'#E8463A','#FFFFFF')))); aw.material.map.repeat.set(3,1); aw.position.set(.5,.05+h*.78,.92); aw.rotation.x=.45; g.add(aw);
  const r=gable(w,d,.24,o.r||'#F28C28'); r.position.set(.5,.05+h,.46); g.add(r);
  if(o.goods){ g.add(Box(.22,.08,.12,mtex('wood',TX.wood()),.25,.05,.98)); for(let i=0;i<4;i++) g.add(Sph(.03,mat(o.goods),.17+i*.055,.16,.98)); }
  if(o.label){ const sb=signBoard(o.label,'#9B5B2E',.42); sb.position.set(.5,.05+h+.12,.84); g.add(sb); }
  if(o.smoke) g.userData.smoke=[.3,.9,.3]; return g; };
A.mosque=(s,o)=>{ const g=new T.Group(); g.add(plinth(s,'#EFE6D2')); const w=s-.4,h=Z(22)+.12; const b=walls(w,h,w,'#FFFFFF'); b.position.set(s/2,.05+h/2,s/2); g.add(b);
  g.add(Box(w+.06,.06,w+.06,mat('#3FA27A'),s/2,.05+h,s/2)); for(let i=0;i<4;i++){ const u=s/2-w/2+(i+.5)*w/4; const a=new T.Group(); a.add(Box(.12,.22,.02,GLASS)); const top=new T.Mesh(new T.CircleGeometry(.06,12,0,Math.PI),GLASS); top.position.y=.11; a.add(top); a.position.set(u,.05+h*.25+.11,s/2+w/2+.01); g.add(a); }
  const dm=sh(new T.Mesh(new T.SphereGeometry(o.big?.62:.46,24,14,0,Math.PI*2,0,Math.PI/2),mat('#3FA27A',{roughness:.45}))); dm.position.set(s/2,.11+h,s/2); g.add(dm); g.add(Cyl(.02,.02,.12,mat('#FFD23F',{metalness:.6,roughness:.3}),s/2,.11+h+(o.big?.62:.46),s/2,6));
  const cr=new T.Mesh(new T.TorusGeometry(.05,.012,6,16,Math.PI*1.4),mat('#FFD23F',{metalness:.6,roughness:.3})); cr.position.set(s/2,.11+h+(o.big?.62:.46)+.17,s/2); cr.rotation.z=.9; g.add(cr);
  const mins=o.big?[[.25,.25],[s-.25,.25]]:[[s-.22,.22]]; mins.forEach(([x,z])=>{ const H=o.big?2.1:1.75; g.add(Cyl(.09,.11,H,mat('#FFFFFF'),x,.05,z)); g.add(Cyl(.14,.14,.06,mat('#3FA27A'),x,.05+H*.7,z)); g.add(Cone(.1,.25,mat('#3FA27A'),x,.05+H,z)); g.add(Sph(.025,mat('#FFD23F',{metalness:.6}),x,.05+H+.28,z)); });
  if(o.gold) g.add(Box(s-.02,.02,s-.02,mat('#FFD23F',{metalness:.5,roughness:.3,transparent:true,opacity:.0}),s/2,0,s/2)); return g; };
A.school=(s,o)=>{ const g=new T.Group(); g.add(plinth(2,'#E2C998')); const b=walls(1.8,.85,.9,'#FFE3B0'); b.position.set(1,.05+.425,.65); g.add(b);
  for(let i=0;i<5;i++){ windowOn('z',.2+i*.38-.02,.2,.13,.16,g,{at:1.1+.005}); windowOn('z',.2+i*.38-.02,.55,.13,.16,g,{at:1.1+.005}); } doorOn('x',.65,.2,.3,'#3D7DBF',g,1.9+.005);
  const r=gable(1.8,.9,.38,'#3D7DBF'); r.position.set(1,.9,.65); g.add(r); const clk=new T.Mesh(new T.CircleGeometry(.1,20),mat('#FFFFFF')); clk.position.set(1,1.1,1.12); g.add(clk);
  g.add(Box(1.8,.03,.7,mtex('path',TX.path()),1,.05,1.55)); g.add(Cyl(.015,.015,1.4,mat('#DDDDDD',{metalness:.5}),1.8,.05,1.8,6)); const fl=sh(new T.Mesh(new T.PlaneGeometry(.35,.22,6,1),mat('#2F8F4A',{side:T.DoubleSide}))); fl.position.set(1.62,1.32,1.8); g.add(fl);
  const bus=G(Box(.8,.28,.28,mat('#FFD23F',{roughness:.5}),0,.06,0),Box(.78,.1,.29,GLASS,0,.22,0)); bus.position.set(.7,.05,1.6); g.add(bus);
  g.userData.anim=t=>{ const pos=fl.geometry.attributes.position; for(let i=0;i<pos.count;i++){ const x=pos.getX(i); pos.setZ(i,Math.sin(t/250+x*12)*.03*(x+.175)); } pos.needsUpdate=true; const h=E.hourOf(E.now()); bus.visible=h>6.5&&h<13; }; return g; };
A.park=(s,o)=>{ const g=new T.Group(); g.add(Box(1.95,.04,1.95,mtex('grass',TX.grass()),1,0,1)); g.add(Box(.3,.045,1.95,mtex('path',TX.path()),1,0,1),Box(1.95,.045,.3,mtex('path',TX.path()),1,0,1));
  [[.4,.4,1],[1.6,.42,1],[.42,1.6,0],[1.6,1.6,1]].forEach(([x,z,f])=>{ const t=tree(1.15,f?'#4FA83A':'#6BBE45',!!f); t.position.set(x,.04,z); g.add(t); });
  g.add(Cyl(.24,.27,.12,mtex('stone',TX.stone()),1,.04,1,20)); const wt=new T.Mesh(new T.CircleGeometry(.21,20),mat('#5DB8E8',{roughness:.15})); wt.rotation.x=-Math.PI/2; wt.position.set(1,.17,1); g.add(wt); const jet=Cyl(.02,.03,.3,mat('#BDE6FA',{transparent:true,opacity:.8}),1,.17,1,8); g.add(jet);
  const fl=flowers(4); fl.position.set(.25,.04,1.3); g.add(fl); const f2=flowers(1); f2.position.set(1.3,.04,.25); g.add(f2); g.add(Box(.3,.05,.08,mtex('wood',TX.wood()),1.45,.14,1.2));
  g.userData.anim=t=>{ jet.scale.y=.6+Math.abs(Math.sin(t/300))*.8; }; return g; };
A.playground=(s,o)=>{ const g=new T.Group(); g.add(Box(1.95,.04,1.95,mtex('sand',TX.sand()),1,0,1)); const red=mat('#E8463A',{roughness:.5});
  g.add(Cyl(.025,.025,.7,red,.3,.04,.4,8),Cyl(.025,.025,.7,red,1.05,.04,.4,8)); const bar=Cyl(.025,.025,.75,red,0,0,0,8); bar.rotation.z=Math.PI/2; bar.position.set(.675,.74,.4); g.add(bar);
  const sw=new T.Group(); sw.position.set(.675,.74,.4); sw.add(Box(.005,.5,.005,mat('#555'),-.06,-.5,0),Box(.005,.5,.005,mat('#555'),.06,-.5,0),Box(.16,.02,.1,mat('#3D7DBF'),0,-.52,0)); g.add(sw);
  g.add(Box(.3,.55,.3,mat('#3D7DBF',{roughness:.5}),1.35,.04,1.2)); const sl=Box(.25,.03,.7,mat('#FFD23F',{roughness:.4}),0,0,0); sl.position.set(1.35,.32,1.62); sl.rotation.x=.75; g.add(sl);
  const t=tree(1); t.position.set(.4,.04,1.6); g.add(t); g.userData.anim=tt=>{ sw.rotation.z=Math.sin(tt/400)*.5; }; return g; };
A.tahfeez=(s,o)=>{ const g=new T.Group(); g.add(plinth(2,'#EFE6D2')); const b=walls(1.7,.7,.95,'#FFFFFF'); b.position.set(1,.05+.35,.62); g.add(b); for(let i=0;i<4;i++) windowOn('z',.4+i*.4,.25,.14,.22,g,{at:1.1}); const r=gable(1.7,.95,.35,'#2F8F6A'); r.position.set(1,.75,.62); g.add(r);
  const sb=signBoard('مركز التحفيظ','#2F8F6A',.7); sb.position.set(1,.78,1.12); g.add(sb); g.add(Box(1.2,.03,.6,mtex('path',TX.path()),1,.05,1.6)); for(let i=0;i<7;i++){ const a=i/7*6.28; const k=person({kid:1,col:'#FFFFFF'}); k.scale.set(1,.7,1); k.position.set(1+Math.cos(a)*.3,.08,1.6+Math.sin(a)*.2); g.add(k); } const tch=person({col:'#FFFFFF'}); tch.position.set(1,.08,1.6); g.add(tch); return g; };
A.fuel=(s,o)=>{ const g=new T.Group(); g.add(Box(1.95,.04,1.95,mtex('asphalt',TX.asphalt()),1,0,1)); for(const [x,z] of [[.4,.4],[1.6,.4],[.4,1.4],[1.6,1.4]]) g.add(Cyl(.04,.04,.85,mat('#FFF6E2'),x,.04,z,8));
  g.add(Box(1.5,.1,1.3,mat('#2F8F4A',{roughness:.5}),1,.88,.9)); for(const x of [.75,1.25]) g.add(Box(.14,.32,.22,mat('#E8463A',{roughness:.5}),x,.04,.9)); const c=car('#3D7DBF'); c.position.set(1,.04,1.65); g.add(c);
  const sb=signBoard('وقود','#E8463A',.4); sb.position.set(1,1.06,1.56); g.add(sb); return g; };
A.parking=(s,o)=>{ const g=new T.Group(); g.add(Box(1.95,.04,1.95,mtex('asphalt',TX.asphalt()),1,0,1)); for(let i=0;i<5;i++){ g.add(Box(.02,.005,.55,mat('#FFFFFF'),.2+i*.4,.04,.45),Box(.02,.005,.55,mat('#FFFFFF'),.2+i*.4,.04,1.55)); }
  ['#E8463A','#FFFFFF','#3D7DBF','#FFD23F'].forEach((c,i)=>{ const k=car(c); k.rotation.y=Math.PI/2; k.position.set([.4,1.2,.8,1.6][i],.04,[.45,.45,1.55,1.55][i]); g.add(k); }); return g; };
A.mixer=(s,o)=>{ const g=new T.Group(); g.add(plinth(2)); const b=walls(.7,.4,.7,'#B9B2A6'); b.position.set(.55,.25,.55); g.add(b); const r=gable(.7,.7,.2,'#F28C28'); r.position.set(.55,.45,.55); g.add(r);
  for(const [x,z] of [[1.15,.4],[1.55,.4],[1.15,.8],[1.55,.8]]) g.add(Cyl(.02,.02,.4,mat('#888'),x,.05,z,6)); g.add(Cyl(.3,.3,.5,mat('#E2DCD0',{roughness:.5}),1.35,.45,.6,20)); g.add(Cone(.3,.25,mat('#F28C28'),1.35,.95,.6,20));
  const truck=new T.Group(); truck.add(Box(.6,.18,.28,mat('#FFD23F'),0,.06,0)); const drum=Cyl(.13,.13,.35,mat('#FFFFFF'),0,0,0,12); drum.rotation.z=Math.PI/2.4; drum.position.set(-.08,.3,0); truck.add(drum); truck.position.set(.8,.05,1.5); g.add(truck);
  g.userData.anim=t=>{ drum.rotation.x=t/400; }; return g; };
A.civic=(s,o)=>{ const g=new T.Group(); g.add(plinth(s,'#E2C998')); const w=s-.3, h=Z(o.h||22)+.15; const b=walls(w,h,w,o.c||'#FFF2D6'); b.position.set(s/2,.05+h/2,s/2); g.add(b);
  const n=Math.max(2,Math.round(s*2)); for(let i=0;i<n;i++){ windowOn('z',s/2-w/2+(i+.5)*w/n,.05+h*.35,.14,Math.min(.2,h*.35),g,{at:s/2+w/2+.005}); windowOn('x',s/2-w/2+(i+.5)*w/n,.05+h*.35,.14,Math.min(.2,h*.35),g,{at:s/2+w/2+.005}); }
  if(o.dome){ g.add(Box(w+.06,.06,w+.06,mat(shadeHex(o.c||'#FFF2D6',-.1)),s/2,.05+h,s/2)); const dm=sh(new T.Mesh(new T.SphereGeometry(.3*s/2+.1,20,12,0,Math.PI*2,0,Math.PI/2),mat(o.dome,{roughness:.4}))); dm.position.set(s/2,.11+h,s/2); g.add(dm); }
  else { const r=gable(w,w,.3+s*.05,o.r||'#E8463A'); r.position.set(s/2,.05+h,s/2); g.add(r); }
  for(let i=0;i<4;i++) g.add(Cyl(.03,.03,h*.5,mat('#FFFFFF'),s/2-w/2+.1+i*.12,.05,s/2+w/2+.12,8));
  if(o.label){ const sb=signBoard(o.label,o.sc||'#9B5B2E',Math.min(.9,.3+o.label.length*.05)); sb.position.set(s/2,.05+h*.78,s/2+w/2+.03); g.add(sb); } return g; };
A.tower=(s,o)=>{ const g=new T.Group(); g.add(plinth(s,'#CFC6B6')); const h=Z(o.h||90)+.3; const b=Box(s-.6,h,s-.6,mtex('gb',TX.glassBand(),{roughness:.25,metalness:.3,emissive:0xffd070,emissiveIntensity:0,emissiveMap:TX.glassBand()}),s/2,.05,s/2); b.material.map.repeat.set(2,Math.round(h*4)); g.add(b); g.userData.tower=b.material;
  g.add(Cyl(.02,.02,.4,mat('#E8463A'),s/2,.05+h,s/2,6)); return g; };
A.wheel=(s,o)=>{ const g=new T.Group(); g.add(Box(s-.05,.04,s-.05,mtex('sand',TX.sand()),s/2,0,s/2)); const wh=new T.Group(); wh.position.set(s/2,1.4,s/2); g.add(wh);
  wh.add(new T.Mesh(new T.TorusGeometry(1.1,.035,8,40),mat('#FF6B8A',{roughness:.4}))); const cabs=[]; for(let i=0;i<10;i++){ const a=i/10*6.28; const sp=Box(.02,1.1,.02,mat('#FFB3C4'),0,0,0); sp.position.set(Math.cos(a)*.55,Math.sin(a)*.55-.55,0); sp.rotation.z=a-Math.PI/2; sp.position.set(Math.cos(a)*.55,Math.sin(a)*.55,0); sp.geometry.translate(0,-.55,0); wh.add(sp);
    const cb=Box(.16,.14,.14,mat(['#E8463A','#4FA83A','#3D7DBF','#FFD23F'][i%4],{roughness:.5}),0,0,0); cb.userData.a=a; g.add(cb); cabs.push(cb); }
  g.add(Cyl(.04,.06,1.45,mat('#B9773E'),s/2-.3,.04,s/2,8),Cyl(.04,.06,1.45,mat('#B9773E'),s/2+.3,.04,s/2,8)); g.userData.anim=t=>{ const r=t/3000; wh.rotation.z=r; cabs.forEach(c=>{ const a=c.userData.a+r; c.position.set(s/2+Math.cos(a)*1.1,1.4+Math.sin(a)*1.1-.12,s/2); }); }; return g; };
A.airport=(s,o)=>{ const g=new T.Group(); g.add(Box(s,.04,s,mat('#CFCAC2'),s/2,0,s/2)); g.add(Box(s-.4,.01,.5,mtex('asphalt',TX.asphalt()),s/2,.04,.75)); for(let i=0;i<6;i++) g.add(Box(.2,.005,.04,mat('#FFFFFF'),.4+i*.4,.05,.75));
  const b=walls(1.6,.55,.9,'#D6F2FF'); b.position.set(1.4,.33,2.05); g.add(b); const r=gable(1.6,.9,.25,'#3D7DBF'); r.position.set(1.4,.6,2.05); g.add(r); g.add(Cyl(.1,.12,1.2,mat('#FFFFFF'),2.5,.04,2.3),Box(.3,.25,.3,GLASS,2.5,1.24,2.3)); return g; };

const SH = {
 'بئر ماء':['well'], 'كسارة':['crusher'], 'مصنع أسمنت':['factory',{c:'#E2DCD0',r:'#8C8780',label:'أسمنت'}], 'محوّل كهرباء':['transformer'], 'مصنع بلك':['factory',{c:'#F0D6B0',r:'#C0533A',label:'بلك',brick:1}],
 'خزان ماء':['tank'], 'مشتل':['nursery'], 'ورشة نجارة':['factory',{c:'#E9B97E',r:'#8A5A2E',c2:'#8A5A2E',label:'نجارة'}], 'مصنع حديد':['factory',{c:'#B9C3CA',r:'#3D7DBF',c2:'#5F6B73',label:'حديد'}],
 'ورشة حدادة':['factory',{c:'#AEB8BE',r:'#E8463A',label:'حدادة'}], 'مصنع أسفلت':['factory',{c:'#9E9993',r:'#3A3A3A',c2:'#3A3A3A',label:'أسفلت'}], 'مصنع أنابيب':['factory',{c:'#CFE3EE',r:'#3D7DBF',label:'أنابيب'}],
 'مصنع زجاج':['factory',{c:'#BFE6F5',r:'#4BA7E0',c2:'#4BA7E0',label:'زجاج'}], 'محطة خلط خرسانة':['mixer'], 'مواقف سيارات':['parking'], 'بيوت':['house'], 'مزرعة':['farm'], 'مزرعة نخيل':['palms'],
 'حضيرة أبقار وأغنام':['barn',{kind:'cow'}], 'حضيرة دجاج':['barn',{kind:'chick'}], 'مطحنة دقيق':['factory',{c:'#FFF2D6',r:'#F2B33D',c2:'#C9962B',label:'مطحنة'}],
 'بقالة':['shop',{aw:'#2F8F4A',r:'#4FA83A',label:'بقالة',goods:'#FFD23F'}], 'محل فواكه وخضار':['shop',{aw:'#4FA83A',r:'#F28C28',label:'خضار',goods:'#E8463A'}], 'محل حلاقة':['shop',{aw:'#3D7DBF',r:'#3D7DBF',label:'حلاق'}], 'مخبز':['shop',{aw:'#F28C28',r:'#C0533A',label:'مخبز',smoke:1,goods:'#E2A93B'}],
 'مسلخ':['factory',{c:'#F2EEE6',r:'#C0533A',label:'مسلخ'}], 'محل لحوم':['shop',{aw:'#C0333A',r:'#7A3A2A',label:'لحوم'}], 'معمل ألبان':['factory',{c:'#FFFFFF',r:'#4BA7E0',c2:'#8FD3F4',label:'ألبان'}], 'مصنع تمور':['factory',{c:'#E9C79A',r:'#8A5A2E',c2:'#8A5A2E',label:'تمور',brick:1}],
 'محل تمور وقهوة':['shop',{aw:'#8A5A2E',r:'#C68A4C',label:'تمر وقهوة',smoke:1,goods:'#8A3E14'}], 'مشغل خياطة':['shop',{aw:'#B58CFF',r:'#7A5AC0',label:'خياط'}], 'محل مستلزمات رجالية':['shop',{aw:'#3A3A3A',r:'#5F6B73',label:'مستلزمات'}],
 'محطة وقود':['fuel'], 'مغسلة سيارات':['shop',{aw:'#4BA7E0',r:'#3D7DBF',label:'مغسلة'}], 'ورشة صيانة سيارات':['factory',{c:'#D6D0C6',r:'#F28C28',label:'صيانة'}], 'مطعم':['civic',{c:'#FFE3B0',h:20,r:'#E8463A',label:'مطعم'}],
 'حديقة الحي':['park'], 'مجلس الحي':['civic',{c:'#FFF2D6',h:18,r:'#8A5A2E',label:'المجلس'}], 'مسجد':['mosque'], 'ساحة ألعاب':['playground'], 'مدرسة':['school'],
 'مكتبة الحي':['civic',{c:'#F3E2C0',h:22,r:'#2F8F6A',label:'المكتبة',sc:'#2F8F6A'}], 'نادي الحي':['civic',{c:'#DDEFF7',h:20,r:'#3D7DBF',label:'النادي',sc:'#3D7DBF'}], 'مركز تحفيظ الحي':['tahfeez',{gold:1}], 'جامع الحي':['mosque',{big:1,gold:1}],
 'مبنى الأمانة':['civic',{c:'#FFF2D6',h:34,dome:'#F2B33D',label:'الأمانة'}], 'سلل مهملات':['civic',{c:'#9BCB5E',h:10,r:'#4FA83A',label:'النظافة'}], 'صناديق بريد':['civic',{c:'#FFD23F',h:14,r:'#E8463A',label:'البريد'}],
 'لوحة إعلانات':['civic',{c:'#FFF2D6',h:16,r:'#3D7DBF',label:'الإعلانات'}], 'نافورة':['park'], 'شركة الكهرباء':['factory',{c:'#E2E6E8',r:'#F2B33D',c2:'#F2B33D',label:'الكهرباء'}],
 'محطة تحلية المياه':['factory',{c:'#D6F2FF',r:'#4BA7E0',c2:'#4BA7E0',label:'التحلية'}], 'شركة الاتصالات':['tower',{h:70}], 'سوق شعبي':['shop',{aw:'#C68A4C',r:'#9B5B2E',label:'السوق',goods:'#E8463A'}], 'سوبر ماركت':['civic',{c:'#FFFFFF',h:20,r:'#2F8F4A',label:'سوبر ماركت',sc:'#2F8F4A'}],
 'صيدلية':['shop',{aw:'#2F8F4A',r:'#2F8F4A',label:'صيدلية'}], 'مغسلة ملابس':['shop',{aw:'#4BA7E0',r:'#3D7DBF',label:'مغسلة'}], 'محل إلكترونيات':['shop',{aw:'#3A3A3A',r:'#3D7DBF',label:'إلكترونيات'}], 'منتزهات':['park'],
 'مجمع مطاعم':['civic',{c:'#FFE3B0',h:26,r:'#E8463A',label:'مطاعم'}], 'معارض سيارات':['parking'], 'مركز شرطة':['civic',{c:'#E3EEF7',h:28,r:'#3D7DBF',label:'الشرطة',sc:'#3D7DBF'}], 'محكمة':['civic',{c:'#FFF6E2',h:32,dome:'#C68A4C',label:'المحكمة'}],
 'مستشفى':['civic',{c:'#FFFFFF',h:40,r:'#2F8F4A',label:'المستشفى',sc:'#E8463A'}], 'ملاعب':['park'], 'كورنيش البحر':['park'], 'ميناء الصيد':['civic',{c:'#E9C79A',h:10,r:'#3D7DBF',label:'الميناء'}], 'فنادق':['tower',{h:80}], 'أبراج':['tower',{h:110}], 'ملاهي':['wheel'], 'دار القرآن الكبرى':['mosque',{big:1,gold:1}], 'مطار':['airport'],
};
const PRODUCT = {'بئر ماء':'💧','مصنع مياه':'💧','كسارة':'🪨','مصنع أسمنت':'🧱','مصنع بلك':'🧱','مشتل':'🌱','ورشة نجارة':'🪵','مصنع حديد':'🔩','ورشة حدادة':'🔧','مصنع أسفلت':'🛢️','مصنع أنابيب':'🔧','مصنع زجاج':'🪟','محطة خلط خرسانة':'🧱','مزرعة':'🌾','مزرعة نخيل':'🌴','حضيرة أبقار وأغنام':'🥛','حضيرة دجاج':'🥚','مطحنة دقيق':'🌾','بقالة':'🛒','محل فواكه وخضار':'🍅','محل حلاقة':'✂️','مخبز':'🥖','مسلخ':'🥩','محل لحوم':'🥩','معمل ألبان':'🧀','مصنع تمور':'🌴','محل تمور وقهوة':'☕','مشغل خياطة':'🧵','محل مستلزمات رجالية':'👕','محطة وقود':'⛽','مغسلة سيارات':'🫧','ورشة صيانة سيارات':'🔧','مطعم':'🍲'};
R.SH=SH; R.PRODUCT=PRODUCT;
function model(n,s,o={}){ const am=AM[n]; if(am&&AH()){ const m=assetModel(n,s,am,o); if(m) return m; } const sp=SH[n]||['civic',{label:n}]; return (A[sp[0]]||A.civic)(s,Object.assign({},sp[1]||{},o)); }


// ---------- مجسمات جاهزة مرخّصة (KayKit و Kenney — رخصة CC0) ----------
const AS={}; let asLoaded=false;
const AFILES=['med/building_well_red','med/building_well_blue','med/building_windmill_yellow','med/building_mine_red','med/building_lumbermill_red','med/building_blacksmith_red','med/building_blacksmith_blue','med/building_market_yellow','med/building_market_red','med/building_market_green','med/building_tavern_blue','med/building_tavern_red','med/building_watermill_yellow','med/building_home_B_red','med/building_home_A_blue',
 'med/building_scaffolding','med/building_stage_A','med/building_stage_B','med/building_stage_C','med/building_grain','med/barrel','med/sack','med/crate_A_big','med/crate_long_A','med/crate_long_B','med/crate_long_C','med/crate_open','med/wheelbarrow','med/pallet','med/resource_lumber','med/resource_stone','med/tent','med/bucket_water','med/flag_green','med/cloud_big','med/cloud_small','med/rock_single_A','med/rock_single_B','med/rock_single_C','med/rock_single_D','med/fence_stone_straight','med/waterplant_A',
 'city/building_A','city/building_B','city/building_C','city/building_D','city/building_E','city/building_F','city/building_G','city/building_H','city/watertower','city/streetlight','city/trafficlight_A','city/car_taxi','city/car_sedan','city/car_hatchback','city/car_stationwagon','city/car_police','city/bench','city/bush','city/firehydrant','city/dumpster','city/trash_A','city/box_A',
 'kn/building-small-a','kn/building-small-b','kn/building-small-c','kn/building-small-d','kn/building-garage','kn/pavement-fountain','kn/grass-trees-tall'];
R.preload=()=>{ if(!T.GLTFLoader) return; const L=new T.GLTFLoader(); let n=0;
  AFILES.forEach(f=>L.load('assets/'+f+'.json',g=>{ const o=g.scene; o.traverse(m=>{ if(m.isMesh){ m.castShadow=true; m.receiveShadow=true; if(m.material&&m.material.map) m.material.map.encoding=T.sRGBEncoding; m.material=Array.isArray(m.material)?m.material.map(toonify):toonify(m.material); } }); const b=new T.Box3().setFromObject(o); AS[f]={o,b,sz:b.getSize(new T.Vector3())}; done(); },undefined,()=>done()));
  function done(){ if(++n===AFILES.length){ asLoaded=true; worldKey='';  for(const k in thumbs) delete thumbs[k]; R.onAssets&&R.onAssets(); } } };
// نسخة مضبوطة: أكبر بُعد أفقي = w، مركزها (cx,cz)، قاعدتها على y
function AF(f,w,cx=0,cz=0,y=0,rot=0,hmax){ const a=AS[f]; if(!a) return null; const o=a.o.clone(true); const k=Math.min(w/Math.max(a.sz.x,a.sz.z), hmax?hmax/a.sz.y:99); o.scale.setScalar(k); o.rotation.y=rot;
  const g=new T.Group(); g.add(o); const c=a.b.getCenter(new T.Vector3()); o.position.set(-c.x*k,-a.b.min.y*k,-c.z*k); if(rot){ const p=o.position.clone(); p.applyAxisAngle(new T.Vector3(0,1,0),rot); o.position.copy(p); } g.position.set(cx,y,cz); return g; }
const AH=()=>asLoaded;
// خريطة مباني الإكسل ← المجسمات الجاهزة (ما لا يوجد له مجسم مناسب يبقى مرسوماً بالبرمجة: المسجد والجامع والتحفيظ والمزارع والنخيل...)
const AM={
 'بئر ماء':{f:'med/building_well_blue',k:.82,props:[['med/bucket_water',.16,.85,.85],['med/barrel',.16,.12,.85]]},
 'كسارة':{f:'med/building_mine_red',k:.92,props:[['med/resource_stone',.3,.82,.82]]},
 'ورشة نجارة':{f:'med/building_lumbermill_red',k:.95,props:[['med/resource_lumber',.4,.8,.82]],label:'نجارة'},
 'ورشة حدادة':{f:'med/building_blacksmith_red',k:.95,label:'حدادة',smoke:[.62,.85,.35]},
 'مصنع حديد':{f:'med/building_blacksmith_blue',k:1.5,label:'حديد',smoke:[1.25,1.5,.7],props:[['med/resource_stone',.4,1.7,1.7],['med/pallet',.35,.3,1.75]]},
 'مطحنة دقيق':{f:'med/building_windmill_yellow',k:.9,props:[['med/sack',.16,.85,.85],['med/sack',.14,.72,.9]],anim:'windmill'},
 'خزان ماء':{f:'city/watertower',k:.85,hmax:1.25},
 'محل فواكه وخضار':{f:'med/building_market_green',k:.95,label:'خضار'},
 'محل تمور وقهوة':{f:'med/building_market_yellow',k:.95,label:'تمر وقهوة'},
 'بقالة':{f:'city/building_E',k:.92,hmax:.95,label:'بقالة'},
 'محل حلاقة':{f:'city/building_A',k:.92,hmax:.85,label:'حلاق'},
 'مخبز':{f:'med/building_home_B_red',k:.9,label:'مخبز',smoke:[.32,1.0,.3]},
 'محل لحوم':{f:'city/building_B',k:.92,hmax:.85,label:'لحوم'},
 'مشغل خياطة':{f:'city/building_A',k:.92,hmax:.85,label:'خياط'},
 'محل مستلزمات رجالية':{f:'city/building_E',k:.92,hmax:.95,label:'مستلزمات'},
 'مغسلة سيارات':{f:'kn/building-garage',k:.95,label:'مغسلة',props:[['city/car_sedan',.4,.5,.95,Math.PI/2]]},
 'ورشة صيانة سيارات':{f:'kn/building-garage',k:.95,label:'صيانة',props:[['city/car_hatchback',.4,.5,.95,Math.PI/2]]},
 'مطعم':{f:'med/building_tavern_red',k:1.6,label:'مطعم',smoke:[.7,1.6,.7],props:[['city/bench',.45,1.7,1.8],['med/barrel',.2,.25,1.75]]},
 'مجلس الحي':{f:'med/building_home_A_blue',k:1.55,label:'المجلس',props:[['city/bench',.45,1.6,1.8]]},
 'مكتبة الحي':{f:'city/building_H',k:1.7,hmax:1.9,label:'المكتبة'},
 'نادي الحي':{f:'city/building_F',k:1.7,hmax:1.6,label:'النادي',props:[['med/flag_green',.3,1.8,1.8]]},
 'مسلخ':{f:'city/building_D',k:1.7,hmax:1.7,label:'مسلخ'},
 'معمل ألبان':{f:'city/building_C',k:1.7,hmax:1.7,label:'ألبان'},
 // المدينة
 'سوق شعبي':{f:'med/building_market_red',k:1.8,label:'السوق الشعبي',props:[['med/crate_long_A',.5,.3,1.8],['med/crate_long_B',.5,1.0,1.85],['med/crate_long_C',.5,1.7,1.8]]},
 'سوبر ماركت':{f:'city/building_E',k:1.9,label:'سوبر ماركت'}, 'صيدلية':{f:'city/building_A',k:1.9,label:'صيدلية'}, 'مغسلة ملابس':{f:'city/building_B',k:1.9,label:'مغسلة'},
 'محل إلكترونيات':{f:'city/building_D',k:1.9,label:'إلكترونيات'}, 'مجمع مطاعم':{f:'med/building_tavern_blue',k:1.8,label:'مطاعم',smoke:[.8,1.7,.8]}, 'فنادق':{f:'city/building_G',k:2.6,label:'فنادق'}, 'أبراج':{f:'city/building_C',k:2.6,label:'أبراج'},
 'شركة الاتصالات':{f:'city/building_H',k:1.9,label:'الاتصالات'}, 'محطة تحلية المياه':{f:'med/building_watermill_yellow',k:1.8,label:'التحلية'}, 'لوحة إعلانات':{f:'city/building_F',k:1.9,label:'الإعلانات'}, 'صناديق بريد':{f:'city/building_B',k:1.9,label:'البريد'},
};
function assetModel(n,s,am,o){ const g=new T.Group(); g.add(plinth(s,'#E2D3B2'));
  const m=AF(am.f,s*am.k,s/2,s/2,.05,am.rot||0,am.hmax?am.hmax*(s>1?1.6:1):(s===1?.95:(s===2?1.5:2.4))); if(!m) return null; g.add(m);
  (am.props||[]).forEach(([f,w,x,z,rot])=>{ const p=AF(f,w,x*s/(s>1?2:1)*(s>1?1:1),z,.05,rot||0); if(p){ p.position.x=x; p.position.z=z; g.add(p); } });
  if(am.label){ const sb=signBoard(am.label,'#9B5B2E',Math.min(.9,.28+am.label.length*.05)); const bb=new T.Box3().setFromObject(m); sb.position.set(s/2,Math.min(bb.max.y+.12,2.6),s-.06); g.add(sb); }
  if(am.smoke) g.userData.smoke=am.smoke;
  if(am.anim==='windmill'){ let blades=null; m.traverse(x=>{ if(!blades&&x.name&&/blade|sail|wing|propeller|rotor/i.test(x.name)) blades=x; }); if(blades) g.userData.anim=t=>{ blades.rotation.z=t/900; }; }
  return g; }

// ---------- بناء جارٍ ----------
function construction(s,big){ const g=new T.Group(); g.add(Box(s-.08,.04,s-.08,mtex('soil',TX.soil()),s/2,0,s/2));
  for(const [x,z] of [[.08,s-.08],[s-.08,.08],[s-.08,s-.08],[.08,.08]]){ g.add(Cone(.05,.14,mat('#FF8C2B',{roughness:.5}),x,.04,z,10)); g.add(Cyl(.052,.052,.025,mat('#FFFFFF'),x,.09,z,10)); }
  if(AH()){ const st=['med/building_stage_A','med/building_stage_B','med/building_stage_C'].map(f=>AF(f,s*.85,s/2,s/2,.04)); st.forEach(x=>x&&g.add(x)); const sc=AF('med/building_scaffolding',s*.9,s/2,s/2,.04); if(sc){ sc.visible=false; g.add(sc); }
    const lum=AF('med/resource_lumber',.35*s,.2,s-.15,.04); if(lum) g.add(lum); const wb=AF('med/wheelbarrow',.22,s-.2,s-.25,.04,.6); if(wb) g.add(wb);
    let crane=null; if(big){ crane=new T.Group(); const ym=mat('#FFC21F',{roughness:.5}); crane.add(Box(.06,2.6,.06,ym,0,0,0)); const jib=new T.Group(); jib.position.y=2.6; jib.add(Box(1.4,.05,.05,ym,.5,0,0),Box(.2,.15,.15,mat('#555'),-.3,0,0),Box(.005,.6,.005,mat('#333'),1,-.6,0),Box(.12,.08,.12,mat('#B98A55'),1,-.68,0)); crane.add(jib); crane.position.set(s-.15,.04,.15); crane.userData.jib=jib; g.add(crane); }
    g.userData.prog=(t,p)=>{ const k=p<.3?0:(p<.65?1:2); st.forEach((x,i)=>{ if(x) x.visible=(i===k); }); if(sc) sc.visible=p>.85; if(crane) crane.userData.jib.rotation.y=t/4000; }; return g; }
  const core=Box(s-.34,1,s-.34,mtex('br#D8C8B0',TX.brick('#C9B08A')),s/2,.04,s/2); g.add(core);
  const scaf=new T.Group(); const sm=mat('#E2A55A'); for(const [x,z] of [[.12,.12],[s-.12,.12],[s-.12,s-.12],[.12,s-.12]]) scaf.add(Box(.025,1,.025,sm,x,0,z)); for(let y=.2;y<1;y+=.25){ scaf.add(Box(s-.24,.02,.02,sm,s/2,y,s-.12),Box(.02,.02,s-.24,sm,s-.12,y,s/2),Box(s-.24,.06,.12,mtex('wood',TX.wood()),s/2,y,s-.06)); } g.add(scaf);
  let crane=null; if(big){ crane=new T.Group(); const ym=mat('#FFC21F',{roughness:.5}); crane.add(Box(.06,2.6,.06,ym,0,0,0)); const jib=new T.Group(); jib.position.y=2.6; jib.add(Box(1.4,.05,.05,ym,.5,0,0),Box(.2,.15,.15,mat('#555'),-.3,0,0),Box(.005,.6,.005,mat('#333'),1,-.6,0),Box(.12,.08,.12,mat('#B98A55'),1,-.68,0)); crane.add(jib); crane.position.set(s-.15,.04,.15); crane.userData.jib=jib; g.add(crane); }
  g.userData.prog=(t,p)=>{ const h=Math.max(.02,(p<.25?0:(p<.75?(p-.25)/.5:1))*(Z(10+s*6)+.15)); core.scale.y=h; core.position.y=.04+h/2; core.material=p<.75?mtex('br#D8C8B0',TX.brick('#C9B08A')):mtex('pl#F3E6D0',TX.plaster('#F3E6D0')); scaf.scale.y=Math.max(.3,h+.3); scaf.visible=p<.97; if(crane) crane.userData.jib.rotation.y=t/4000; };
  return g; }

// ---------- لوحات نصية متجددة (أشرطة التقدم والفقاعات) ----------
function dynSprite(w,h,scale){ const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true})); s.scale.set(scale*w/h,scale,1); s.renderOrder=10; s.userData.c=c; s.userData.t=t; return s; }
function drawProgress(spr,prog,label,col){ const c=spr.userData.c, x=c.getContext('2d'); x.clearRect(0,0,c.width,c.height); x.lineWidth=5; x.strokeStyle='#4A2E1A';
  x.fillStyle='#FFF6E2'; x.beginPath(); x.roundRect(6,6,c.width-12,34,17); x.fill(); x.stroke(); x.fillStyle=col; x.beginPath(); x.roundRect(12,12,Math.max(22,(c.width-24)*prog),22,11); x.fill();
  x.font='700 30px "IBM Plex Sans Arabic",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=7; x.strokeStyle='#FFFFFF'; x.strokeText(label,c.width/2,66); x.fillStyle='#4A2E1A'; x.fillText(label,c.width/2,66); spr.userData.t.needsUpdate=true; }
function drawBubble(spr,em,amt){ const c=spr.userData.c, x=c.getContext('2d'); x.clearRect(0,0,c.width,c.height); x.lineWidth=6; x.strokeStyle='#4A2E1A';
  x.fillStyle='#FFFFFF'; x.beginPath(); x.arc(64,74,46,0,7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(50,114); x.lineTo(64,138); x.lineTo(78,114); x.fill(); x.stroke(); x.fillStyle='#FFFFFF'; x.fillRect(48,104,32,12);
  x.font='54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(em,64,78);
  x.fillStyle='#FFD23F'; x.beginPath(); x.roundRect(84,10,64,38,19); x.fill(); x.stroke(); x.fillStyle='#4A2E1A'; x.font='700 28px "IBM Plex Sans Arabic",sans-serif'; x.fillText('+'+amt,116,31); spr.userData.t.needsUpdate=true; }

// ---------- السماء ----------
let skyPhase='';
function setSky(){ const h=E.hourOf(E.now()); let ph,top,bot,sunI,hemiI,sunC; if(h<5||h>=19.5){ ph='n'; top='#16204A'; bot='#3A4A84'; sunI=.12; hemiI=.22; sunC=0x9fb2ff; }
  else if(h<6.5){ ph='d'; top='#FFB38A'; bot='#FFE8C2'; sunI=.7; hemiI=.55; sunC=0xffc68a; } else if(h<17.5){ ph='a'; top='#5BB8F0'; bot='#D2F0FF'; sunI=1.5; hemiI=.55; sunC=0xfff1d6; } else { ph='e'; top='#FF9A6B'; bot='#FFD9A8'; sunI=.8; hemiI=.55; sunC=0xffb27a; }
  sun.intensity=sunI; sun.color.setHex(sunC); hemi.intensity=hemiI; const night=ph==='n'; GLASS.emissiveIntensity=night?.9:0; LAMP.emissiveIntensity=night?2.2:.2; matCache.towerNight=night;
  if(ph!==skyPhase){ skyPhase=ph; const c=document.createElement('canvas'); c.width=4; c.height=256; const x=c.getContext('2d'); const g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,top); g.addColorStop(1,bot); x.fillStyle=g; x.fillRect(0,0,4,256);
    const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; scene.background=t; scene.fog=new T.Fog(new T.Color(bot),90,220); }
  if(scene.fog){ scene.fog.near=dist*1.1; scene.fog.far=dist*2.6; }
  return night; }
let backdrop=null;
function makeBackdrop(){ const g=new T.Group(); const hm=mat('#86C552'), hm2=mat('#6FB043');
  for(let i=0;i<22;i++){ const a=i/22*Math.PI*2, r=95+(i%3)*10; const h=Sph(14+(i%4)*5,i%2?hm:hm2,Math.cos(a)*r,-2,Math.sin(a)*r,1.6,.5+(i%3)*.12,1.6,16); h.castShadow=false; g.add(h);
    for(let k=0;k<3;k++){ const t=tree(4); t.position.set(Math.cos(a+k*.05)*(r-12),3,Math.sin(a+k*.05)*(r-12)); g.add(t); } }
  // سحب قطنية منتفخة بتظليل كرتوني، تسير ببطء وتلقي ظلاً خفيفاً على الأرض
  const clouds=new T.Group(); const cm=lin(new T.MeshToonMaterial({color:'#FFFFFF',gradientMap:TOON,emissive:new T.Color('#DDE8F5'),emissiveIntensity:.35}));
  for(let i=0;i<11;i++){ const c=new T.Group(); const n=5+(i%3); for(let k=0;k<n;k++){ const r0=1.1+((i*7+k*3)%5)*.25; const sp=new T.Mesh(new T.SphereGeometry(r0,14,10),cm); sp.position.set((k-(n-1)/2)*1.15,(k%2)*.35+(k>0&&k<n-1?.45:0),((k*5)%3-1)*.45); sp.scale.y=.8; sp.castShadow=true; c.add(sp); }
    const base=new T.Mesh(new T.SphereGeometry(1,14,8),cm); base.scale.set(n*.62,.45,1.3); base.position.y=-.25; base.castShadow=true; c.add(base);
    c.userData.a=i/11*Math.PI*2; c.userData.r=62+(i%3)*9; c.position.set(Math.cos(c.userData.a)*c.userData.r,15+(i%4)*2.5,Math.sin(c.userData.a)*c.userData.r); c.scale.setScalar(1.8+(i%3)*.4); c.userData.v=.004+((i*13)%7)*.0008; clouds.add(c); }
  g.add(clouds); g.userData.clouds=clouds; return g; }

// ---------- محيط ريفي حول الحي والمدينة: بركة وحقول وأكوام قش (ديكور فقط) ----------
let SUR=[]; const onSurround=(x,z)=>SUR.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
function field(x0,z0,w,d,kind,r){ const g=new T.Group(); const soil=Box(w,.05,d,mtex('tilled',TX.tilled()),x0+w/2,0,z0+d/2); soil.castShadow=false; g.add(soil);
  const rows=Math.max(2,Math.floor(d/.45)), per=Math.max(2,Math.floor(w/.35)); const n=rows*per; let geo, m;
  if(kind==='wheat'){ geo=new T.CylinderGeometry(.06,.09,.32,6); m=mat('#F2C94C'); } else if(kind==='veg'){ geo=new T.SphereGeometry(.11,8,6); m=mat('#5DB040'); } else { geo=new T.SphereGeometry(.12,10,8); m=mat('#F28C28'); }
  const im=new T.InstancedMesh(geo,m,n); im.castShadow=true; const m4=new T.Matrix4(); let k=0;
  for(let a=0;a<rows;a++)for(let b=0;b<per;b++){ const sc=.8+r()*.4; m4.makeScale(sc,sc,sc); m4.setPosition(x0+(b+.5)*w/per,kind==='wheat'?.2:.1,z0+(a+.5)*d/rows); im.setMatrixAt(k++,m4); } g.add(im);
  const fc=fence(w,'x','#C98A4B',.2); fc.position.set(x0,0,z0+d+.12); g.add(fc); const fc2=fence(d,'z','#C98A4B',.2); fc2.position.set(x0+w+.12,0,z0); g.add(fc2);
  SUR.push([x0-.5,x0+w+.5,z0-.5,z0+d+.5]); return g; }
function pond(cx,cz,rx,rz){ const g=new T.Group(); const sand=new T.Mesh(new T.CircleGeometry(1,32),mtex('sand',TX.sand())); sand.scale.set(rx+.35,rz+.35,1); sand.rotation.x=-Math.PI/2; sand.position.set(cx,.008,cz); sand.receiveShadow=true; g.add(sand);
  const wm=mtex('water',TX.water(),{color:'#BFE8FF'}); const w=new T.Mesh(new T.CircleGeometry(1,32),wm); w.scale.set(rx,rz,1); w.rotation.x=-Math.PI/2; w.position.set(cx,.02,cz); g.add(w); g.userData.water=wm;
  for(let i=0;i<9;i++){ const a=i/9*Math.PI*2+.3; const re=Cyl(.015,.02,.35+(i%3)*.08,mat('#5E9E33'),cx+Math.cos(a)*(rx+.15),0,cz+Math.sin(a)*(rz+.15),5); g.add(re); }
  for(let i=0;i<3;i++){ const lp=new T.Mesh(new T.CircleGeometry(.16,12),mat('#4FA83A')); lp.rotation.x=-Math.PI/2; lp.position.set(cx+(i-1)*rx*.45,.03,cz+(i%2?.3:-.25)*rz); g.add(lp); }
  const duck=G(Sph(.09,mat('#FFFFFF'),0,.06,0,1.3,.8,1),Sph(.055,mat('#FFFFFF'),.1,.15,0),Cone(.025,.06,mat('#F28C28'),.17,.12,0,6)); duck.children[2].rotation.z=-Math.PI/2; duck.position.set(cx,.02,cz); g.add(duck);
  g.userData.anim=t=>{ const a=t/6000; duck.position.set(cx+Math.cos(a)*rx*.55,.02+Math.sin(t/400)*.01,cz+Math.sin(a)*rz*.55); duck.rotation.y=-a; wm.map.offset.set(t/90000,t/120000); };
  SUR.push([cx-rx-.6,cx+rx+.6,cz-rz-.6,cz+rz+.6]); return g; }
// نهر متعرّج: شريط ماء يجري (الخامة تتحرك مع التيار) بضفاف رملية وقصب وجسر خشبي وبط
function strip(pts,w,y){ const P=[],U=[],I=[]; let len=0; pts.forEach((p,i)=>{ const q=pts[Math.min(i+1,pts.length-1)], o=pts[Math.max(i-1,0)]; let dx=q[0]-o[0], dz=q[1]-o[1]; const d=Math.hypot(dx,dz)||1; const nx=-dz/d, nz=dx/d;
    if(i) len+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]); const wi=Array.isArray(w)?w[i]:w, w0=Array.isArray(w)?w[0]:w; P.push(p[0]+nx*wi/2,y,p[1]+nz*wi/2, p[0]-nx*wi/2,y,p[1]-nz*wi/2); U.push(0,len/w0,1,len/w0); if(i) { const a=i*2-2; I.push(a,a+2,a+1, a+1,a+2,a+3); } });
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return g; }
// النهر بثلاث حالات: ٠ مجرى جاف مهجور، ١ بعد «مصنع مياه» (البئر المهجور مرمَّماً) تتجمع بركة فيها بط، ٢ بعد «شبكة مياه» أو «محطة تحلية المياه» يجري النهر وفيه بط ووز
function goose(){ const w=mat('#FFFFFF'), o=mat('#F28C28'); const g=G(Sph(.12,w,0,.08,0,1.4,.8,1), Cyl(.025,.03,.18,w,.12,.1,0,6), Sph(.05,w,.14,.3,0), Cone(.022,.07,o,.2,.27,0,6)); g.children[1].rotation.z=-.35; g.children[3].rotation.z=-Math.PI/2; return g; }
function river(xb,z0,z1,w,amp,seed,bridgeZ,wet=2,paved=false){ const g=new T.Group(); const pts=[]; const fx=z=>xb+amp*Math.sin(z*.22+seed)+amp*.45*Math.sin(z*.09+seed*2);
  for(let z=z0;z<=z1;z+=.4) pts.push([fx(z),z]);
  const bank=new T.Mesh(strip(pts,w+.9,.006),wet?mtex('sand',TX.sand()):mat('#C9B26A')); bank.receiveShadow=true; g.add(bank);
  const rg=new T.Group(); const rr=E.rng(seed*7+1);
  if(wet>=2){ const wt=M('riverTex',()=>{ const t=TX.water().clone(); t.needsUpdate=true; t.repeat.set(1,1); return t; });
    const wm=M('riverMat',()=>lin(new T.MeshToonMaterial({map:wt,gradientMap:TOON,color:'#BFE8FF'})));
    const water=new T.Mesh(strip(pts,w,.03),wm); water.receiveShadow=true; g.add(water);
    const birds=[0,1,2,3,4].map(i=>{ let d; if(i<3){ d=G(Sph(.09,mat('#FFFFFF'),0,.06,0,1.3,.8,1),Sph(.055,mat(i===1?'#2F8F4A':'#FFFFFF'),.1,.15,0),Cone(.025,.06,mat('#F28C28'),.17,.12,0,6)); d.children[2].rotation.z=-Math.PI/2; } else d=goose(); g.add(d); return d; });
    g.userData.anim=t=>{ wt.offset.y=-t/9000; birds.forEach((d,i)=>{ const z=z0+((t/(16000+i*2500)+i*.23)%1)*(z1-z0); const x=fx(z)+[-.2,.25,0,-.3,.3][i]; d.position.set(x,.04+Math.sin(t/600+i)*.008,z); d.rotation.y=-Math.PI/2; }); };
  } else { // مجرى جاف: طين متشقق وحصى وقصب يابس
    const bed=new T.Mesh(strip(pts,w,.02),mtex('dryBed',canvasTex('dryBed',128,128,(x,W,H)=>{ x.fillStyle='#A9875A'; x.fillRect(0,0,W,H); for(let i=0;i<60;i++){ x.fillStyle=i%2?'#9A7A4F':'#B8966A'; x.fillRect(Math.random()*W,Math.random()*H,6,4); } x.strokeStyle='#6E5434'; x.lineWidth=2.5; for(let i=0;i<26;i++){ x.beginPath(); let px=Math.random()*W, py=Math.random()*H; x.moveTo(px,py); for(let k=0;k<3;k++){ px+=(Math.random()-.5)*40; py+=(Math.random()-.5)*40; x.lineTo(px,py); } x.stroke(); } }))); bed.receiveShadow=true; g.add(bed);
    const pz=pts[Math.floor(pts.length*.6)][1]; pts.forEach((p,i)=>{ if(i%4) return; if(wet===1&&Math.abs(p[1]-pz)<3.6) return; const rk=rock(1.5+rr()*2); rk.position.set(p[0]+(rr()-.5)*w*.8,0,p[1]); rg.add(rk); if(i%12===0){ const lg=Cyl(.05,.06,.7,mtex('wood',TX.wood()),0,0,0,6); lg.rotation.z=Math.PI/2; lg.rotation.y=rr()*3; lg.position.set(p[0]+(rr()-.5)*w*.5,.05,p[1]); rg.add(lg); } });
    if(wet===1){ const k=Math.floor(pts.length*.6), p=pts[k]; const pd=pond(p[0],p[1],w*.85,3.2); g.add(pd);
      const bd=[0,1,2].map(i=>{ const d=i<2?G(Sph(.09,mat('#FFFFFF'),0,.06,0,1.3,.8,1),Sph(.055,mat(i?'#2F8F4A':'#FFFFFF'),.1,.15,0),Cone(.025,.06,mat('#F28C28'),.17,.12,0,6)):goose(); if(i<2) d.children[2].rotation.z=-Math.PI/2; g.add(d); return d; });
      g.userData.anim=t=>bd.forEach((d,i)=>{ const a=t/(9000+i*2000)+i*2.1; d.position.set(p[0]+Math.cos(a)*w*.5,.03,p[1]+Math.sin(a)*2.2); d.rotation.y=-a; }); }
  }
  // قصب وحجارة على الضفتين (أخضر إذا فيه ماء، يابس إذا جاف)
  const reed=mat(wet>=1?'#5E9E33':'#B59A62'); pts.forEach((p,i)=>{ if(i%3) return; const side=rr()<.5?-1:1, off=(w/2+.25+rr()*.2)*side; if(rr()<.55){ for(let k=0;k<3;k++) rg.add(Cyl(.015,.02,.3+rr()*.2,reed,p[0]+off+(k-1)*.06,0,p[1]+rr()*.2,5)); } else { const rk=rock(1+rr()); rk.position.set(p[0]+off,0,p[1]); rg.add(rk); } });
  if(wet>=2) for(let i=0;i<pts.length;i+=9){ const p=pts[i]; const lp=new T.Mesh(new T.CircleGeometry(.14,10),mat('#4FA83A')); lp.rotation.x=-Math.PI/2; lp.position.set(p[0]+(rr()-.5)*w*.6,.035,p[1]); rg.add(lp); }
  g.add(mergeStatic(rg));
  SUR.push(...pts.map(p=>[p[0]-w/2-.7,p[0]+w/2+.7,p[1]-.3,p[1]+.3]));
  if(bridgeZ!=null&&paved){ const bx=fx(bridgeZ); const br=new T.Group(); const L=w+1.3, cm=mat('#C9C3B8'); // جسر خرساني مزفلت بعد «طرق»
    br.add(Box(L,.1,1.0,cm,0,.06,0),Box(L,.012,.86,mtex('asphalt',TX.asphalt()),0,.16,0)); for(let q=-L/2+.2;q<L/2-.2;q+=.6) br.add(Box(.3,.004,.035,mat('#F2C94C'),q+.15,.172,0));
    for(const zz of [-.47,.47]){ br.add(Box(L,.14,.06,cm,0,.16,zz)); br.add(Box(L,.02,.07,mat('#E8E4DC'),0,.3,zz)); }
    for(const xx of [-w/4,w/4]) br.add(Box(.18,.12,.7,cm,xx,-.06,0)); for(const xx of [-L/2,L/2]) br.add(Box(.12,.2,1.0,cm,xx,0,0));
    br.position.set(bx,0,bridgeZ); g.add(br); }
  else if(bridgeZ!=null){ const bx=fx(bridgeZ); const br=new T.Group(); const L=w+1.1; br.add(Box(L,.06,1.0,mtex('wood',TX.wood()),0,.12,0)); for(const zz of [-.48,.48]){ br.add(Box(L,.04,.04,mtex('wood',TX.wood()),0,.38,zz)); for(let q=0;q<5;q++) br.add(Box(.05,.3,.05,mtex('wood',TX.wood()),-L/2+q*L/4,.1,zz)); }
    br.position.set(bx,0,bridgeZ); g.add(br); }
  g.userData.fx=fx; return g; }
// غابة كثيفة: أشجار متفاوتة على أرض أغمق
function forest(x0,z0,x1,z1,n,ks,seed,cut=null){ const r=E.rng(seed*13+3); const fg=new T.Group(); LOD=.45;
  const floor=new T.Mesh(new T.PlaneGeometry(x1-x0+1.5,z1-z0+1.5),mat('#5E9E3A')); floor.rotation.x=-Math.PI/2; floor.position.set((x0+x1)/2,.004,(z0+z1)/2); floor.receiveShadow=true;
  const cols=['#3F8F35','#4FA83A','#2F7A30','#5DB040','#3A8A3A'];
  for(let i=0;i<n;i++){ const x=x0+r()*(x1-x0), z=z0+r()*(z1-z0), kd=r(); if(cut!=null&&Math.abs(z-cut)<1.5) continue; let o; if(kd<.18) o=palm(1.2*ks); else if(kd<.86) o=tree((1.3+r()*1.1)*ks,cols[i%5],kd<.25); else o=bush(1.6*ks); o.position.set(x,0,z); o.rotation.y=r()*6; fg.add(o); }
  for(let i=0;i<n/5;i++){ const m=mushroom(); m.scale.setScalar(1.5*ks); m.position.set(x0+r()*(x1-x0),0,z0+r()*(z1-z0)); if(cut!=null&&Math.abs(m.position.z-cut)<1.2) continue; fg.add(m); }
  LOD=1; const mg=mergeStatic(fg); mg.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const g=new T.Group(); g.add(mg); SUR.push([x0-.5,x1+.5,z0-.5,z1+.5]); return g; }
// حدود «أطراف الحي»: سياج خشبي منخفض عند الطرف الخارجي للشريط الزراعي
function edgeBand(GG){ const g=new T.Group(); const a=-6, b=GG+6, wm=mtex('wood',TX.wood()); const L=b-a;
  for(const [x,z,ry] of [[a+L/2,a,0],[a+L/2,b,0],[a,a+L/2,Math.PI/2],[b,a+L/2,Math.PI/2]]){ const f=new T.Group(); for(let i=0;i<=L;i+=1) f.add(Box(.05,.28,.05,wm,-L/2+i,0,0)); f.add(Box(L,.035,.03,wm,0,.2,0),Box(L,.035,.03,wm,0,.1,0)); f.position.set(x,0,z); f.rotation.y=ry; g.add(f); }
  const out=new T.Group(); out.add(mergeStatic(g)); const sg=signSprite('🌾 أطراف الحي — للمزارع والحظائر','#2F6B57','#F4EDE3',.16); sg.position.set(GG/2,.55,b+.1); out.add(sg);
  return out; }
// البئر المهجور عند النهر ← ورشة ترميم ← «مصنع مياه» بخزان ومضخة وأنبوب إلى الحي
function waterSite(st,x,z){ const g=new T.Group(); const stone=mtex('stone',TX.stone()), wood=mtex('wood',TX.wood());
  if(st===0){ // بئر قديم: حلقة حجارة متهدمة وإطار خشبي مكسور ودلو وقصب يابس
    for(let i=0;i<9;i++){ if(i===3||i===4) continue; const a=i/9*6.28; g.add(Box(.2,.16+(i%3)*.05,.13,stone,Math.cos(a)*.32,0,Math.sin(a)*.32)); }
    g.add(Cyl(.24,.24,.02,mat('#4A3A2A'),0,.02,0,14));
    const p1=Box(.05,.6,.05,wood,-.4,0,0), p2=Box(.05,.42,.05,wood,.4,0,0); p2.rotation.z=.5; p2.position.x=.5; g.add(p1,p2);
    const bm=Box(.7,.05,.05,wood,-.05,.55,0); bm.rotation.z=-.35; g.add(bm); const bk=Cyl(.07,.05,.1,mat('#7A6A55'),.45,0,.3,8); bk.rotation.z=1.3; g.add(bk);
    for(let i=0;i<6;i++){ const rk=rock(1+(i%3)*.5); rk.position.set(-.6+i*.25,0,.5+(i%2)*.15); g.add(rk); }
    for(let i=0;i<5;i++) g.add(Cyl(.012,.016,.32,mat('#B59A62'),-.55+i*.06,0,-.45,5));
    const sg=signSprite('🕳️ بئر مهجور','#7A6A55','#FFF6E2',.18); sg.position.set(0,.95,0); g.add(sg);
  } else if(st===1){ const c=construction(1.4,false); c.position.set(-.7,0,-.7); g.add(c); const sg=signSprite('🔨 ترميم البئر ← مصنع مياه','#9B5B2E','#FFF6E2',.18); sg.position.set(0,1.25,0); g.add(sg);
  } else { // المصنع: مبنى صغير وخزان أزرق ومضخة بعجلة تدور
    g.add(Box(1.5,.05,1.4,mtex('padSoil',TX.path(),{color:'#E9D7B4'}),0,0,0));
    g.add(Box(.7,.5,.55,mat('#EAF3F8'),-.3,0,-.3),Box(.76,.06,.6,mat('#2F7FB8'),-.3,.5,-.3),Box(.18,.28,.02,mat('#2F7FB8'),-.3,0,-.02));
    g.add(Cyl(.26,.26,.6,mat('#4FA3D9'),.4,0,-.25,14),Cyl(.27,.27,.04,mat('#2F7FB8'),.4,.6,-.25,14),Cyl(.27,.27,.04,mat('#2F7FB8'),.4,.3,-.25,14));
    for(let i=0;i<9;i++){ const a=i/9*6.28; if(i===3||i===4) continue; g.add(Box(.18,.22,.12,stone,-.25+Math.cos(a)*.22,0,.38+Math.sin(a)*.22)); }
    g.add(Cyl(.17,.17,.02,mat('#5FB0E8'),-.25,.18,.38,12));
    const wh=new T.Group(); for(let i=0;i<4;i++){ const sp=Box(.03,.36,.03,mat('#5E6A74'),0,-.18,0); sp.rotation.z=i*Math.PI/4; wh.add(sp); } wh.add(new T.Mesh(new T.TorusGeometry(.18,.02,6,16),mat('#5E6A74'))); wh.position.set(.25,.42,.38); g.add(wh, Box(.05,.42,.05,mat('#5E6A74'),.25,0,.32));
    const drop=Sph(.035,mat('#7CC8F2'),-.25,.3,.38); g.add(drop);
    g.userData.anim=t=>{ wh.rotation.z=t/500; drop.position.y=.32-((t/700)%1)*.14; };
    const sg=signSprite('💧 مصنع مياه','#2F7FB8','#FFFFFF',.2); sg.position.set(0,1.15,0); g.add(sg);
  }
  g.position.set(x,0,z); return g; }
// خط أنابيب مصنع المياه: من المصنع إلى حافة الطريق، ثم بمحاذاة الطريق شرقاً إلى الحي وغرباً فوق الجسر إلى المدينة
function waterPipe(wx,wz,rd){ const g=new T.Group(), sp=new T.Group(), pm=mat('#3D8FD1'), cm=mat('#C9C3B8'), vm=mat('#E8463A'); const zp=rd.z+rd.w/2+.2, y=.13;
  const run=(xa,xb,z,yy=y)=>{ if(xb-xa<.05) return; const p=Cyl(.05,.05,xb-xa,pm,0,0,0,10); p.rotation.z=Math.PI/2; p.position.set((xa+xb)/2,yy,z); g.add(p); };
  const saddles=(xa,xb,z)=>{ for(let x=xa+.3;x<xb;x+=1) g.add(Box(.12,.09,.16,cm,x,0,z)); };
  const valve=(x,z)=>{ const v=new T.Mesh(new T.TorusGeometry(.07,.015,6,12),vm); v.position.set(x,y+.14,z); g.add(v, Cyl(.015,.015,.12,mat('#5E6A74'),x,y,z,6), Box(.14,.1,.14,mat('#2F7FB8'),x,y-.05,z)); };
  // نزول من المصنع إلى حافة الطريق
  { const z0=zp, z1=wz-.72; const p=Cyl(.05,.05,z1-z0,pm,0,0,0,10); p.rotation.x=Math.PI/2; p.position.set(wx,y,(z0+z1)/2); g.add(p); for(let z=z0+.4;z<z1;z+=1) g.add(Box(.16,.09,.12,cm,wx,0,z)); g.add(Sph(.075,pm,wx,y-.07,zp)); valve(wx,zp+.6); }
  // شرقاً إلى الطريق المحيط بالحي (يتقطع تحت المباني)
  let st=null; const occ=rd.occ, cell=x=>occ[Math.floor(x)+','+Math.floor(zp)];
  for(let x=wx;x<rd.x1;x+=.5){ const free=!cell(x); if(free&&st==null) st=x; if(!free&&st!=null){ run(st,x,zp); saddles(st,x,zp); st=null; } } if(st!=null){ run(st,rd.x1,zp); saddles(st,rd.x1,zp); }
  { const jx=rd.x1-.35; g.add(Box(.34,.26,.3,mat('#EAF3F8'),jx,0,zp+.05),Box(.38,.04,.34,mat('#2F7FB8'),jx,.26,zp+.05)); const t=signSprite('💧 للحي','#2F7FB8','#FFFFFF',.14); t.position.set(jx,.62,zp+.05); sp.add(t); }
  // غرباً: إلى الجسر، ثم بمحاذاة جانبه، ثم عبر الغابة إلى المدينة
  const e=rd.bx+rd.rw/2+.55, wv=rd.bx-rd.rw/2-.55; run(e,wx,zp); saddles(e,wx,zp);
  run(wv,e,rd.z+.56,.15); for(let x=wv+.2;x<e;x+=.45) g.add(Box(.04,.06,.08,mat('#5E6A74'),x,.12,rd.z+.53));
  { const p=Cyl(.05,.05,zp-rd.z-.56,pm,0,0,0,8); p.rotation.x=Math.PI/2; p.position.set(e,y,(zp+rd.z+.56)/2); g.add(p); const q=p.clone(); q.position.x=wv; g.add(q); }
  run(rd.xw,wv,zp); saddles(rd.xw,wv,zp); for(let x=wv-4;x>rd.xw+2;x-=8) valve(x,zp);
  const t=signSprite('💧 خط مياه المدينة','#2F7FB8','#FFFFFF',.16); t.position.set(wv-2.2,.55,zp+.25); sp.add(t);
  sp.add(mergeStatic(g)); return sp; }
function farmSurround(r,a,b,seed,k=1,wet=2,s=null){ SUR=[]; const g=new T.Group(); const L=b-a;
  const rx=a-3.4*k, rv=river(rx,a-16*k,b+16*k,1.6*k,.8*k,seed%7+1,a+L*.5,wet,false); /* الجسر الخشبي الأصلي يبقى دائماً */ g.add(rv);
  // موقع البئر المهجور على ضفة النهر القريبة من الحي (يصير «مصنع مياه»)
  if(s){ const wz=a+L*.5+3.2*k, wx=rv.userData.fx(wz)+1.6*k+.75; g.userData.wsite=[wx,wz]; SUR.push([wx-1,wx+1,wz-1,wz+1]); }
  // طريق الحي إلى المدينة: من الطريق المحيط، فوق الجسر، ثم عبر الغابة غرباً حتى المدينة (لا يمر تحت مزارع الأطراف)
  const RZ=a+L*.5, RW=.86;
  { const x1=s?-1.3:a, occ=s?E.occupied(s):{}; if(s) (s.fields||[]).forEach(f=>{ for(let i=0;i<E.fsz(f);i++)for(let j=0;j<E.fsz(f);j++) occ[(f.x+i)+','+(f.y+j)]=1; });
    const paved=s&&E.has(s,'طرق'), bx=rv.userData.fx(RZ), w=1.6*k, xw=rx-40*k, rg=new T.Group();
    const surf=paved?mtex('asphalt',TX.asphalt()):mtex('path',TX.path()), edgeM=mat(paved?'#F4F1EA':'#B79A6A'), lineM=mat('#F2C94C');
    const seg=(xa,xb)=>{ if(xb-xa<.05) return; const c=(xa+xb)/2, l=xb-xa; const r0=Box(l,.014,RW,surf,c,0,RZ); r0.castShadow=false; rg.add(r0);
      if(paved){ rg.add(Box(l,.004,.04,edgeM,c,.014,RZ-RW/2+.05),Box(l,.004,.04,edgeM,c,.014,RZ+RW/2-.05)); for(let q=xa+.15;q<xb-.2;q+=.6) rg.add(Box(.3,.004,.035,lineM,q+.15,.014,RZ)); }
      else for(const dz of [-.18,.18]) rg.add(Box(l,.004,.07,mat('#9C7F55'),c,.014,RZ+dz)); };
    // شرق النهر: من الضفة إلى الطريق المحيط، يتقطع عند المباني والحقول
    let st=null; for(let x=bx+w/2+.5;x<x1;x+=.5){ const free=!occ[Math.floor(x)+','+Math.floor(RZ)]; if(free&&st==null) st=x; if(!free&&st!=null){ seg(st,x); st=null; } } if(st!=null) seg(st,x1);
    // غرب النهر: عبر الغابة إلى المدينة
    seg(xw,bx-w/2-.5);
    if(wet>=2&&s) for(let x=bx+w/2+1.2;x<x1-.3;x+=2.2){ if(occ[Math.floor(x)+','+Math.floor(RZ)]) continue; const mh=Cyl(.11,.11,.012,mat('#2F7FB8'),x,.014,RZ-RW/2-.16,12); rg.add(mh); }
    g.add(mergeStatic(rg)); SUR.push([xw,bx+w,RZ-RW/2-.3,RZ+RW/2+.3]);
    // لوحتا الاتجاه: عند مدخل الحي وفي طرف الغابة
    const cy=s&&E.city(s.city), cn=cy?'مدينة '+cy.name:'المدينة';
    const sg1=signSprite('🏙️ ← '+cn,'#2F6B57','#F4EDE3',.2); sg1.position.set(Math.min(x1-.6,bx+w/2+2.2),.75,RZ-RW/2-.25); g.add(sg1, Cyl(.025,.025,.6,mtex('wood',TX.wood()),sg1.position.x,0,RZ-RW/2-.25,6));
    const sg2=signSprite('🏙️ '+cn+' — الطريق إلى المدينة','#2F6B57','#F4EDE3',.22); sg2.position.set(rx-13*k,.85,RZ-RW/2-.3); g.add(sg2, Cyl(.03,.03,.7,mtex('wood',TX.wood()),rx-13*k,0,RZ-RW/2-.3,6));
    g.userData.road={z:RZ,w:RW,bx,rw:w,xw,x1,occ}; }
  g.add(forest(a-1*k,a-11*k,b+1*k,a-3.2*k,Math.round(110*k*.9),k,seed));
  g.add(forest(rx-12*k,a-6*k,rx-2.2*k,b+8*k,Math.round(80*k*.9),k,seed+5,a+L*.5));
  const fg=new T.Group();
  fg.add(field(b+1.6*k,a+L*.18,3.4*k,2.6*k,'veg',r));
  fg.add(field(a+L*.12,b+1.6*k,3.2*k,2.4*k,'wheat',r));
  fg.add(field(b+1.6*k,b+1.6*k,2.6*k,2.6*k,'pumpkin',r));
  for(let i=0;i<4;i++){ const h=hayBale(); h.scale.setScalar(1.8*k); h.position.set(a+L*.12+3.6*k+i%2*.4*k,0,b+1.8*k+(i>>1)*.5*k); fg.add(h); }
  const mf=mergeStatic(fg); mf.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.add(mf); return g; }

// ---------- مشهد الحي ----------
function island(x0,x1,topMat){ // مرج أخضر ممتد حتى الأفق (بلا حواف عائمة)
  const g=new T.Group(); const c=(x0+x1)/2, L=400; const gm=M('meadow',()=>{ const t=TX.grass().clone(); t.needsUpdate=true; t.repeat.set(L/2,L/2); return lin(new T.MeshToonMaterial({map:t,gradientMap:TOON,color:'#B3D68A'})); });
  const top=new T.Mesh(new T.PlaneGeometry(L,L),gm); top.rotation.x=-Math.PI/2; top.position.set(c,-.012,c); top.receiveShadow=true; g.add(top); return g; }
// ---------- الزرع الموزّع ----------
function rose(seed=0){ const g=new T.Group(); g.add(Sph(.075,mat('#3E8E2E'),0,.07,0,1.2,.8,1.2)); const cs=['#E8263A','#FF6B8A','#E8263A','#FFFFFF']; const c=cs[seed%4];
  for(let i=0;i<5;i++){ const a=i/5*6.28+seed; g.add(Sph(.026,mat(c),Math.cos(a)*.055,.12+(i%2)*.02,Math.sin(a)*.055)); } return g; }
// حقل الأطراف: تربة محروثة ومحصول يكبر حتى ينضج (قمح، خضار، فواكه، برسيم)
function cropTile(f,i,live=true){ const g=new T.Group(); const z=E.fsz(f); const soil=Box(z-.06,.05,z-.06,mtex('tilled',TX.tilled()),z/2,0,z/2); soil.castShadow=false; g.add(soil);
  // حافة ترابية حول الحقل
  for(const [x,zz,w,d] of [[z/2,.02,z,.05],[z/2,z-.02,z,.05],[.02,z/2,.05,z],[z-.02,z/2,.05,z]]) g.add(Box(w,.07,d,mat('#9A6B3F'),x,0,zz));
  const cells=[]; const r=E.rng(i*31+7);
  for(let ci=0;ci<z;ci++) for(let cj=0;cj<z;cj++){ const cg=new T.Group(); cg.position.set(ci+.5,0,cj+.5); g.add(cg); cells.push(cg); const P=(x,zz)=>[x-.5,zz-.5];
    if(f.k==='wheat'){ const gm=mat('#E8C14A'), sm=mat('#C9A23A'); for(let a=0;a<4;a++) for(let b=0;b<4;b++){ const [x,zz]=P(.17+a*.22+(r()-.5)*.05,.17+b*.22+(r()-.5)*.05); cg.add(Cyl(.012,.014,.32,sm,x,.05,zz,5),Sph(.03,gm,x,.39,zz,.8,1.6,.8,6)); } }
    else if(f.k==='veg'){ for(let a=0;a<3;a++) for(let b=0;b<4;b++){ const [x,zz]=P(.2+a*.3,.15+b*.23); cg.add(Sph(.07,mat(['#4FA83A','#5DB040','#3F8F35'][(a+b)%3]),x,.06,zz,1,.7,1,7)); if((a+b)%2) cg.add(Sph(.035,mat('#F28C28'),x+.05,.05,zz,1,1,1,6)); } }
    else if(f.k==='fruit'){ const [x,zz]=[0,0]; cg.add(Cyl(.035,.045,.3,mat('#8A5A35'),x,.05,zz,6),Sph(.26,mat('#4FA83A'),x,.45,zz,1,.85,1,9)); for(let q=0;q<6;q++){ const a=q*1.05+r(); cg.add(Sph(.04,mat((i+ci+cj)%2?'#E8463A':'#F2A33A'),x+Math.cos(a)*.22,.45+((q%3)-1)*.08,zz+Math.sin(a)*.22,1,1,1,6)); } }
    else { for(let a=0;a<4;a++) for(let b=0;b<4;b++){ const [x,zz]=P(.14+a*.24,.14+b*.24); cg.add(Sph(.075,mat(['#6CC04A','#5DB040'][(a+b)%2]),x,.05,zz,1,.6,1,6)); } } }
  const spr=live?signSprite(E.CROPS.find(c=>c.k===f.k).em,'#2F6B57','#FFF6E2',.3):null; if(spr){ spr.position.set(z/2,.95,z/2); spr.visible=false; g.add(spr); }
  const upd=()=>{ const k=E.fieldRipe(f); for(const cg of cells) cg.scale.set(.6+.4*k,.15+.85*k,.6+.4*k); if(spr) spr.visible=k>=1; };
  upd(); if(live){ g.userData.anim=t=>{ if(((t/500)|0)%2===0) upd(); }; g.userData.pick={kind:'field',f}; }
  g.position.set(f.x,0,f.y); return g; }
function plantObj(k,i){ if(k==='rose'){ const r=rose(i); r.scale.setScalar(1.7); return r; } if(k==='tree'){ const t=tree(.75,'#4FA83A',i%3===0); return t; } if(k==='palm') return palm(.7); const f=flowers(i); f.scale.setScalar(1.6); return f; }
function decoOf(s){ if(s.deco) return s.deco; if(!s.ai) return []; // أحياء الطلاب الآليين: توزيع تلقائي ثابت
  const r=E.rng(s.id*31+5), out=[], G=E.grid(s), occ=E.occupied(s); E.PLANTS.forEach(p=>{ if(!E.has(s,p.by)) return; for(let i=0,t=0;i<p.q&&t<200;t++){ const x=Math.floor(r()*G*2)/2+.25, y=Math.floor(r()*G*2)/2+.25; if(E.isStreet(s,Math.floor(x),Math.floor(y))||occ[Math.floor(x)+','+Math.floor(y)]||out.some(d=>Math.hypot(d.x-x,d.y-y)<.3)) continue; out.push({k:p.k,x,y}); i++; } }); return out; }

// ---------- المصانع: إنتاج يتكدّس عند الشارع وشاحنة تشحنه ----------
const CARGO={'مصنع بلك':'#B8B2A6','كسارة':'#A89F92','مصنع أسمنت':'#E2DCD0','مصنع حديد':'#6E7B88','ورشة حدادة':'#7A8794','ورشة نجارة':'#B97A42','مصنع أسفلت':'#3A3A3A','مصنع أنابيب':'#9FB3C2','مصنع زجاج':'#BFE6F5','محطة خلط خرسانة':'#C7C2B8','مطحنة دقيق':'#FFF2D6','مسلخ':'#E8E2D6','معمل ألبان':'#FFFFFF','مصنع تمور':'#8A3E14','مشغل خياطة':'#E8463A'};
const cargoCol=n=>CARGO[n]||'#C98A4B';
// أقرب خلية شارع ملاصقة للمبنى (نقطة التحميل)
function loadSpot(s,b){ const Gs=E.grid(s); let best=null; for(let i=-1;i<=b.sz;i++)for(let j=-1;j<=b.sz;j++){ const edge=(i===-1||i===b.sz)!==(j===-1||j===b.sz); if(!edge) continue; const x=b.x+i,y=b.y+j; if(x<0||y<0||x>=Gs||y>=Gs||!E.isStreet(s,x,y)) continue;
    const cx=b.x+b.sz/2, cy=b.y+b.sz/2, d=Math.hypot(x+.5-cx,y+.5-cy); if(!best||d<best.d) best={x,y,d,nx:Math.sign(x+.5-cx)*(i===-1||i===b.sz?1:0),ny:Math.sign(y+.5-cy)*(j===-1||j===b.sz?1:0)}; } return best; }
function productionYard(s,b){ const sp=loadSpot(s,b); if(!sp) return null; const g=new T.Group(); const col=cargoCol(b.n);
  // المنصة على حافة المبنى المطلة على الشارع
  const px=b.sz/2+sp.nx*(b.sz/2-.17), pz=b.sz/2+sp.ny*(b.sz/2-.17); const pal=Box(.34,.03,.34,mtex('wood',TX.wood()),px,.05,pz); g.add(pal);
  const units=[]; for(let k=0;k<12;k++){ const L=Math.floor(k/9), q=k%9; const u=Box(.1,.07,.1,mat(col),px-.105+(q%3)*.105,.08+L*.07,pz-.105+Math.floor(q/3)*.105); u.visible=false; g.add(u); units.push(u); }
  // آلة الكبس/التصنيع: مكبس يصعد وينزل ويخرج قطعة كل دورة
  const mx=px-sp.ny*.3, mz=pz-sp.nx*.3; const base=Box(.2,.12,.2,mat('#E8A33D'),mx,.05,mz); const ram=Box(.12,.1,.12,mat('#5E6A74'),mx,.24,mz); const post=Box(.04,.3,.04,mat('#5E6A74'),mx,.05,mz-.09); g.add(base,ram,post);
  g.userData.crop=(t,ripe)=>{ const n=Math.max(2,Math.round(Math.min(1,ripe)*12)); units.forEach((u,k)=>u.visible=k<n); ram.position.y=.24+.12-Math.abs(Math.sin(t/380))*.12; };
  return g; }
function truck(col){ const g=new T.Group(); g.add(Box(.14,.13,.17,mat('#E8463A'),.13,.03,0)); g.add(Box(.02,.06,.15,GLASS,.205,.1,0)); g.add(Box(.3,.04,.18,mat('#5E5A55'),-.06,.03,0));
  for(const [x,z] of [[.13,.09],[.13,-.09],[-.12,.09],[-.12,-.09]]){ const w=new T.Mesh(new T.CylinderGeometry(.035,.035,.03,10),mat('#2B2B2B')); w.rotation.x=Math.PI/2; w.position.set(x,.035,z); g.add(w); }
  const cargo=new T.Group(); for(let k=0;k<6;k++) cargo.add(Box(.085,.06,.075,mat(col),-.15+(k%3)*.09,.07+Math.floor(k/3)*.0,-.04+Math.floor(k/3)*.085)); for(let k=0;k<3;k++) cargo.add(Box(.085,.06,.075,mat(col),-.15+k*.09,.13,0)); g.add(cargo); g.userData.cargo=cargo; return g; }
function shipTrip(s,b,sp){ const Gs=E.grid(s); const SL=E.streetLines(Gs); const vert=SL.includes(sp.x); // الشارع عمودي (x ثابت)
  const L=vert?sp.x:sp.y; const cand=world_gates.filter(gt=>vert?(Math.abs(gt.x-(L+.5))<.01&&gt.dy):(Math.abs(gt.y-(L+.5))<.01&&gt.dx));
  const lx=sp.x+.5-sp.nx*.22, ly=sp.y+.5-sp.ny*.22; if(!cand.length) return null;
  const gt=cand.sort((a,c)=>Math.hypot(a.x-lx,a.y-ly)-Math.hypot(c.x-lx,c.y-ly))[0]; const police=E.city(s.city).bld.some(x=>x.n==='مركز شرطة'&&x.st==='done'); const w=police?1400:0;
  const ring=gt.dy?[gt.ox+3,gt.oy]:[gt.ox,gt.oy+3];
  return {path:[[ring[0],ring[1],0],[gt.ox,gt.oy,0],[gt.x,gt.y,w,gt],[lx,ly,4200],[gt.x,gt.y,w,gt],[gt.ox,gt.oy,0],[ring[0],ring[1],0]],loadI:3}; }

function buildHay(s,own){
  const g=new T.Group(); const Gs=E.grid(s), L=E.lvlOf(s), nextG=E.GRID[Math.min(6,L+1)], GG=Math.max(Gs,nextG); const has=n=>E.has(s,n);
  const x0=-3.4, x1=GG+3.2; const gm=mtex('grass',TX.grass()); gm.map.repeat.set((x1-x0)/2,(x1-x0)/2); g.add(island(x0,x1,gm));
  // التربة الخام: مربعات مرفوعة مثل أحواض المزرعة السعيدة
  const green=['شجر','حديقة الحي','زخرفة الطرق'].filter(has).length;
  const soilTop=mtex('soil',TX.soil());
  const SL=E.streetLines(Gs), isSt=(i,j)=>SL.includes(i)||SL.includes(j); let nPlots=0; for(let i=0;i<Gs;i++)for(let j=0;j<Gs;j++) if(!isSt(i,j)) nPlots++;
  // أرض البناء الفارغة: عشب مشذّب بمربعات فاتحة وغامقة، وتحت كل مبنى قاعدة تراب
  const pad={}; s.bld.forEach(b=>{ if(b.sz) for(let i=0;i<b.sz;i++)for(let j=0;j<b.sz;j++) pad[(b.x+i)+','+(b.y+j)]=1; });
  const lawnA=mtex('lawnA',TX.lawn(),{color:'#8CC65E'}), lawnB=mtex('lawnB',TX.lawn(),{color:'#7AB650'});
  const cells=[[],[]]; for(let i=0;i<Gs;i++)for(let j=0;j<Gs;j++){ if(isSt(i,j)||pad[i+','+j]) continue; cells[(i+j)%2].push([i,j]); }
  const m4=new T.Matrix4(); cells.forEach((cs,q)=>{ if(!cs.length) return; const im=new T.InstancedMesh(new T.BoxGeometry(1,.02,1),q?lawnB:lawnA,cs.length); im.receiveShadow=true; cs.forEach(([i,j],k)=>{ m4.makeTranslation(i+.5,.01,j+.5); im.setMatrixAt(k,m4); }); g.add(im); });
  s.bld.forEach(b=>{ if(!b.sz) return; const p=Box(b.sz-.04,.035,b.sz-.04,mtex('padSoil',TX.path(),{color:'#F2DDB5'}),b.x+b.sz/2,0,b.y+b.sz/2); p.castShadow=false; g.add(p); });
  // شوارع الحي الداخلية: ترابية حتى يُبنى «طرق»
  const paved=has('طرق'); const stM=paved?mtex('asphalt',TX.asphalt()):mtex('dirtroad',canvasTex('dirtroad',256,256,(x,w,h)=>{ x.fillStyle='#C9A26B'; x.fillRect(0,0,w,h); noise(x,w,h,900,['#BB935C','#D6B27C','#B0874F'],1,3); x.strokeStyle='rgba(120,85,45,.45)'; x.lineWidth=7; x.beginPath(); x.moveTo(70,0); x.lineTo(70,h); x.moveTo(186,0); x.lineTo(186,h); x.stroke(); noise(x,w,h,40,['#A89C88','#9E927E'],2,4); }));
  for(const L of SL){ const a=Box(.96,.03,Gs,stM,L+.5,0,Gs/2); a.castShadow=false; g.add(a); const b=Box(Gs,.03,.96,stM,Gs/2,0,L+.5); b.castShadow=false; b.rotation.y=0; g.add(b);
    if(paved){ const lm=mat('#FFF6E2'); for(let t=.3;t<Gs;t+=.8){ if(SL.some(q=>t>q-.2&&t<q+1.2)) continue; g.add(Box(.04,.005,.32,lm,L+.5,.035,t),Box(.32,.005,.04,lm,t,.035,L+.5)); } }
    if(paved&&has('أرصفة')){ const cm=mtex('stone',TX.stone(),{color:'#F2E3C2'}); g.add(Box(.06,.06,Gs,cm,L+.03,0,Gs/2),Box(.06,.06,Gs,cm,L+.97,0,Gs/2),Box(Gs,.06,.06,cm,Gs/2,0,L+.03),Box(Gs,.06,.06,cm,Gs/2,0,L+.97)); }
    if(has('تركيب إنارات')) for(let t=1;t<Gs;t+=2.5){ for(const [x,z] of [[L+.08,t],[t,L+.08]]){ const sl=AF('city/streetlight',.22,x,z,0,0,.8); g.add(sl?G(sl,Sph(.045,LAMP,x,.76,z)):G(Cyl(.02,.03,.8,mat('#4A6070'),x,0,z,8),Sph(.06,LAMP,x,.82,z))); } } }
  if(has('إشارات')) SL.forEach(a=>SL.forEach(b=>{ const tl=AF('city/trafficlight_A',.2,a+.1,b+.1,0,0,.8); if(tl) g.add(tl); }));
  // أوتاد وأرقام مناطق البناء
  E.zones(s).forEach((zn,i)=>{ for(const [x,z] of [[zn.x0+.05,zn.y0+.05],[zn.x1+.95,zn.y0+.05],[zn.x0+.05,zn.y1+.95],[zn.x1+.95,zn.y1+.95]]){ g.add(Box(.04,.22,.04,mtex('wood',TX.wood()),x,0,z)); g.add(Box(.05,.04,.05,mat('#E8463A'),x,.2,z)); }
    if(!s.bld.some(b=>b.sz&&b.x>=zn.x0&&b.x<=zn.x1&&b.y>=zn.y0&&b.y<=zn.y1)){ const lab=signSprite('منطقة بناء '+E.ar(i+1),'#9B5B2E','#FFF6E2',.22); lab.position.set((zn.x0+zn.x1+1)/2,.35,(zn.y0+zn.y1+1)/2); g.add(lab); } });
  const frame=Box(Gs+.1,.02,Gs+.1,mtex('soilD',TX.path(),{color:'#D9C49A'}),Gs/2,-.01,Gs/2); frame.castShadow=false; g.add(frame);
  if(nextG>Gs){ // أرض التوسعة المقفلة: عشب بري وصخور ولافتة
    const r=E.rng(s.id*3+L); for(let q=0;q<14;q++){ const x=Gs+r()*(nextG-Gs), z=r()*nextG; const o=q%3?bush(.8):rock(1.2); o.position.set(x,0,z); g.add(o); } for(let q=0;q<10;q++){ const x=r()*Gs, z=Gs+r()*(nextG-Gs); const o=q%3?bush(.8):rock(1.2); o.position.set(x,0,z); g.add(o); }
    const sg=signSprite('🔒 تتسع الأرض عند «'+E.LEVELS[Math.min(6,L+1)].n+'»','#9B5B2E','#FFF6E2',.32); sg.position.set(Gs+(nextG-Gs)/2,.55,nextG*.5); g.add(sg); }
  // الطريق المحيط
  const rr=-1.3, RL=Gs+2.6;
  if(has('طرق')){ const am=mtex('asphalt',TX.asphalt()); for(const [x,z,w,d] of [[rr+RL/2,rr+.45,RL,.9],[rr+RL/2,rr+RL-.45,RL,.9],[rr+.45,rr+RL/2,.9,RL],[rr+RL-.45,rr+RL/2,.9,RL]]){ const r=Box(w,.04,d,am,x,0,z); r.receiveShadow=true; r.castShadow=false; g.add(r); }
    const lm=mat('#FFF6E2'); for(let i=.5;i<RL-.4;i+=.8){ g.add(Box(.32,.005,.04,lm,rr+i,.04,rr+.45),Box(.32,.005,.04,lm,rr+i,.04,rr+RL-.45),Box(.04,.005,.32,lm,rr+.45,.04,rr+i),Box(.04,.005,.32,lm,rr+RL-.45,.04,rr+i)); }
    if(has('أرصفة')){ const cm=mtex('stone',TX.stone(),{color:'#F2E3C2'}); for(const [x,z,w,d] of [[rr+RL/2,rr+.95,RL-1.8,.12],[rr+RL/2,rr+RL-.95,RL-1.8,.12],[rr+.95,rr+RL/2,.12,RL-1.8],[rr+RL-.95,rr+RL/2,.12,RL-1.8]]) g.add(Box(w,.07,d,cm,x,0,z)); }
    if(has('شبكة صرف')) for(let i=1;i<RL;i+=3){ const mh=new T.Mesh(new T.CircleGeometry(.12,16),mat('#4F4B47',{metalness:.5})); mh.rotation.x=-Math.PI/2; mh.position.set(rr+i,.045,rr+.45); g.add(mh); }
  } else { const pm=mtex('path',TX.path()); for(const [x,z,w,d] of [[rr+RL/2,rr+.45,RL,.7],[rr+RL/2,rr+RL-.45,RL,.7],[rr+.45,rr+RL/2,.7,RL],[rr+RL-.45,rr+RL/2,.7,RL]]) g.add(Box(w,.02,d,pm,x,0,z)); }
  // السياج / السور
  const wallH=has('سور الحي')?.36:.22, fc=has('سور الحي')?'#FFFFFF':'#FFF6E2';
  // السور ينقطع عند كل شارع: بوابة لكل طرف شارع، ولا يقطع السور شارعاً أبداً
  const gaps=[...SL.map(L=>[L,L+1])]; const segs=[]; let st0=-.15; gaps.sort((a,b)=>a[0]-b[0]).forEach(([a,b])=>{ segs.push([st0,a]); st0=b; }); segs.push([st0,Gs+.15]);
  for(const [a,b] of segs){ if(b-a<.1) continue; const len=b-a;
    const t=fence(len,'x',fc,wallH); t.position.set(a,0,-.15); g.add(t); const bo=fence(len,'x',fc,wallH); bo.position.set(a,0,Gs+.15); g.add(bo);
    const l=fence(len,'z',fc,wallH); l.position.set(-.15,0,a); g.add(l); const ri=fence(len,'z',fc,wallH); ri.position.set(Gs+.15,0,a); g.add(ri); }
  // البوابات ونقاط التفتيش (تظهر إذا بُني «مركز شرطة» في المدينة)
  const police=E.city(s.city).bld.some(b=>b.n==='مركز شرطة'&&b.st==='done'); const gates=hayGates(s); world_gates=[];
  gates.forEach(gt=>{ const gp=new T.Group(); const pm=mat(has('سور الحي')?'#E9DDC8':'#B9773E'); gp.add(Box(.08,wallH+.18,.08,pm,-.5,0,0),Box(.08,wallH+.18,.08,pm,.5,0,0)); 
    if(police){ gp.add(Box(.22,.3,.22,mat('#F4F6F8'),.72,0,-.15),Box(.26,.04,.26,mat('#2E5A7A'),.72,.3,-.15)); const arm=new T.Group(); arm.position.set(-.45,.22,0); arm.add(Box(.9,.03,.03,mat('#E8463A'),.45,0,0)); gp.add(arm); const gd=person({col:'#2E5A7A',shemagh:'#2E5A7A'}); gd.position.set(.72,0,.12); gp.add(gd); gt.arm=arm; }
    gp.position.set(gt.x,0,gt.y); gp.rotation.y=gt.rot; g.add(gp); world_gates.push(gt); });
  // ديكور خارج السياج
  const r=E.rng(s.id*13+7); const ctxG=null; /* محيط الحي: الريف الطبيعي (نهر وغابات وحقول) كما كان؛ المدينة وأحياؤها في تبويب المدينة */ if(ctxG){ g.add(ctxG); SUR=[]; g.add(marginFarm(s,false)); } else { const cy=E.city(s.city), cdone=n=>cy&&cy.bld.some(b=>b.n===n&&b.st==='done'); const wet=(has('شبكة مياه')||cdone('محطة تحلية المياه'))?2:has('مصنع مياه')?1:0; const fs=farmSurround(r,-6.6,GG+6.6,s.id,1,wet,s); g.add(fs);
    if(fs.userData.wsite){ const [wx,wz]=fs.userData.wsite, wb=s.bld.find(b=>b.n==='مصنع مياه'), wst=wb?(wb.st==='done'?2:1):0; const occ=E.occupied(s); (s.fields||[]).forEach(f=>{ for(let i=0;i<E.fsz(f);i++)for(let j=0;j<E.fsz(f);j++) occ[(f.x+i)+','+(f.y+j)]=1; });
      const ws=waterSite(wst,wx,wz); if(wst===2&&fs.userData.road) g.add(waterPipe(wx,wz,fs.userData.road)); ws.traverse(o=>{ if(o.isMesh) o.userData.pick=wb?{kind:'bld',b:wb}:{kind:'wsite'}; }); ws.userData.pick=wb?{kind:'bld',b:wb}:{kind:'wsite'}; g.add(ws);
      if(own&&wb&&wb.st==='done'&&E.incOf(s,wb)>0){ const bub=dynSprite(160,150,.5); bub.position.set(wx,1.15,wz); bub.userData.bub=wb; bub.visible=false; g.add(bub); bubbles.push(bub); } } g.add(edgeBand(GG)); } LOD=.45; const dg=new T.Group(); const X0=ctxG?-2.5:-18, X1=ctxG?GG+2.5:GG+18; for(let q=0;q<(ctxG?70:240);q++){ const x=X0+r()*(X1-X0), z=X0+r()*(X1-X0), kd=r(); if(onSurround(x,z)) continue; if(x>-6.6&&z>-6.6&&x<GG+6.6&&z<GG+6.6) continue; if(x>rr-.3&&x<rr+RL+.3&&z>rr-.3&&z<rr+RL+.3) continue; if(x>rr&&z>rr&&x<GG+.2&&z<GG+.2) continue;
    let o; if(kd<.25) o=tree(.9+kd,undefined,has('شجر')&&kd<.12); else if(kd<.4) o=palm(1); else if(kd<.6) o=flowers(q); else if(kd<.72) o=bush(); else if(kd<.8) o=mushroom(); else if(kd<.88) o=hayBale(); else o=AF(['med/rock_single_A','med/rock_single_B','med/rock_single_C','med/rock_single_D'][q%4],.3+kd*.2,0,0)||rock(1); o.position.set(x,0,z); o.rotation.y=r()*6; dg.add(o); }
  LOD=1; g.add(mergeStatic(dg));
  if(has('شجر')) for(let i=.6;i<RL;i+=1.5){ const a=tree(.9,'#4FA83A',true); a.position.set(rr+i,0,rr-.25); g.add(a); const b=tree(.9,'#5DB040'); b.position.set(rr-.25,0,rr+i); g.add(b); }
  if(has('زخرفة الطرق')) for(let i=.4;i<RL-.4;i+=.6){ const a=flowers(i*3|0); a.position.set(rr+i,0,rr+RL+.2); g.add(a); const b=flowers(i*5|0); b.position.set(rr+RL+.2,0,rr+i); g.add(b); }
  if(has('تركيب إنارات')) for(let i=0;i<=RL;i+=2.2) for(const [x,z] of [[rr+i,rr-.08],[rr-.08,rr+i],[rr+i,rr+RL+.08],[rr+RL+.08,rr+i]]){ let lp; const sl=AF('city/streetlight',.25,0,0,0,(z<rr?0:(x<rr?Math.PI/2:(z>rr+RL-.5?Math.PI:-Math.PI/2))),.95); if(sl){ lp=G(sl,Sph(.05,LAMP,0,.9,0)); } else lp=G(Cyl(.025,.035,.95,mat('#4A6070',{metalness:.5}),0,0,0,8), Sph(.07,LAMP,0,.98,0)); lp.position.set(x,0,z); g.add(lp); }
  if(has('إشارات')) for(const [x,z] of [[rr-.12,rr-.12],[rr+RL+.12,rr-.12],[rr-.12,rr+RL+.12],[rr+RL+.12,rr+RL+.12]]){ const sgl=new T.Group(); const tl=AF('city/trafficlight_A',.25,0,0,0,0,.9); if(tl) sgl.add(tl); else sgl.add(Cyl(.025,.025,.8,mat('#555'),0,0,0,8),Box(.12,.32,.1,mat('#2B2B2B'),0,.75,0)); const ls=['#FF4B3E','#FFD23F','#4CD964'].map((c,i)=>{ const m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0}); const s2=Sph(.035,m,0,1.0-i*.1,.055); sgl.add(s2); return m; }); sgl.position.set(x,0,z); sgl.userData.anim=t=>{ const ph=Math.floor(t/2500+x)%3; ls.forEach((m,i)=>m.emissiveIntensity=ph===i?1.4:0); }; g.add(sgl); }
  if(has('مظلات انتظار')) for(const [x,z] of [[Gs*.5,rr-.3],[rr-.3,Gs*.5]]){ const sh2=G(Box(.6,.03,.3,mat('#4FA83A'),0,.55,0),Cyl(.015,.015,.55,mat('#DDD'),-.27,0,0,6),Cyl(.015,.015,.55,mat('#DDD'),.27,0,0,6),Box(.5,.04,.12,mtex('wood',TX.wood()),0,.18,0)); sh2.position.set(x,0,z); g.add(sh2); }
  if(has('شبكة مياه')) for(const [x,z] of [[-.55,Gs*.3],[Gs*.7,-.55],[Gs*.3,Gs+.55]]){ const h=AF('city/firehydrant',.12,x,z,0,0,.25); g.add(h||G(Cyl(.05,.06,.22,mat('#E8463A',{roughness:.4}),x,0,z,10))); }
  if(has('لوحة اسم الحي')){ const sb=signBoard('حي '+(s.hayName||E.ar(s.hay)),'#2F8F4A',.9); sb.position.set(Gs*.5,.7,Gs+.75); g.add(sb); g.add(Cyl(.03,.03,.7,mtex('wood',TX.wood()),Gs*.5-.4,0,Gs+.75,8),Cyl(.03,.03,.7,mtex('wood',TX.wood()),Gs*.5+.4,0,Gs+.75,8)); }
  // صندوق بريد الحي على الطريق المحيط: يفتح صندوق البريد، وعليه ظرف إذا فيه رسائل جديدة
  if(own){ const mb=new T.Group(); mb.add(Cyl(.03,.03,.45,mat('#6B6B6B'),0,0,0,8)); mb.add(Box(.26,.2,.36,mat('#C0392B'),0,.45,0)); mb.add(Cyl(.13,.13,.36,mat('#C0392B'),0,.55,0,12)); mb.children[2].rotation.x=Math.PI/2; mb.children[2].position.set(0,.55,-.18);
    mb.add(Box(.03,.12,.03,mat('#F2C94C'),.15,.6,.08)); mb.position.set(-1.75,0,1.6); mb.userData.pick={kind:'mail'}; g.add(mb);
    const env=signSprite('✉️','#C0392B','#FFF6E2',.28); env.position.set(-1.75,1.05,1.6); env.visible=false; g.add(env); env.userData.anim=t=>{ env.visible=E.unread(s)>0; env.position.y=1.05+Math.sin(t/300)*.05; }; }
  // كوخ البنّائين
  [['med/tent',.5,Gs+7.5,-1.5],['med/resource_lumber',.45,Gs+9.1,-1.7],['med/resource_stone',.35,Gs+9.0,-2.4],['med/wheelbarrow',.25,Gs+7.5,-2.5]].forEach(([f,w,x,z])=>{ const p=AF(f,w,x,z,0,.5); if(p) g.add(p); });
  const hut=houseUnit(.9,.7,.45,'#E9B97E','#F28C28'); hut.position.set(Gs+8.2,0,-2.1); hut.userData.pick={kind:'hut'}; g.add(hut); const hs=signSprite('كوخ البنّائين','#9B5B2E','#FFF6E2',.2); hs.position.set(Gs+8.2,1.05,-2.1); g.add(hs);
  // حقول الأطراف
  (s.fields||[]).forEach((f,i)=>g.add(cropTile(f,i,own)));
  // الزرع الموزّع
  decoOf(s).forEach((d,i)=>{ const o=plantObj(d.k,i); o.position.set(d.x,0,d.y); o.rotation.y=i*1.7; o.userData.sway=i; g.add(o); });
  // المباني
  for(const b of s.bld){ if(!b.sz) continue; if(ghost&&ghost.move===b) continue; const def=E.HAYN[b.n]; let m;
    if(b.st==='build'||b.st==='up'){ m=construction(b.sz,b.sz>=2&&def.h>=12); const bar=dynSprite(240,92,.32); bar.position.set(b.sz/2,1.0+b.sz*.35,b.sz/2); m.add(bar); m.userData.bar=bar; }
    else { m=model(b.n,b.sz,{}); if(b.st==='done'&&E.needsRoad(b.n)){ const py=productionYard(s,b); if(py){ m.add(py); if(!m.userData.crop) m.userData.crop=py.userData.crop; else { const c0=m.userData.crop; m.userData.crop=(t,r)=>{ c0(t,r); py.userData.crop(t,r); }; } } } if(b.st==='move'){ m.traverse(o=>{ if(o.material&&!Array.isArray(o.material)){ o.material=o.material.clone(); o.material.transparent=true; o.material.opacity=.5; } }); const bar=dynSprite(240,92,.32); bar.position.set(b.sz/2,1.2,b.sz/2); m.add(bar); m.userData.bar=bar; } }
    m.position.set(b.x,0,b.y); m.userData.bld=b; g.add(m); picks.push(m);
    if(own&&b.st==='done'&&E.incOf(s,b)>0){ const bub=dynSprite(160,150,.5); bub.position.set(b.x+b.sz/2,1.15+b.sz*.25,b.y+b.sz/2); bub.userData.bub=b; bub.visible=false; g.add(bub); bubbles.push(bub); }
  }
  return g; }

// دمج المجسمات الثابتة حسب المادة (رسم واحد لكل مادة بدل مئات) — للمصغّرات
function mergeStatic(root){ root.updateMatrixWorld(true); const inv=new T.Matrix4().copy(root.matrixWorld).invert(); const buckets=new Map(); const keep=[];
  root.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.isSkinnedMesh||!o.visible) { if(o.isMesh) keep.push(o); return; }
    let gq=o.geometry; if(!gq.attributes.position) return; gq=gq.index?gq.toNonIndexed():gq.clone(); const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld); gq.applyMatrix4(m);
    const k=o.material.uuid; if(!buckets.has(k)) buckets.set(k,{mat:o.material,gs:[]}); buckets.get(k).gs.push(gq); });
  const out=new T.Group(); buckets.forEach(({mat:mm,gs})=>{ let n=0; gs.forEach(g=>n+=g.attributes.position.count); const P=new Float32Array(n*3), N=new Float32Array(n*3), U=new Float32Array(n*2); let o=0;
    gs.forEach(g=>{ const c=g.attributes.position.count; P.set(g.attributes.position.array.subarray(0,c*3),o*3); if(g.attributes.normal) N.set(g.attributes.normal.array.subarray(0,c*3),o*3); if(g.attributes.uv) U.set(g.attributes.uv.array.subarray(0,c*2),o*2); o+=c; g.dispose(); });
    const bg=new T.BufferGeometry(); bg.setAttribute('position',new T.BufferAttribute(P,3)); bg.setAttribute('normal',new T.BufferAttribute(N,3)); bg.setAttribute('uv',new T.BufferAttribute(U,2));
    const me=new T.Mesh(bg,mm); me.receiveShadow=true; out.add(me); });
  root.traverse(o=>{ if(o.isSprite) keep.push(o); });
  keep.forEach(o=>{ const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld); const c=o.clone(); c.matrixAutoUpdate=false; c.matrix.copy(m); out.add(c); });
  return out; }
// مجسم مبسّط للمبنى داخل المصغّر (نفس المكان والحجم واللون العام)
const MINI_C={'موارد':['#7FB7D9','#3D7DBF'],'صناعة':['#E8D2B0','#C0533A'],'بنية':['#DDE3E8','#6E7B88'],'سكن':['#FFF2D6','#E8463A'],'زراعة':['#F2E2C2','#7A3A2A'],'خدمة':['#FFF6E2','#F28C28'],'مرفق':['#FFFFFF','#2F8F4A']};
function miniProxy(b){ const g=new T.Group(), z=b.sz, def=E.HAYN[b.n]||{}; if(b.st==='build'){ g.add(Box(z-.15,.25,z-.15,mat('#C9A26B'),z/2,0,z/2)); return g; }
  if(b.n==='مزرعة'||b.n==='مشتل'){ g.add(Box(z-.1,.08,z-.1,mtex('tilled',TX.tilled()),z/2,0,z/2)); for(let i=0;i<z*3;i++) g.add(Box(z-.3,.14,.12,mat('#5DB040'),z/2,.08,.25+i*(z-.3)/(z*3-1||1))); return g; }
  if(b.n==='مزرعة نخيل'||b.n==='حديقة الحي'){ g.add(Box(z-.1,.06,z-.1,mat('#7CC24A'),z/2,0,z/2)); for(let i=0;i<4;i++) g.add(Sph(.28,mat('#4FA83A'),.45+(i%2)*(z-.9),.45,.45+(i>>1)*(z-.9))); return g; }
  if(/حضيرة/.test(b.n)){ g.add(Box(z-.1,.05,z-.1,mat('#E9D3A6'),z/2,0,z/2)); g.add(Box(1.1,.6,.9,mat('#D8433A'),.7,.05,.6)); g.add(Cone(.75,.35,mat('#7A3A2A'),.7,.65,.6,4)); for(let i=0;i<5;i++) g.add(Box(.22,.16,.14,mat(i%2?'#FFFFFF':'#F6F4EE'),1+i*.3,.05,1.8+(i%2)*.4)); return g; }
  const [wc,rc]=MINI_C[def.cat]||['#FFF2D6','#C0533A']; const h=z===1?.55:(def.cat==='مرفق'?.75:.65); const w=z-.24;
  g.add(Box(w,h,w,mat(wc),z/2,0,z/2)); g.add(Cone(w*.74,h*.45,mat(rc),z/2,h,z/2,4)).children; g.children[g.children.length-1].rotation.y=Math.PI/4;
  if(b.n==='مسجد'||b.n==='جامع الحي'){ g.add(Sph(.35,mat('#3FA27A'),z/2,h+.1,z/2)); g.add(Cyl(.07,.08,1.2,mat('#FFFFFF'),z-.25,0,.25,8)); }
  if(def.cat==='صناعة') g.add(Cyl(.08,.1,h+.45,mat('#C0533A'),z-.3,0,.3,8));
  return g; }
// نسخة مصغّرة حقيقية من الحي (مبانيه الفعلية وشوارعه وزرعه) لتُعرض داخل خريطة المدينة
const GMAX=16;
function hoodMini(s,size,padC=1.1,detail=false){ LOD=detail?1:.35; const g=new T.Group(); const Gs=E.grid(s), pad=padC, L=GMAX+pad*2, k=size/L, o0=pad+(GMAX-Gs)/2; const inner=new T.Group(); inner.scale.setScalar(k); inner.position.set(o0*k,0,o0*k); g.add(inner); // مقياس ثابت: الحي الصغير يظهر أصغر في قطعته
  const paved=E.has(s,'طرق'); const base=Box(L,.04,L,pad>1.5?mtex('lawnB',TX.lawn(),{color:'#7AB650'}):mtex('padSoil',TX.path(),{color:'#F2DDB5'}),Gs/2,0,Gs/2); base.castShadow=false; inner.add(base);
  if(pad>1.5){ const rm=paved?mtex('asphalt',TX.asphalt()):mtex('path',TX.path()), rr=-1.3, RL=Gs+2.6; for(const [x,z,w,d] of [[rr+RL/2,rr+.45,RL,.9],[rr+RL/2,rr+RL-.45,RL,.9],[rr+.45,rr+RL/2,.9,RL],[rr+RL-.45,rr+RL/2,.9,RL]]) inner.add(Box(w,.07,d,rm,x,0,z)); }
  const lawn=Box(Gs,.06,Gs,mtex('lawnA',TX.lawn(),{color:'#8CC65E'}),Gs/2,0,Gs/2); lawn.castShadow=false; inner.add(lawn);
  const stM=paved?mtex('asphalt',TX.asphalt()):mtex('path',TX.path()); E.streetLines(Gs).forEach(Ln=>{ inner.add(Box(.96,.08,Gs,stM,Ln+.5,0,Gs/2),Box(Gs,.08,.96,stM,Gs/2,0,Ln+.5)); });
  const fc=E.has(s,'سور الحي')?mat('#FFFFFF'):mat('#FFF6E2'); for(const [x,z,w,d] of [[Gs/2,-.1,Gs+.2,.06],[Gs/2,Gs+.1,Gs+.2,.06],[-.1,Gs/2,.06,Gs+.2],[Gs+.1,Gs/2,.06,Gs+.2]]) inner.add(Box(w,.25,d,fc,x,0,z));
  for(const b of s.bld){ if(!b.sz) continue; const outside=b.x<0||b.y<0||b.x+b.sz>Gs||b.y+b.sz>Gs; if(outside&&(!detail||b.x<-o0||b.y<-o0||b.x+b.sz>Gs+o0||b.y+b.sz>Gs+o0)) continue; const m=detail?((b.st==='build'||b.st==='up')?construction(b.sz,false):model(b.n,b.sz,{})):miniProxy(b); m.position.set(b.x,.06,b.y); inner.add(m); }
  (s.fields||[]).forEach((f,i)=>{ if(f.x<-o0||f.y<-o0||f.x+E.fsz(f)>Gs+o0||f.y+E.fsz(f)>Gs+o0) return; const o=cropTile(f,i,false); o.position.y=.06; inner.add(o); });
  decoOf(s).forEach((d,i)=>{ if(i%2&&!detail) return; const o=plantObj(d.k,i); o.position.set(d.x,.06,d.y); inner.add(o); });
  if(pad>1.5) inner.add(marginFarm(s,!detail));
  if(!s.bld.some(b=>b.sz)){ const rk=rock(4); rk.position.set(Gs/2,.06,Gs/2); inner.add(rk); }
  // المصغّر لا يلقي ظلالاً (أخف على الأجهزة)
  LOD=1; const merged=mergeStatic(g); merged.traverse(o=>{ if(o.isMesh) o.castShadow=false; }); return merged; }

// ريف داخل قطعة الحي: الحي الصغير يقع وسط قطعته (٢١×٢١)، وما حوله حقول وبركة وشجر تتقلص كلما اتسع الحي
function marginFarm(s,lite){ const g=new T.Group(), Gs=E.grid(s), o=GMAX/2+2.6-Gs/2-.35, a=-1.85, t=o+a; if(t<1.3) return g; const r=E.rng(s.id*41+Gs);
  const sav=SUR; SUR=[]; const fg=new T.Group(); const fw=Math.max(1.2,Math.min(Gs*.4,6)), fd=Math.min(t-.5,3.2);
  const fld=(x0,z0,kind)=>{ if(lite){ fg.add(Box(fw,.05,fd,kind==='wheat'?mat('#F2C94C'):mtex('tilled',TX.tilled()),x0+fw/2,0,z0+fd/2)); SUR.push([x0-.5,x0+fw+.5,z0-.5,z0+fd+.5]); } else fg.add(field(x0,z0,fw,fd,kind,r)); };
  fld(.2,a-.25-fd,'wheat'); fld(Gs-.2-fw,a-.25-fd,'veg'); fld(Gs-.2-fw,Gs-a+.25,'pumpkin');
  if(!lite){ g.add(pond(Gs*.22+.6,Gs-a+.25+fd/2,Math.min(1.4,fw/2.2),Math.min(.9,fd/2.4)));
    for(let i=0;i<5;i++){ const h=hayBale(); h.scale.setScalar(1.6); h.position.set(Gs+(-a)+.4+(i%2)*.45,0,Gs*.3+(i>>1)*.5); fg.add(h); } }
  LOD=.45; const tg=new T.Group(); const N=lite?Math.round(t*Gs*.2):Math.round(t*Gs*1.7);
  for(let i=0;i<N;i++){ const side=i%4, u=r()*(Gs+2*t)-t, v=-a+.2+r()*(t-.4); let x,z; if(side===0){ x=-v; z=u; } else if(side===1){ x=Gs+v; z=u; } else if(side===2){ x=u; z=-v; } else { x=u; z=Gs+v; }
    if(Math.abs(x-Gs/2)<.9||Math.abs(z-Gs/2)<.9) continue; if(SUR.some(([p,q,m,n])=>x>p&&x<q&&z>m&&z<n)) continue; const kd=r();
    let ob; if(kd<.5) ob=tree(.9+r()*.8,['#4FA83A','#5DB040','#3F8F35'][i%3],kd<.12); else if(kd<.62) ob=palm(1.1); else if(kd<.78) ob=bush(1.3); else if(lite) continue; else if(kd<.92) ob=flowers(i); else ob=rock(2); ob.position.set(x,0,z); ob.rotation.y=r()*6; tg.add(ob); }
  // ممرات ترابية من الطريق المحيط إلى شوارع المدينة
  const pm=mtex('path',TX.path()); for(const [x,z,w,d] of [[Gs/2,a/2-t/2,.8,t+.2],[Gs/2,Gs-a/2+t/2,.8,t+.2],[a/2-t/2,Gs/2,t+.2,.8],[Gs-a/2+t/2,Gs/2,t+.2,.8]]){ const pp=Box(w,.02,d,pm,x,0,z); pp.castShadow=false; tg.add(pp); }
  LOD=1; g.add(mergeStatic(fg)); g.add(mergeStatic(tg)); SUR=lite?sav:sav.concat(SUR); return g; }
// ---------- احتياجات مشاريع المدينة: لوحات على الأراضي الفاضية التالية ----------
let needSprites=[];
function nextProjects(c){ return E.D.city.filter(d=>d.sz&&!c.bld.some(b=>b.n===d.n)).sort((a,b)=>(a.st-b.st)||(a.p-b.p)).slice(0,3); }
function drawNeed(spr,c,d){ const cv=spr.userData.c, x=cv.getContext('2d'), W=cv.width, H=cv.height; x.clearRect(0,0,W,H); const why=E.cityCan(c,d); const ready=!why;
  x.fillStyle='rgba(255,246,226,.96)'; x.strokeStyle='#4A2E1A'; x.lineWidth=5; x.beginPath(); x.roundRect(6,6,W-12,H-12,22); x.fill(); x.stroke();
  x.textAlign='center'; x.textBaseline='middle'; x.direction='rtl'; x.fillStyle='#4A2E1A'; x.font='800 34px "IBM Plex Sans Arabic",sans-serif'; x.fillText('🏗️ مشروع المدينة: '+E.bn(d.n),W/2,40);
  x.font='600 26px "IBM Plex Sans Arabic",sans-serif'; x.fillStyle=ready?'#2F6B57':'#9C3A2B'; x.fillText(ready?'جاهز — بانتظار قرار الأمين ✓':why,W/2,82);
  const k=Math.min(1,c.fund/d.p); x.fillStyle='#E8DCC8'; x.beginPath(); x.roundRect(30,108,W-60,32,16); x.fill(); x.fillStyle=k>=1?'#2F6B57':'#C47E4A'; x.beginPath(); x.roundRect(W-30-(W-60)*Math.max(.06,k),108,(W-60)*Math.max(.06,k),32,16); x.fill();
  x.fillStyle='#3A3A3A'; x.font='700 22px "IBM Plex Sans Arabic",sans-serif'; x.fillText('الصندوق '+E.fmt(c.fund)+' / '+E.fmt(d.p)+' '+E.T('cur'),W/2,125); spr.userData.t.needsUpdate=true; }
// ---------- عالم المدينة: نهر يشقّها والأحياء على ضفتيه، وريف وغابات حولها ----------
// الوحدة: وحدة المدينة (قطعة الحي ٥×٥). nature() يرسم الريف في أي مقياس: المدينة (u=1) أو الحي (u=S)
// هندسة عالم المدينة (وحدات المدينة): المدينة في الوسط، والأحياء في حلقات حولها، وطريق من المدينة لكل حي،
// ونهران ينزلان بشلالين من الجبال ويلتفّان بين الأحياء، وغابة تغطي الباقي
const RAD=Math.PI/180;
function cityWorld(c){ const key=c.id+'|'+E.cityHoods(c).length+'|'+E.cityGap(c)+'|'+!!E.cx(c).big; if(cityWorld.k===key) return cityWorld.v; const lay=E.cityLayout(c), n=E.cityHoods(c).length, used=lay.centers.slice(0,n);
  let ri=0, cnt=0; E.RINGS.forEach(([k],i)=>{ if(n>cnt) ri=i; cnt+=k; }); const Rout=E.RINGS[ri][1]*lay.k, Rm=Rout+13;
  let [x0,z0,x1,z1]=lay.core; used.forEach(([x,z])=>{ x0=Math.min(x0,x-3.3); x1=Math.max(x1,x+3.3); z0=Math.min(z0,z-3.3); z1=Math.max(z1,z+3.3); });
  const hx=lay.core[2]+.35, hz=lay.core[3]+.35, K=lay.k;
  // الطرق: من حافة المدينة إلى مدخل كل حي بانحناءة خفيفة
  const HX=hx, HZ=hz;
  const roads=used.map(([hx,hz],i)=>{ const a=lay.ang[i], ca=Math.cos(a), sa=Math.sin(a), t0=Math.min(HX/Math.max(1e-6,Math.abs(ca)),HZ/Math.max(1e-6,Math.abs(sa))), R=0; /* يبدأ من حافة أراضي المدينة باتجاه الحي */ const P0=[ca*t0,sa*t0]; // ينتهي الطريق في منتصف ضلع الحي المقابل للمدينة، حيث يبدأ ممر الحي
    const nx=Math.abs(ca)>Math.abs(sa)?-Math.sign(ca):0, nz=nx?0:-Math.sign(sa), P2=[hx+nx*2.5,hz+nz*2.5], L=Math.hypot(P2[0]-P0[0],P2[1]-P0[1]); const P1=[P2[0]+nx*L*.45,P2[1]+nz*L*.45]; const pts=[]; for(let k=0;k<=24;k++){ const t=k/24, u=1-t; pts.push([u*u*P0[0]+2*u*t*P1[0]+t*t*P2[0], u*u*P0[1]+2*u*t*P1[1]+t*t*P2[1]]); } return pts; });
  // أبواب المدينة الأربعة: لا طرق خاصة بها؛ كل باب يقع حيث يخرج طريق حي من المدينة (أقرب طريق لمنتصف الضلع)، وإن لم يوجد طريق فبوابة في السور فقط
  const cr0=lay.core, sideOf=p=>Math.abs(p[0])/hx>Math.abs(p[1])/hz?(p[0]>0?'e':'w'):(p[1]>0?'s':'n'), taken=new Set();
  const gates=[['n',0,cr0[1],0,-1,'الباب الشمالي'],['s',0,cr0[3],0,1,'الباب الجنوبي'],['e',cr0[2],0,1,0,'الباب الشرقي'],['w',cr0[0],0,-1,0,'الباب الغربي']].map(([k,x,z,dx,dz,n])=>{
    let bi=-1, bd=1e9; roads.forEach((rd,i)=>{ if(taken.has(i)||sideOf(rd[0])!==k) return; const d=Math.hypot(rd[0][0]-x,rd[0][1]-z); if(d<bd){ bd=d; bi=i; } });
    if(bi<0) return {k,n,x,z,dx,dz,pts:[]}; taken.add(bi); const rd=roads[bi]; return {k,n,x:dx?x:rd[0][0],z:dz?z:rd[0][1],dx,dz,pts:rd}; });
  // باقي طرق الأحياء: لكل طريق يخرج من المدينة بوابة في السور تتبع باب ضلعها (نفس حلّ الأمن)
  roads.forEach((rd,i)=>{ if(taken.has(i)) return; const q=gates.find(q=>q.k===sideOf(rd[0])); gates.push({k:q.k,n:q.n,x:q.dx?q.x:rd[0][0],z:q.dz?q.z:rd[0][1],dx:q.dx,dz:q.dz,pts:rd,extra:true}); });
  // النهران: من الشلال عند سفح الجبل إلى قرب المدينة، ثم يلتف بين الأحياء ويخرج إلى الأفق
  // النهران: مجرى طبيعي متعرّج (منحنى ناعم عبر نقاط عشوائية) من الشلال إلى قرب المدينة ثم يخرج بين الأحياء
  const rr=E.rng(c.id*71+5), P=(a,r)=>new T.Vector3(Math.cos(a*RAD)*r,0,Math.sin(a*RAD)*r);
  const rivers=[[117,45,1],[261,333,-1]].map(([aIn,aOut],j)=>{ const sg=(aIn>aOut?-1:1), span=((aOut-aIn+540)%360)-180, J=(m)=>(rr()-.5)*m;
    const cps=[P(aIn+J(4),Rm-2.5), P(aIn+J(10),Rm-7), P(aIn+J(8),(25+J(2))*K), P(aIn+J(6),19.5*K), P(aIn+span*.18,(16.2+J(.5))*K), P(aIn+span*.5+J(4),(15.3+J(.4))*K), P(aIn+span*.82,(16.2+J(.5))*K), P(aOut+J(6),19.5*K), P(aOut+J(8),26*K), P(aOut+J(10),36*K), P(aOut+J(8),50*K), P(aOut+J(6),70*K), P(aOut,110*K)];
    const cv=new T.CatmullRomCurve3(cps,false,'centripetal'); const pts=cv.getSpacedPoints(420).map(v=>[v.x,v.z]);
    const ws=pts.map((p,i)=>.62+.22*Math.sin(i*.045+j*3)+.1*Math.sin(i*.17+j)+Math.min(.5,i/420*.9));
    return {pts,ws,src:pts[0],dir:Math.atan2(pts[3][1]-pts[0][1],pts[3][0]-pts[0][0])}; });
  // الجسور: حيث يعبر الطريق النهر
  const bridges=[]; roads.forEach(rd=>rivers.forEach(rv=>{ let best=null; rd.forEach((p,k)=>{ if(!k) return; rv.pts.forEach(q=>{ const d=Math.hypot(p[0]-q[0],p[1]-q[1]); if(d<.45&&(!best||d<best.d)) best={d,p,k}; }); }); if(best){ const a=rd[best.k-1]; bridges.push([best.p[0],best.p[1],Math.atan2(-(best.p[1]-a[1]),best.p[0]-a[0])]); } }));
  // الجبال: نصف حلقة خلف المدينة (بعيداً عن الكاميرا)
  const r=E.rng(c.id*53+7), mounts=[]; for(let a=100;a<=340;a+=13+r()*9){ const R=Rm+2+r()*5, h=6+r()*6; mounts.push([Math.cos(a*RAD)*R,Math.sin(a*RAD)*R,4.5+r()*3,h]); if(r()<.6){ const R2=R+6+r()*6; mounts.push([Math.cos((a+6)*RAD)*R2,Math.sin((a+6)*RAD)*R2,6+r()*3,h*1.35]); } }
  const v={lay,n,used,roads,gates,rivers,bridges,mounts,Rm,ext:[x0,z0,x1,z1]}; cityWorld.k=key; cityWorld.v=v; return v; }
function cityExtent(c){ return cityWorld(c).ext; }
const dSeg=(x,z,pts)=>{ let m=1e9; for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i], dx=b[0]-a[0], dz=b[1]-a[1], L=dx*dx+dz*dz||1, t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L)); const d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz); if(d<m) m=d; } return m; };
// جبل طبيعي: كتلة متعرّجة الحواف بقمم متعددة، ألوانه بالارتفاع (عشب ثم صخر ثم ثلج) بتظليل كرتوني مسطّح
const MTN=()=>M('mtnMat',()=>new T.MeshToonMaterial({vertexColors:true,gradientMap:TOON,flatShading:true}));
function mountain(rad,h,seed){ const r=E.rng(seed), g=new T.Group(); const peaks=2+Math.floor(r()*2);
  const cG=new T.Color('#79B54C').convertSRGBToLinear(), cR=new T.Color('#9A8A77').convertSRGBToLinear(), cR2=new T.Color('#B3A38F').convertSRGBToLinear(), cS=new T.Color('#FFFFFF').convertSRGBToLinear();
  for(let pk=0;pk<peaks;pk++){ const pr=rad*(pk?.55+r()*.3:1), ph=h*(pk?.5+r()*.35:1), geo=new T.ConeGeometry(pr,ph,11,6,true); const pos=geo.attributes.position, col=[];
    const ph0=r()*6; for(let i=0;i<pos.count;i++){ let x=pos.getX(i), y=pos.getY(i)+ph/2, z=pos.getZ(i); const t=y/ph, a=Math.atan2(z,x); const n=1+.18*Math.sin(a*3+ph0)+.12*Math.sin(a*5+ph0*2)+(r()-.5)*.14*(1-t);
      x*=n; z*=n; y*=1+(r()-.5)*.12*(t>.05&&t<.95?1:0); if(t<.06) y=0; pos.setXYZ(i,x,y,z);
      const tt=y/ph+(r()-.5)*.08; const cc=tt<.28?cG:(tt>.78?cS:(tt<.5?cR2:cR)); col.push(cc.r,cc.g,cc.b); }
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3)); geo.computeVertexNormals(); const m=new T.Mesh(geo,MTN()); m.castShadow=true; m.receiveShadow=true;
    if(pk){ const a=r()*6.28; m.position.set(Math.cos(a)*rad*.7,0,Math.sin(a)*rad*.7); } m.rotation.y=r()*6; g.add(m); }
  return g; }
// شلال: ماء ينزل من الجبل إلى بركة يبدأ منها النهر
function waterfall(x,z,dir,w,h){ const g=new T.Group(); const wt=M('fallTex',()=>{ const t=TX.water().clone(); t.needsUpdate=true; t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(1,3); return t; });
  const wm=M('fallMat',()=>lin(new T.MeshToonMaterial({map:wt,gradientMap:TOON,color:'#DDF4FF',side:T.DoubleSide})));
  const fall=new T.Mesh(new T.PlaneGeometry(w,h),wm); fall.position.set(0,h/2,-w*.35); g.add(fall);
  const cliff=new T.Mesh(new T.BoxGeometry(w*2.4,h*1.08,w*1.4),mat('#8E7F6E')); cliff.position.set(0,h*.54,-w*1.1); cliff.castShadow=true; g.add(cliff);
  const pool=new T.Mesh(new T.CircleGeometry(w*1.1,20),M('riverMat',()=>lin(new T.MeshToonMaterial({gradientMap:TOON,color:'#BFE8FF'})))); pool.rotation.x=-Math.PI/2; pool.position.set(0,.035,w*.2); g.add(pool);
  const foam=[]; for(let i=0;i<6;i++){ const f=new T.Mesh(new T.SphereGeometry(w*.16,8,6),mat('#FFFFFF')); g.add(f); foam.push(f); }
  g.userData.anim=t=>{ wt.offset.y=t/700; foam.forEach((f,i)=>{ const k=(t/900+i/6)%1; f.position.set((i/5-.5)*w*.8,k*w*.3,-w*.15+k*w*.3); f.scale.setScalar(1.1-k*.6); }); };
  g.position.set(x,0,z); g.rotation.y=-dir+Math.PI/2; return g; }
function riverPath(pts,wv,seed,k,bridges){ const g=new T.Group(); const WA=Array.isArray(wv)?wv:pts.map(()=>wv), w=WA.reduce((a,b)=>a+b,0)/WA.length;
  // ضفاف طبيعية: عشب أغمق ثم رمل بعرض متفاوت
  const edge=new T.Mesh(strip(pts,WA.map((x,i)=>x+(1.5+.5*Math.sin(i*.11+seed))*k),.004),mat('#5FA33E')); edge.receiveShadow=true; g.add(edge);
  const bank=new T.Mesh(strip(pts,WA.map((x,i)=>x+(.55+.35*Math.sin(i*.07+seed*2))*k),.008),mtex('sand',TX.sand())); bank.receiveShadow=true; g.add(bank);
  const wt=M('riverTex',()=>{ const t=TX.water().clone(); t.needsUpdate=true; t.repeat.set(1,1); return t; });
  const wm=M('riverMat',()=>lin(new T.MeshToonMaterial({map:wt,gradientMap:TOON,color:'#BFE8FF'})));
  const water=new T.Mesh(strip(pts,WA,.03),wm); water.receiveShadow=true; g.add(water);
  const deep=new T.Mesh(strip(pts,WA.map(x=>x*.45),.034),M('riverDeep',()=>lin(new T.MeshToonMaterial({map:wt,gradientMap:TOON,color:'#8FD0F2',transparent:true,opacity:.55})))); g.add(deep);
  const rg=new T.Group(), rr=E.rng(seed*7+1);
  pts.forEach((p,i)=>{ if(i%3) return; const q=pts[Math.min(i+1,pts.length-1)], o=pts[Math.max(i-1,0)]; const dx=q[0]-o[0], dz=q[1]-o[1], d=Math.hypot(dx,dz)||1, nx=-dz/d, nz=dx/d; const side=rr()<.5?-1:1, off=(w/2+.25*k+rr()*.2*k)*side;
    if(rr()<.55){ for(let j=0;j<3;j++) rg.add(Cyl(.015*k,.02*k,(.3+rr()*.2)*k,mat('#5E9E33'),p[0]+nx*off+(j-1)*.06*k,0,p[1]+nz*off,5)); } else { const rk=rock(1+rr()); rk.scale.multiplyScalar(k); rk.position.set(p[0]+nx*off,0,p[1]+nz*off); rg.add(rk); } });
  for(let i=0;i<pts.length;i+=9){ const p=pts[i]; const lp=new T.Mesh(new T.CircleGeometry(.14*k,10),mat('#4FA83A')); lp.rotation.x=-Math.PI/2; lp.position.set(p[0]+(rr()-.5)*w*.3,.035,p[1]+(rr()-.5)*w*.5); rg.add(lp); }
  g.add(mergeStatic(rg));
  (bridges||[]).forEach(([x,z,ang,wide])=>{ const br=new T.Group(); const L=w*1.3+1.6*k, W2=(wide?1.3:.7)*k, wd=mtex('wood',TX.wood()); br.add(Box(L,.08*k,W2,wd,0,.1*k,0)); for(const zz of [-W2/2+.03*k,W2/2-.03*k]){ br.add(Box(L,.05*k,.05*k,wd,0,.38*k,zz)); for(let q=0;q<6;q++) br.add(Box(.06*k,.3*k,.06*k,wd,-L/2+q*L/5,.1*k,zz)); } br.position.set(x,0,z); br.rotation.y=ang; g.add(br); });
  const ducks=[0,1,2].map(i=>{ const d=G(Sph(.09,mat('#FFFFFF'),0,.06,0,1.3,.8,1),Sph(.055,mat(i===1?'#2F8F4A':'#FFFFFF'),.1,.15,0),Cone(.025,.06,mat('#F28C28'),.17,.12,0,6)); d.children[2].rotation.z=-Math.PI/2; d.scale.setScalar(Math.max(1,k*.6)); g.add(d); return d; });
  g.userData.anim=t=>{ wt.offset.y=-t/9000; ducks.forEach((d,i)=>{ const f=((t/(26000+i*5000)+i*.33)%1)*(pts.length-2), j=Math.floor(f), a=pts[j], b=pts[j+1], e=f-j; d.position.set(a[0]+(b[0]-a[0])*e, .04+Math.sin(t/400+i)*.01, a[1]+(b[1]-a[1])*e+(i-1)*w*.18); d.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1])-Math.PI/2; }); };
  return g; }
// m: {f: تحويل من وحدات المدينة إلى المشهد, u: وحدات المشهد لكل وحدة مدينة, ks: حجم الشجر, dens: كثافة الشجر, clip: حدود الرسم بوحدات المدينة}
function nature(c,m){ const g=new T.Group(), W=cityWorld(c), lay=W.lay, r=E.rng(c.id*29+11), u=m.u, ks=m.ks;
  const Rf=W.Rm+4, cl=m.clip||[-Rf,-Rf,Rf,Rf]; const inC=(x,z)=>x>cl[0]&&x<cl[2]&&z>cl[1]&&z<cl[3];
  // النهران والشلالان
  W.rivers.forEach((rv,j)=>{ const idx=rv.pts.map((p,i)=>i).filter(i=>{ const [x,z]=rv.pts[i]; return x>cl[0]-3&&x<cl[2]+3&&z>cl[1]-3&&z<cl[3]+3; }); const pts=idx.map(i=>rv.pts[i]); if(pts.length>2) g.add(riverPath(pts.map(p=>m.f(p[0],p[1])),idx.map(i=>rv.ws[i]*u),c.id+1+j,Math.max(1,u*.35),W.bridges.filter(b=>inC(b[0],b[1])&&dSeg(b[0],b[1],rv.pts)<.6).map(b=>{ const [bx,bz]=m.f(b[0],b[1]); return [bx,bz,b[2],true]; })));
    const [wx,wz]=m.f(rv.src[0],rv.src[1]); g.add(waterfall(wx,wz,rv.dir,1.3*u,3.4*u)); });
  // الجبال (تظهر من بعيد حتى داخل الحي)
  const mg=new T.Group(); W.mounts.forEach(([x,z,rad,h],i)=>{ const mo=mountain(rad*u,h*u,c.id*17+i); const [tx,tz]=m.f(x,z); mo.position.set(tx,0,tz); mg.add(mo); }); g.add(mg);
  // الغابة: كل ما سوى المدينة والأحياء والطرق والأنهار والجبال
  const fg=new T.Group(); LOD=.45; const cols=['#3F8F35','#4FA83A','#2F7A30','#5DB040','#3A8A3A','#2E6E2C'];
  const core=lay.core; const clear=(x,z)=>{ if(x>core[0]-.9&&x<core[2]+.9&&z>core[1]-.9&&z<core[3]+.9) return false; for(const [hx,hz] of W.used) if(Math.abs(x-hx)<3.05&&Math.abs(z-hz)<3.05) return false;
    for(const rd of W.roads) if(dSeg(x,z,rd)<.5) return false; for(const q of W.gates) if(q.pts.length>1&&dSeg(x,z,q.pts)<.7) return false; for(const rv of W.rivers) if(dSeg(x,z,rv.pts)<1.0) return false; for(const [mx,mz,rad] of W.mounts) if(Math.hypot(x-mx,z-mz)<rad*1.15) return false; return true; };
  const [x0,z0,x1,z1]=cl; const N=Math.min(m.cap||2600,Math.round((x1-x0)*(z1-z0)*u*u*m.dens));
  for(let i=0;i<N;i++){ const x=x0+r()*(x1-x0), z=z0+r()*(z1-z0); if(Math.hypot(x,z)>Rf) continue; if(!clear(x,z)) continue; const kd=r(); let o;
    const far=Math.hypot(x,z)>W.Rm-9; if(kd<.04) o=palm(1.2*ks); else if(kd<(far?.75:.38)) o=pine((1.3+r()*1.4)*ks,['#2F7A3A','#3A8A42','#25683A'][i%3]); else if(kd<.9) o=tree((1.1+r()*1.4)*ks,cols[i%6],kd<.45&&kd>.42); else o=bush((1.3+r()*.8)*ks); const [tx,tz]=m.f(x,z); o.position.set(tx,0,tz); o.rotation.y=r()*6; fg.add(o); }
  LOD=1; const mf=mergeStatic(fg); mf.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); g.add(mf);
  return g; }
// سياق المدينة حول الحي: الريف القريب كما هو، ثم الأحياء المجاورة (على الضفة الأخرى من النهر...) بنفس المقياس
function cityContext(s){ const c=E.city(s.city), lay=E.cityLayout(c), i=E.cityHoods(c).indexOf(s), ctr=lay.centers[i]; if(!ctr) return null;
  const pad=2.6, S=(GMAX+pad*2)/E.HS, Gs=E.grid(s), [cx,cz]=ctr;
  const cg=buildCity(c,{s,pad,S,cx,cz}); cg.scale.setScalar(S); cg.position.set(Gs/2-cx*S,0,Gs/2-cz*S);
  cg.traverse(o=>{ if(o.isSprite){ o.scale.multiplyScalar(1.5/S); } });
  const g=new T.Group(); g.add(cg);
  g.add(nature(c,{f:(X,Z)=>[(X-cx)*S+Gs/2,(Z-cz)*S+Gs/2],u:S,ks:1,dens:.2,cap:2200,clip:[cx-12,cz-12,cx+12,cz+12]}));
  SUR=[]; return g; }

// ---------- مشهد المدينة ----------
// ---------- تصميم المدينة: أرصفة وحواف وورود وإنارة وشجر بذوق الأمين ----------
function walkTex(col,pat){ return canvasTex('walk'+col+(pat||''),128,128,(x,w,h)=>{ x.fillStyle=col; x.fillRect(0,0,w,h); noise(x,w,h,140,[shadeHex(col,-.06),shadeHex(col,.08)],1,2.5);
  x.strokeStyle=shadeHex(col,-.22); x.lineWidth=2; if(pat==='tile'){ for(let i=0;i<4;i++)for(let j=0;j<4;j++){ x.save(); x.translate(i*32+16,j*32+16); x.rotate(Math.PI/4); x.strokeRect(-9,-9,18,18); x.restore(); } }
  for(let i=0;i<=4;i++){ x.beginPath(); x.moveTo(i*32,0); x.lineTo(i*32,h); x.stroke(); x.beginPath(); x.moveTo(0,i*32+(pat==='brick'?0:0)); x.lineTo(w,i*32); x.stroke(); } }); }
function flowerCols(c){ const o=E.dOpt(c,'flower'); return o.k==='mix'?['#E8263A','#FFD23F','#FF6B8A','#9B6BD3','#FFFFFF']:[o.c,shadeHex(o.c,o.k==='white'?-.08:.25)]; }
function planter(c,len=.7){ const g=new T.Group(), cs=flowerCols(c), cm=mat(E.dOpt(c,'curb').c); g.add(Box(len,.07,.18,cm,0,0,0),Box(len-.06,.075,.12,mat('#6E4A2A'),0,.005,0));
  for(let i=0;i<6;i++){ const x=-len/2+.08+i*(len-.16)/5; g.add(Sph(.045,mat('#3F8A2A'),x,.09,0,1,.7,1,6),Sph(.032,mat(cs[i%cs.length]),x+.01,.14,(i%2?.03:-.03),1,1,1,6)); } return g; }
function cityLamp(c,k){ k=k||E.dOpt(c,'lamp').k; if(k==='none') return null; const g=new T.Group();
  if(k==='modern'){ g.add(Cyl(.018,.024,.62,mat('#9AA5AE'),0,0,0,8),Box(.2,.025,.04,mat('#9AA5AE'),.08,.6,0),Box(.09,.02,.06,LAMP,.17,.585,0)); }
  else if(k==='lantern'){ g.add(Cyl(.022,.03,.4,mat('#5A3A22'),0,0,0,6),Box(.1,.12,.1,mat('#C47E4A'),0,.4,0),Box(.07,.08,.07,LAMP,0,.42,0),Cone(.08,.07,mat('#8A5A2E'),0,.52,0,4)); }
  else { g.add(Cyl(.02,.03,.55,mat('#3A3A3A'),0,0,0,8),Sph(.055,LAMP,0,.58,0,1,1,1,8),Cone(.06,.05,mat('#3A3A3A'),0,.62,0,8)); } return g; }
function cityTree(c,sc=1){ const k=E.dOpt(c,'tree').k; if(k==='none') return null; if(k==='palm') return palm(.5*sc); if(k==='cone'){ const g=new T.Group(); g.add(Cyl(.025,.035,.15,mat('#8A5A2E')),Cone(.11*sc,.55*sc,mat('#2F7A30'),0,.12,0,8)); return g; } return tree(.5*sc,'#4FA83A'); }
function tintModel(o,col){ if(!col) return o; const tc=new T.Color(col); o.traverse(m=>{ if(!m.isMesh||Array.isArray(m.material)||!m.material.color) return; const om=m.material; const key='tint'+om.uuid+col;
  m.material=M(key,()=>{ const nm=om.clone(); const c0=om.color.clone(); const lum=.3*c0.r+.59*c0.g+.11*c0.b, sat=Math.max(c0.r,c0.g,c0.b)-Math.min(c0.r,c0.g,c0.b); if(om.map) nm.color.copy(c0).lerp(tc,.32); else if(lum>.4&&sat<.28) nm.color.copy(c0).lerp(tc,.7); return nm; }); }); return o; }
function cityDecoObj(c,k){ const g=new T.Group(); const cu=mat('#C47E4A'), wd=mtex('wood',TX.wood());
  if(k==='tree') g.add(tree(.65,'#4FA83A')); else if(k==='palm') g.add(palm(.6));
  else if(k==='bed'){ const cs=flowerCols(c); g.add(Cyl(.17,.18,.07,mat(E.dOpt(c,'curb').c),0,0,0,12),Cyl(.15,.15,.075,mat('#6E4A2A'),0,.003,0,12)); for(let i=0;i<7;i++){ const a=i*.9; g.add(Sph(.035,mat(cs[i%cs.length]),Math.cos(a)*.09*(i%2+.4),.12,Math.sin(a)*.09*(i%2+.4),1,1,1,6)); } }
  else if(k==='bench'){ g.add(Box(.34,.03,.12,wd,0,.1,0),Box(.34,.1,.025,wd,0,.13,-.055),Box(.03,.1,.1,mat('#3A3A3A'),-.14,0,0),Box(.03,.1,.1,mat('#3A3A3A'),.14,0,0)); }
  else if(k==='lamp'){ const l=cityLamp(c)||cityLamp(c,'classic'); g.add(l); }
  else if(k==='flag'){ g.add(Cyl(.012,.015,.8,mat('#DDD'),0,0,0,6),Box(.02,.16,.26,mat('#2F6B57'),0,.64,.13),Box(.022,.05,.26,cu,0,.6,.13)); }
  else if(k==='kiosk'){ g.add(Box(.34,.26,.26,mat('#F4EDE3'),0,0,0),Box(.3,.08,.02,mat('#5FB0E8'),0,.12,.135)); for(let i=0;i<5;i++) g.add(Box(.08,.03,.34,mat(i%2?'#FFFFFF':'#E8463A'),-.16+i*.08,.28,.03)); }
  else if(k==='fount'){ g.add(Cyl(.26,.28,.1,mat('#E8E4DC'),0,0,0,16),Cyl(.22,.22,.02,mtex('water',TX.water(),{color:'#BFE8FF'}),0,.09,0,16),Cyl(.03,.04,.24,mat('#E8E4DC'),0,.1,0,8),Cyl(.09,.06,.04,mat('#E8E4DC'),0,.3,0,10)); const jet=Sph(.04,mat('#BFE8FF'),0,.36,0); g.add(jet); g.userData.anim=t=>{ jet.position.y=.36+Math.abs(Math.sin(t/300))*.05; }; }
  else if(k==='statue'){ g.add(Box(.2,.16,.2,mat('#E8E4DC'),0,0,0)); const tk=new T.Mesh(new T.TorusKnotGeometry(.07,.022,40,6),cu); tk.position.y=.3; g.add(tk); }
  else if(k==='arch'){ g.add(Cyl(.025,.03,.45,mat('#F4EDE3'),-.22,0,0,6),Cyl(.025,.03,.45,mat('#F4EDE3'),.22,0,0,6)); const t=new T.Mesh(new T.TorusGeometry(.22,.03,6,14,Math.PI),mat('#2F6B57')); t.position.y=.45; g.add(t); const cs=flowerCols(c); for(let i=0;i<7;i++){ const a=i/6*Math.PI; g.add(Sph(.03,mat(cs[i%cs.length]),Math.cos(a)*.22,.45+Math.sin(a)*.22,.02,1,1,1,6)); } }
  return g; }
// أرض مشروع: رصيف بلون الأمين، حافة، أحواض ورد وسط الأرصفة، إنارة في الزوايا، شجر على الجوانب
function cityLot(c,lx,lz,b,lite){ const g=new T.Group(); const wk=E.dOpt(c,'walk'), cb=E.dOpt(c,'curb'), pz=E.dOpt(c,'plaza'); const H=lite?.004:.035;
  g.add(Box(3,H,3,mtex('walk'+wk.k,walkTex(wk.c)),1.5,0,1.5));
  const inner=b?(pz.k==='grass'?mtex('lawnA',TX.lawn(),{color:'#8CC65E'}):pz.k==='stone'?mtex('walkstone',walkTex('#C9C3B8')):pz.k==='tile'?mtex('walktile'+wk.k,walkTex(shadeHex(wk.c,.25),'tile')):mtex('walkl'+wk.k,walkTex(shadeHex(wk.c,.2)))):mtex('lawnB',TX.lawn(),{color:'#7AB650'});
  g.add(Box(2.3,H+.012,2.3,inner,1.5,0,1.5)); if(lite) return g;
  // الحافة: أبيض/نحاسي/... أو مقاطع صفراء وسوداء
  for(const [x,z,ax] of [[1.5,.03,'x'],[1.5,2.97,'x'],[.03,1.5,'z'],[2.97,1.5,'z']]){ const n=cb.k==='yb'?8:1; for(let i=0;i<n;i++){ const L=3/n, p=-1.5+L/2+i*L, m=mat(cb.k==='yb'?(i%2?'#2B2B2B':'#F2C94C'):cb.c); g.add(ax==='x'?Box(L,.075,.06,m,x+p,0,z):Box(.06,.075,L,m,x,0,z+p)); } }
  // الورود وسط الأرصفة
  for(const [x,z,ry] of [[1.5,.2,0],[1.5,2.8,0],[.2,1.5,Math.PI/2],[2.8,1.5,Math.PI/2]]){ const p=planter(c); p.position.set(x,.03,z); p.rotation.y=ry; g.add(p); }
  // الإنارة في الزوايا والشجر على الجوانب
  for(const [x,z] of [[.18,.18],[2.82,.18],[.18,2.82],[2.82,2.82]]){ const l=cityLamp(c); if(l){ l.position.set(x,.03,z); g.add(l); } }
  for(const [x,z] of [[.6,.2],[2.4,2.8],[.2,2.4],[2.8,.6]]){ const t=cityTree(c); if(t){ t.position.set(x,.03,z); g.add(t); } }
  return g; }
// شكل طبيعي متعرّج (للحدائق والبحيرات): دائرة بحافة متموّجة
function blob(r,seed,y,m){ const rr=E.rng(seed), p1=rr()*6, p2=rr()*6, p3=rr()*6, sh0=new T.Shape(); for(let i=0;i<=48;i++){ const a=i/48*Math.PI*2, R=r*(1+.08*Math.sin(3*a+p1)+.05*Math.sin(5*a+p2)+.03*Math.sin(7*a+p3)); const x=Math.cos(a)*R, z=Math.sin(a)*R; i?sh0.lineTo(x,z):sh0.moveTo(x,z); }
  const ms=new T.Mesh(new T.ShapeGeometry(sh0),m); ms.rotation.x=Math.PI/2; ms.position.y=y; ms.receiveShadow=true; return ms; }
const LAKEM=()=>M('lakeMat2',()=>lin(new T.MeshToonMaterial({gradientMap:TOON,color:'#8FD3F4',side:T.DoubleSide})));
const LAKED=()=>M('lakeDeep2',()=>lin(new T.MeshToonMaterial({gradientMap:TOON,color:'#62B8E6',side:T.DoubleSide})));
const SANDM=()=>M('lakeSand',()=>lin(new T.MeshToonMaterial({gradientMap:TOON,color:'#EBD9AE',side:T.DoubleSide})));
const LAWNM=()=>M('parkLawn',()=>lin(new T.MeshToonMaterial({gradientMap:TOON,color:'#9BD36A',side:T.DoubleSide})));
const HEDGEM=()=>M('parkLawn2',()=>lin(new T.MeshToonMaterial({gradientMap:TOON,color:'#7DBF4E',side:T.DoubleSide})));
// حديقة المدينة: مروج بحواف متعرّجة وممر ملتوٍ وأشجار متفرقة وأحواض ورد بيضاوية، ولكل أرض قطعة وسطى مختلفة
function parkCell(c,k,lite){ const g=new T.Group(), sd=c.id*13+k*7, rr=E.rng(sd); const b0=blob(1.5,sd,.012,HEDGEM()); b0.position.set(1.5,.012,1.5); g.add(b0); const b1=blob(1.3,sd+1,.02,LAWNM()); b1.position.set(1.5,.02,1.5); g.add(b1); if(lite) return g;
  const pm=mtex('walkpark',walkTex('#E3CFA2')); const pth=[[.05,.9+rr()*1.2],[.8,1.2+rr()*.6],[1.5,1.5+(rr()-.5)*.5],[2.2,1.8-rr()*.6],[2.95,.9+rr()*1.2]]; const cv=new T.CatmullRomCurve3(pth.map(p=>new T.Vector3(p[0],0,p[1]))).getPoints(30).map(v=>[v.x,v.z]); g.add(new T.Mesh(strip(cv,.24,.026),pm));
  const kind=k%3, cs=flowerCols(c), [fx0,fz0]=cv[15];
  if(kind===0){ const roof=Cone(.5,.28,mat('#C47E4A'),0,.6,0,8); const gz=G(Cyl(.45,.45,.05,mtex('wood',TX.wood()),0,.02,0,8),roof); for(let a=0;a<8;a+=2){ const an=a*Math.PI/4; gz.add(Cyl(.022,.022,.55,mat('#F4EDE3'),Math.cos(an)*.38,.02,Math.sin(an)*.38,6)); } gz.position.set(fx0,0,fz0); g.add(gz); }
  else if(kind===1){ const fb=blob(.5,sd+5,.03,mat('#6E4A2A')); fb.position.set(fx0,.03,fz0); g.add(fb); for(let i=0;i<18;i++){ const a=i*.9, r=.08+(i%4)*.1; g.add(Sph(.045,mat(cs[i%cs.length]),fx0+Math.cos(a)*r,.1,fz0+Math.sin(a)*r,1,1,1,6)); } }
  else { const t=tree(1.15,'#3F8F35'); t.position.set(fx0,.02,fz0); g.add(t); }
  const away=(x,z)=>cv.every(p=>Math.hypot(p[0]-x,p[1]-z)>.38)&&Math.hypot(x-fx0,z-fz0)>.6;
  for(let i=0,n=0;i<40&&n<6;i++){ const a=rr()*6.28, r=.5+rr()*.85, x=1.5+Math.cos(a)*r, z=1.5+Math.sin(a)*r; if(!away(x,z)) continue; n++; const t=n%3===0?(cityTree(c,1.2)||tree(.7)):(n%3===1?tree(.6+rr()*.3,'#4FA83A'):bush(1.3)); t.position.set(x,.02,z); g.add(t); }
  for(let i=0,n=0;i<30&&n<2;i++){ const a=rr()*6.28, r=.6+rr()*.6, x=1.5+Math.cos(a)*r, z=1.5+Math.sin(a)*r; if(!away(x,z)) continue; n++; const fb=blob(.22,sd+20+n,.03,mat(E.dOpt(c,'curb').c)); fb.scale.set(1.6,1,1); fb.position.set(x,.03,z); g.add(fb); for(let j=0;j<6;j++) g.add(Sph(.04,mat(cs[(j+n)%cs.length]),x+(j-2.5)*.08,.08,z+(j%2?.05:-.05),1,1,1,6)); }
  const wd=mtex('wood',TX.wood()); [8,22].forEach(ix=>{ const p=cv[ix], q=cv[ix+1], an=Math.atan2(-(q[1]-p[1]),q[0]-p[0]); const bn=G(Box(.34,.03,.12,wd,0,.1,0),Box(.34,.1,.025,wd,0,.13,-.055),Box(.03,.1,.1,mat('#3A3A3A'),-.14,0,0),Box(.03,.1,.1,mat('#3A3A3A'),.14,0,0)); bn.position.set(p[0]+Math.sin(an)*.25,.02,p[1]+Math.cos(an)*.25); bn.rotation.y=an+Math.PI; g.add(bn); });
  return g; }
// بحيرة المدينة: شاطئ رملي متعرّج وماء بزنابق وقصب وبط، ورصيف خشبي في أول أرض منها
function lakeCell(c,k,lite,root){ const g=new T.Group(), sd=c.id*17+k*11; const sb=blob(1.5,sd,.015,SANDM()); sb.position.set(1.5,.015,1.5); g.add(sb); const w=blob(1.22,sd+1,.03,LAKEM()); w.position.set(1.5,.03,1.5); g.add(w); if(lite) return g;
  const dp=blob(.62,sd+2,.034,LAKED()); dp.position.set(1.5,.034,1.5); g.add(dp);
  const rr=E.rng(sd+3); for(let i=0;i<5;i++){ const a=rr()*6.28, r=.3+rr()*.7; const lp=new T.Mesh(new T.CircleGeometry(.09,10),mat('#4FA83A')); lp.rotation.x=-Math.PI/2; lp.position.set(1.5+Math.cos(a)*r,.04,1.5+Math.sin(a)*r); g.add(lp); if(i%2) g.add(Sph(.03,mat('#FF8FB1'),lp.position.x,.06,lp.position.z,1,.6,1,6)); }
  for(let i=0;i<9;i++){ const a=rr()*6.28, r=1.22+rr()*.12; const x=1.5+Math.cos(a)*r, z=1.5+Math.sin(a)*r; for(let j=0;j<3;j++) g.add(Cyl(.012,.018,.22+rr()*.12,mat('#5E9E33'),x+(j-1)*.04,.02,z,5)); }
  for(let i=0;i<4;i++){ const a=rr()*6.28, rk=rock(1.4+rr()); rk.position.set(1.5+Math.cos(a)*1.38,.01,1.5+Math.sin(a)*1.38); g.add(rk); }
  if(k===0){ const wd=mtex('wood',TX.wood()); g.add(Box(.3,.04,.95,wd,1.5,.06,.55)); for(const z of [.15,.5,.9]) for(const x of [1.38,1.62]) g.add(Cyl(.02,.02,.1,wd,x,0,z,6)); }
  if(root){ const ducks=[0,1].map(i=>{ const d=G(Sph(.07,mat('#FFFFFF'),0,.05,0,1.3,.8,1),Sph(.045,mat(i?'#2F8F4A':'#FFFFFF'),.08,.12,0),Cone(.02,.05,mat('#F28C28'),.13,.1,0,6)); d.children[2].rotation.z=-Math.PI/2; return d; }); const dg=new T.Group(); ducks.forEach(d=>dg.add(d));
    dg.userData.anim=t=>ducks.forEach((d,i)=>{ const a=t/(5200+i*1700)+i*3; d.position.set(1.5+Math.cos(a)*.7,.04+Math.sin(t/400+i)*.008,1.5+Math.sin(a)*.55); d.rotation.y=-a-Math.PI; }); g.userData.ducks=dg; }
  return g; }
// إذا تلاصقت أرضا حديقة (أو بحيرة) يُغطّى الشارع بينهما بشكل متعرّج فيلتحمان
function gapFills(c,lay,spc,out){ const gp=lay.gap; const by={}; lay.qr.forEach(([q,r],i)=>{ if(spc[i]) by[q+','+r]=spc[i]; }); let n=0;
  const fill=(k,x,z,R)=>{ n++; const sd=c.id*29+n*5; if(k==='park'){ const a=blob(R+.15,sd,.012,HEDGEM()); a.position.set(x,.012,z); out.add(a); const b=blob(R,sd+1,.02,LAWNM()); b.position.set(x,.02,z); out.add(b); const t=tree(.65,'#4FA83A'); t.position.set(x+.3,.02,z-.2); out.add(t); }
    else { const a=blob(R+.25,sd,.015,SANDM()); a.position.set(x,.015,z); out.add(a); const b=blob(R,sd+1,.03,LAKEM()); b.position.set(x,.03,z); out.add(b); } };
  Object.entries(by).forEach(([key,k])=>{ const [q,r]=key.split(',').map(Number), [x,z]=lay.at(q,r), cx=x+1.5, cz=z+1.5, P=lay.P;
    if(by[(q+1)+','+r]===k) fill(k,cx+P/2,cz,1.1+gp*.15);
    if(by[q+','+(r+1)]===k) fill(k,cx,cz+P/2,1.1+gp*.15);
    if(by[(q+1)+','+r]===k&&by[q+','+(r+1)]===k&&by[(q+1)+','+(r+1)]===k) fill(k,cx+P/2,cz+P/2,1.3+gp*.2); }); }
// ---------- أمن المدينة في المشهد: الأبواب والسور والحلول والثغرات ----------
const STONE=()=>mtex('st#D9C49A',TX.stone(),{color:'#D9C49A'});
function policeCar(){ const g=car('#FFFFFF'); g.add(Box(.34,.03,.185,mat('#1F4E9C'),0,.075,0)); const r=new T.MeshStandardMaterial({color:'#E8263A',emissive:'#E8263A',emissiveIntensity:1}), b=new T.MeshStandardMaterial({color:'#2F6BFF',emissive:'#2F6BFF',emissiveIntensity:0}); g.add(Box(.04,.03,.06,r,-.02,.2,-.035),Box(.04,.03,.06,b,-.02,.2,.035)); g.userData.anim=t=>{ const on=Math.floor(t/260)%2; r.emissiveIntensity=on?1.6:0; b.emissiveIntensity=on?0:1.6; }; return g; }
const cop=()=>person({col:'#1F4E9C',shemagh:'#1F4E9C'});
// يحوّل نقطة محلية للباب (u: على امتداد الطريق للخارج، v: عرضياً) إلى إحداثيات المدينة
const gateAt=(q,u,v)=>[q.x+q.dx*u-q.dz*v, q.z+q.dz*u+q.dx*v];
const gateRot=q=>Math.atan2(-q.dz,q.dx);
function citySecurity(c,W,g){ const x=E.sec(c), lay=W.lay, cr=lay.core, fx=k=>x.fixed[k];
  // الأبواب: برجان وعقد فوق الطريق ولوحة باسم الباب
  W.gates.forEach(q=>{ const gg=new T.Group(), sm=STONE(); for(const v of [-.62,.62]) gg.add(Box(.34,1.0,.34,sm,0,0,v),Box(.42,.1,.42,mat('#C47E4A'),0,1.0,v)); gg.add(Box(.3,.2,1.6,sm,0,.85,0)); for(let i=0;i<5;i++) gg.add(Box(.3,.08,.14,sm,0,1.05,-.6+i*.3));
    const [gx,gz]=gateAt(q,.55,0); gg.position.set(gx,0,gz); gg.rotation.y=gateRot(q); g.add(gg); const lb=signSprite(q.n,'#3A3A3A','#FFF6E2',.36); lb.position.set(gx,1.55,gz); g.add(lb);
    const f=fx(q.k);
    if(f==='cars') for(const v of [-.75,.75]){ const pc=policeCar(); const [px,pz]=gateAt(q,1.4,v); pc.position.set(px,0,pz); pc.rotation.y=gateRot(q)+Math.PI/2; pc.scale.setScalar(1.6); g.add(pc); const cp=cop(); const [ox,oz]=gateAt(q,1.0,v*.55); cp.position.set(ox,0,oz); cp.rotation.y=gateRot(q); cp.scale.setScalar(1.4); g.add(cp); }
    if(f==='scan'){ const bt=G(Box(.5,.42,.5,mat('#F4EDE3'),0,0,0),Box(.56,.06,.56,mat('#2F6B57'),0,.42,0),Box(.04,.2,.36,GLASS,.26,.15,0)); const [bx,bz]=gateAt(q,1.5,.75); bt.position.set(bx,0,bz); bt.rotation.y=gateRot(q); g.add(bt);
      const ar=G(Box(.1,.7,.1,mat('#9AA5AE'),0,0,-.42),Box(.1,.7,.1,mat('#9AA5AE'),0,0,.42),Box(.14,.12,.96,mat('#F28C28'),0,.7,0)); const [ax,az]=gateAt(q,2.2,0); ar.position.set(ax,0,az); ar.rotation.y=gateRot(q); g.add(ar);
      const arm=new T.Group(); arm.add(Box(.06,.06,.9,mat('#E8263A'),0,0,.45)); for(let i=0;i<3;i++) arm.add(Box(.065,.065,.12,mat('#FFFFFF'),0,0,.15+i*.3)); const pv=new T.Group(); pv.add(Box(.12,.32,.12,mat('#3A3A3A'),0,0,0)); arm.position.y=.3; pv.add(arm); const [vx,vz]=gateAt(q,1.9,-.5); pv.position.set(vx,0,vz); pv.rotation.y=gateRot(q); g.add(pv);
      pv.userData.anim=t=>{ const k=(t/4200+q.dx*.3)%1; arm.rotation.x=-(k>.55&&k<.85?Math.PI/2.4:0); }; const cp=cop(); const [ox,oz]=gateAt(q,1.5,.4); cp.position.set(ox,0,oz); cp.scale.setScalar(1.4); g.add(cp); }
    if(x.known[q.k]&&!f&&!q.extra){ const w=signSprite('⚠️ ثغرة: '+q.n,'#C0392B','#FFFFFF',.42); const [wx,wz]=gateAt(q,1.3,0); w.position.set(wx,2.1,wz); g.add(w); } });
  // السور أو الكاميرات حول المدينة، مفتوح عند الطرق والأبواب
  const off=.75, X0=cr[0]-off, X1=cr[2]+off, Z0=cr[1]-off, Z1=cr[3]+off; const inR=(p)=>p[0]>X0&&p[0]<X1&&p[1]>Z0&&p[1]<Z1; const gapsAt=[...W.roads.map(r=>{ const i=r.findIndex(p=>!inR(p)); if(i<1) return r[0]; const a=r[i-1], b=r[i]; return [(a[0]+b[0])/2,(a[1]+b[1])/2]; }),...W.gates.map(q=>[q.x,q.z])];
  const near=(px,pz)=>W.roads.some(r=>dSeg(px,pz,r)<.62)||W.gates.some(q=>Math.hypot(px-q.x,pz-q.z)<.85||(q.pts.length>1&&dSeg(px,pz,q.pts)<.6));
  if(fx('wall')==='wall'){ const sm=STONE(), wg=new T.Group(), st=.36; const side=(ax,a0,a1,fix)=>{ for(let u=a0+st/2;u<a1;u+=st){ const [px,pz]=ax==='x'?[u,fix]:[fix,u]; if(near(px,pz)) continue; wg.add(ax==='x'?Box(st+.01,.5,.2,sm,px,0,pz):Box(.2,.5,st+.01,sm,px,0,pz)); if(Math.round((u-a0)/st)%2) wg.add(ax==='x'?Box(.18,.1,.22,sm,px,.5,pz):Box(.22,.1,.18,sm,px,.5,pz)); } };
    side('x',X0,X1,Z0); side('x',X0,X1,Z1); side('z',Z0,Z1,X0); side('z',Z0,Z1,X1); for(const [tx,tz] of [[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1]]) wg.add(Cyl(.32,.36,.85,sm,tx,0,tz,8),Cone(.38,.4,mat('#C47E4A'),tx,.85,tz,8)); g.add(mergeStatic(wg)); }
  if(x.towers) [[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1]].forEach(([tx,tz],i)=>{ const sm=STONE(), t=new T.Group(); t.add(Cyl(.4,.46,1.7,sm,0,0,0,10),Cyl(.55,.5,.12,sm,0,1.7,0,10)); for(let a=0;a<8;a++){ const an=a*Math.PI/4; t.add(Box(.14,.16,.14,sm,Math.cos(an)*.48,1.82,Math.sin(an)*.48)); } t.add(Cone(.5,.45,mat('#C47E4A'),0,2.25,0,10)); for(const an of [0,1,2,3]) t.add(Cyl(.03,.03,.3,mtex('wood',TX.wood()),Math.cos(an*Math.PI/2+.8)*.36,1.95,Math.sin(an*Math.PI/2+.8)*.36,5));
    const gd=cop(); gd.position.set(.15,1.82,.1); gd.scale.setScalar(1.3); t.add(gd); const lm=new T.MeshStandardMaterial({color:'#FFF3C4',emissive:'#FFE08A',emissiveIntensity:1.3}); const hd=new T.Group(); hd.add(Box(.16,.12,.12,mat('#3A3A3A'),.08,0,0),Box(.02,.1,.1,lm,.17,0,0)); const beam=new T.Mesh(new T.ConeGeometry(.35,2.2,12,1,true),new T.MeshBasicMaterial({color:'#FFF6C8',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide})); beam.rotation.z=Math.PI/2; beam.position.x=1.25; hd.add(beam); hd.position.set(-.15,2.0,0); t.add(hd);
    hd.userData.anim=tt=>{ hd.rotation.y=tt/2400+i*1.6; hd.rotation.z=-.35; }; t.position.set(tx,0,tz); g.add(t); });
  if(fx('wall')==='cam'){ const pts=[]; for(let u=X0;u<=X1+.01;u+=(X1-X0)/4) pts.push([u,Z0],[u,Z1]); for(let u=Z0+(Z1-Z0)/4;u<Z1-.01;u+=(Z1-Z0)/4) pts.push([X0,u],[X1,u]); pts.forEach(([px,pz],i)=>{ if(gapsAt.some(p=>Math.hypot(p[0]-px,p[1]-pz)<.7)) return; const hd=G(Box(.16,.08,.08,mat('#3A3A3A'),.06,0,0),Cyl(.03,.03,.02,GLASS,.15,.02,0,8)); hd.position.y=.95; const pl=G(Cyl(.025,.03,.95,mat('#9AA5AE'),0,0,0,6),hd); pl.position.set(px,0,pz); hd.userData.anim=t=>{ hd.rotation.y=Math.atan2(-pz,-px)*-1+Math.sin(t/1500+i)*.6; }; g.add(pl); }); }
  if(x.known.wall&&!fx('wall')){ const w=signSprite('⚠️ ثغرة: أطراف المدينة بلا سور','#C0392B','#FFFFFF',.42); w.position.set(X1,1.6,Z0); g.add(w); }
  // الشاحنات: إطار أشعة أو فرقة تفتيش على طريق الباب الشرقي
  const qe=W.gates.find(q=>q.k==='e');
  if(fx('truck')==='xray'){ const fr=G(Box(.14,1.1,.14,mat('#3A3A3A'),0,0,-.55),Box(.14,1.1,.14,mat('#3A3A3A'),0,0,.55),Box(.5,.18,1.3,mat('#F2C94C'),0,1.1,0)); const glow=new T.Mesh(new T.PlaneGeometry(.95,1.0),new T.MeshBasicMaterial({color:'#7FD3FF',transparent:true,opacity:.25,side:T.DoubleSide})); glow.rotation.y=Math.PI/2; glow.position.y=.55; fr.add(glow); glow.userData.anim=t=>{ glow.material.opacity=.15+.15*Math.abs(Math.sin(t/300)); }; const [fx2,fz2]=gateAt(qe,3.2,0); fr.position.set(fx2,0,fz2); fr.rotation.y=gateRot(qe); g.add(fr); }
  if(fx('truck')==='team') for(const v of [-.5,.5]){ const cp=cop(); const [ox,oz]=gateAt(qe,3.2,v); cp.position.set(ox,0,oz); cp.scale.setScalar(1.4); g.add(cp); for(let i=0;i<3;i++){ const cn=G(Cone(.06,.16,mat('#F28C28'),0,0,0,8),Cyl(.065,.065,.03,mat('#FFFFFF'),0,.06,0,8)); const [cx2,cz2]=gateAt(qe,2.7+i*.35,v*.45); cn.position.set(cx2,0,cz2); g.add(cn); } }
  if(x.known.truck&&!fx('truck')){ const w=signSprite('⚠️ ثغرة: شاحنات الشحن بلا تفتيش','#C0392B','#FFFFFF',.42); const [wx,wz]=gateAt(qe,3.2,0); w.position.set(wx,1.6,wz); g.add(w); }
  // النهر: الجزء الأقرب للمدينة
  const rv=W.rivers[0]; let seg=[]; rv.pts.forEach((p,i)=>{ if(Math.hypot(p[0],p[1])<Math.hypot(cr[2],cr[3])+9*lay.k) seg.push(i); }); seg=seg.length>8?seg:rv.pts.map((p,i)=>i).slice(150,230); const sp=seg.map(i=>rv.pts[i]);
  if(fx('river')==='boat'&&sp.length>3){ const bt=G(Box(.5,.1,.2,mat('#FFFFFF'),0,.02,0),Box(.5,.03,.21,mat('#1F4E9C'),0,.08,0),Box(.16,.12,.16,mat('#F4EDE3'),-.05,.1,0)); const lt=new T.MeshStandardMaterial({color:'#2F6BFF',emissive:'#2F6BFF',emissiveIntensity:1}); bt.add(Box(.04,.04,.04,lt,-.05,.24,0)); bt.scale.setScalar(1.6); g.add(bt); const fl=follower(sp.concat([...sp].reverse()),.6); bt.userData.anim=t=>{ const p=fl(t); bt.position.set(p.x,.06,p.z); bt.rotation.y=p.a; lt.emissiveIntensity=Math.floor(t/300)%2?1.5:0; }; }
  if(fx('river')==='fence'&&sp.length>3){ const fg2=new T.Group(), wd=mtex('wood',TX.wood()); for(let j=0;j<sp.length-3;j+=3){ const i0=seg[j], p=rv.pts[i0], q2=rv.pts[Math.min(i0+3,rv.pts.length-1)]; const dx=q2[0]-p[0], dz=q2[1]-p[1], L=Math.hypot(dx,dz)||1, nx=-dz/L, nz=dx/L; const sg=(nx*p[0]+nz*p[1])>0?-1:1, o=(rv.ws[i0]/2+.9)*sg; const ax=p[0]+nx*o, az=p[1]+nz*o, bx=q2[0]+nx*o, bz=q2[1]+nz*o; fg2.add(Box(.05,.32,.05,wd,ax,0,az)); const r2=Box(L,.04,.03,wd,(ax+bx)/2,.22,(az+bz)/2); r2.rotation.y=Math.atan2(-(bz-az),bx-ax); fg2.add(r2); const r3=r2.clone(); r3.position.y=.12; fg2.add(r3); } g.add(mergeStatic(fg2)); }
  if(x.known.river&&!fx('river')&&sp.length){ const m=sp[sp.length>>1]; const w=signSprite('⚠️ ثغرة: النهر بلا حراسة','#C0392B','#FFFFFF',.42); w.position.set(m[0],1.4,m[1]); g.add(w); }
  // الليل: كشافات في الزوايا أو دورية على الطريق الدائري
  if(fx('night')==='lights') for(const [tx,tz] of [[cr[0]-.35,cr[1]-.35],[cr[2]+.35,cr[1]-.35],[cr[0]-.35,cr[3]+.35],[cr[2]+.35,cr[3]+.35]]){ const lm=new T.MeshStandardMaterial({color:'#FFF3C4',emissive:'#FFE08A',emissiveIntensity:1.2}); const tw=G(Cyl(.05,.08,2.2,mat('#7A7F86'),0,0,0,8),Box(.5,.06,.5,mat('#7A7F86'),0,2.2,0)); for(const [a,b] of [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]]) tw.add(Box(.12,.12,.06,lm,a,2.28,b)); tw.position.set(tx,0,tz); g.add(tw); }
  if(x.known.night&&!fx('night')){ const w=signSprite('⚠️ ثغرة: شوارع مظلمة','#C0392B','#FFFFFF',.42); w.position.set(cr[0],1.6,cr[3]); g.add(w); }
  // الخزنة عند مبنى الأمانة
  const am=c.bld.find(b=>b.n==='مبنى الأمانة'), L=am&&lay.lots[am.lot]; if(L){ const [lx,lz]=L;
    if(fx('vault')==='safe'){ const sf=G(Box(.42,.46,.36,mat('#5E6670',{metalness:.5,roughness:.35}),0,0,0),Cyl(.08,.08,.03,mat('#C9CED4'),0,.24,.19,12)); sf.children[1].rotation.x=Math.PI/2; sf.position.set(lx+2.72,.04,lz+.3); g.add(sf); }
    if(fx('vault')==='guard'){ const bt=G(Box(.42,.5,.42,mat('#F4EDE3'),0,0,0),Box(.48,.06,.48,mat('#1F4E9C'),0,.5,0),Box(.03,.2,.3,GLASS,.22,.18,0)); bt.position.set(lx+2.7,.04,lz+.3); g.add(bt); const cp=cop(); cp.position.set(lx+2.3,.04,lz+.25); cp.scale.setScalar(1.4); g.add(cp); }
    if(x.known.vault&&!fx('vault')){ const w=signSprite('⚠️ ثغرة: خزنة الصندوق','#C0392B','#FFFFFF',.42); w.position.set(lx+1.5,2.6,lz+1.5); g.add(w); } } }
// يتبع مساراً مغلقاً بسرعة ثابتة، مع وقفات اختيارية عند نقاط: يرجع {x,z,a,stop}
function follower(pts,speed,stops){ const cum=[0]; for(let i=1;i<pts.length;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const L=cum[cum.length-1]||1; const st=(stops||[]).map(([i,ms])=>[cum[i],ms/1000]).sort((a,b)=>a[0]-b[0]); const Tm=L/speed+st.reduce((a,b)=>a+b[1],0);
  return t=>{ let tt=(t/1000)%Tm, d=0, stop=false; for(const [sd,sm] of st){ const reach=(sd-d)/speed; if(tt<reach){ d+=tt*speed; tt=-1; break; } tt-=reach; d=sd; if(tt<sm){ stop=true; tt=-1; break; } tt-=sm; } if(tt>=0) d+=tt*speed; d=Math.min(d,L);
    let i=1; while(i<cum.length-1&&cum[i]<d) i++; const a=pts[i-1], b=pts[i], e=(d-cum[i-1])/((cum[i]-cum[i-1])||1); return {x:a[0]+(b[0]-a[0])*e, z:a[1]+(b[1]-a[1])*e, a:Math.atan2(-(b[1]-a[1]),b[0]-a[0]), stop}; }; }
// ناس وسيارات وشاحنات وشرطة في المدينة
function cityAgents(c,W,g){ const lay=W.lay, cr=lay.core, x=E.sec(c), r=E.rng(c.id*97+3), has=n=>c.bld.some(b=>b.n===n&&b.st==='done'); if(!c.woke&&!c.bld.length) return;
  const ag=new T.Group(); g.add(ag); const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]];
  const lots=lay.lots, nW=Math.min(22,12+c.bld.length); const cols=['#FFFFFF','#F4EDE3','#E8DCC8','#3A3A3A','#2F6B57'];
  for(let i=0;i<nW;i++){ const [lx,lz]=lots[Math.floor(r()*Math.min(lots.length,30))]; const o=.16; let pts=rect(lx-o,lz-o,lx+3+o,lz+3+o); if(r()<.5) pts=[...pts].reverse(); const k=Math.floor(r()*4); pts=pts.slice(k,4).concat(pts.slice(0,k)); pts.push(pts[0]);
    const p=person({col:cols[i%5],shemagh:i%3?'#E8463A':'#FFFFFF',kid:i%6===5}); p.scale.setScalar(1.5); ag.add(p); const fl=follower(pts,.32+r()*.12), ph=r()*90000; p.userData.anim=t=>{ const q=fl(t+ph); p.position.set(q.x,.04,q.z); p.rotation.y=q.a+Math.PI/2; const sw=Math.sin((t+ph)/140)*.5; p.userData.legs[0].rotation.x=sw; p.userData.legs[1].rotation.x=-sw; }; }
  const ring=rect(cr[0]+.12,cr[1]+.12,cr[2]-.12,cr[3]-.12), ccol=['#E8463A','#4B8BC4','#F2C94C','#FFFFFF','#3A3A3A','#2F6B57'];
  for(let i=0;i<5;i++){ const cm=car(ccol[i]); cm.scale.setScalar(1.6); ag.add(cm); const fl=follower(ring,1.3), ph=i*((cr[2]-cr[0])*2+(cr[3]-cr[1])*2)/5/1.3*1000; cm.userData.anim=t=>{ const q=fl(t+ph); cm.position.set(q.x,.02,q.z); cm.rotation.y=q.a; }; }
  // الشرطة تجول إن بُني مركز شرطة أو دورية ليلية
  if(has('مركز شرطة')||x.fixed.night==='patrol'){ const n=x.fixed.night==='patrol'&&has('مركز شرطة')?2:1; for(let i=0;i<n;i++){ const pc=policeCar(); pc.scale.setScalar(1.6); ag.add(pc); const rr2=[...ring].reverse(), fl=follower(rr2,1.1), an=pc.userData.anim; pc.userData.anim=t=>{ an(t); const q=fl(t+i*14000); pc.position.set(q.x,.02,q.z+(0)); pc.rotation.y=q.a; }; } }
  // شاحنات الشحن: تأتي من طريق باب، وتقف عند التفتيش إن وُجد، ثم تدخل وتدور وتخرج
  W.gates.forEach((q,i)=>{ if(q.extra||q.pts.length<6||i%2&&c.bld.length<8) return; const out=q.pts.slice(0,Math.min(q.pts.length,24)).reverse(); const [ex,ez]=[q.x-q.dx*.12,q.z-q.dz*.12];
    const corner=[q.dz?(i%2?cr[0]+.12:cr[2]-.12):ex, q.dx?(i%2?cr[1]+.12:cr[3]-.12):ez]; const pts=out.concat([[ex,ez],corner]); const back=[...pts].reverse(); const full=pts.concat(back.slice(1));
    const chk=(x.fixed[q.k]==='scan'||x.fixed[q.k]==='cars'||(q.k==='e'&&x.fixed.truck))?(()=>{ const k0=q.pts.findIndex(p=>Math.hypot(p[0]-q.x,p[1]-q.z)>1.6); return k0<0?-1:out.length-1-k0; })():-1;
    const tk=truck(['#2F6B57','#4B8BC4','#C47E4A','#E8463A'][i]); tk.scale.setScalar(1.8); ag.add(tk); const fl=follower(full,1.0,chk>0?[[chk,1600],[pts.length-1,2200]]:[[pts.length-1,2200]]), ph=i*7000; tk.userData.anim=t=>{ const p=fl(t+ph); tk.position.set(p.x,.02,p.z); tk.rotation.y=p.a; }; }); }
function buildCity(c,ctx){ const g=new T.Group(); const has=n=>c.bld.some(b=>b.n===n&&b.st==='done');
  const hoods=E.cityHoods(c); const W=cityWorld(c), lay=W.lay; const paved=has('طريق سريع'); const ext=W.ext, n=hoods.length;
  if(!ctx){ g.add(island(-60*lay.k,60*lay.k)); g.add(nature(c,{f:(X,Z)=>[X,Z],u:1,ks:.6,dens:.75})); }
  const near=(x,z,R)=>!ctx||Math.hypot(x-ctx.cx,z-ctx.cz)<R;
  const dm=mtex('dirtroad',TX.path()); const am=mtex('asphalt',TX.asphalt()); const sm=paved?am:dm; const H=ctx?.006:.012;
  // طريق من المدينة إلى كل حي، وطريق دائري حول أراضي المشاريع
  W.roads.forEach(rd=>{ const ms=new T.Mesh(strip(rd,.5,H+.004),sm); ms.receiveShadow=true; g.add(ms); if(paved){ const lm=new T.Mesh(strip(rd,.05,H+.008),mat('#FFD23F')); g.add(lm); } });
  const cr=lay.core; for(const [x,z,w,d] of [[(cr[0]+cr[2])/2,cr[1],cr[2]-cr[0]+.5,.5],[(cr[0]+cr[2])/2,cr[3],cr[2]-cr[0]+.5,.5],[cr[0],(cr[1]+cr[3])/2,.5,cr[3]-cr[1]+.5],[cr[2],(cr[1]+cr[3])/2,.5,cr[3]-cr[1]+.5]]) g.add(Box(w,H,d,sm,x,0,z));
  { const P=lay.P, gp=lay.gap, sw=gp-.3, X0=lay.at(0,0)[0], Z0=lay.at(0,0)[1]; const blvd=gp>1.5, mg=new T.Group();
    const lineX=i=>X0+i*P-gp/2, lineZ=i=>Z0+i*P-gp/2;
    for(let i=1;i<lay.cols;i++) g.add(Box(sw,H*.8,cr[3]-cr[1],sm,lineX(i),0,(cr[1]+cr[3])/2));
    for(let i=1;i<lay.rows;i++) g.add(Box(cr[2]-cr[0],H*.8,sw,sm,(cr[0]+cr[2])/2,0,lineZ(i)));
    // الجادّات: جزيرة وسطية مزروعة بين كل تقاطعين (حسب ورود المدينة وشجرها)
    if(blvd&&!ctx){ const cm=mat(E.dOpt(c,'curb').c), lw=mtex('lawnA',TX.lawn(),{color:'#8CC65E'});
      const seg=(x,z,len,rot)=>{ const sg=new T.Group(); sg.add(Box(len,.06,.42,cm,0,0,0),Box(len-.06,.065,.34,lw,0,.002,0)); const n=Math.max(2,Math.round(len/.8)); for(let k=0;k<n;k++){ const px=-len/2+(k+.5)*len/n; if(k%2){ const t=cityTree(c,.9); if(t){ t.position.set(px,.06,0); sg.add(t); } } else { const pl=planter(c,.5); pl.position.set(px,.05,0); pl.scale.set(1,1,1.4); sg.add(pl); } } sg.position.set(x,0,z); sg.rotation.y=rot; mg.add(sg); };
      const X2=E.cx(c), kd={}; lay.qr.forEach(([q,r],i)=>{ kd[q+','+r]=X2.park.includes(i)?'p':X2.lake.includes(i)?'l':''; }); const joined=(a,b)=>kd[a]&&kd[a]===kd[b];
      for(let i=1;i<lay.cols;i++) for(let r=0;r<lay.rows;r++){ if(joined((i-1)+','+r,i+','+r)) continue; const z=Z0+r*P+1.5; seg(lineX(i),z,2.6,Math.PI/2); }
      for(let i=1;i<lay.rows;i++) for(let q=0;q<lay.cols;q++){ if(joined(q+','+(i-1),q+','+i)) continue; const x=X0+q*P+1.5; seg(x,lineZ(i),2.6,0); }
      g.add(mergeStatic(mg)); } }
  if(has('كورنيش البحر')&&!ctx){ const wm=mtex('water',TX.water(),{roughness:.15,metalness:.1}); const sea=new T.Mesh(new T.CircleGeometry(9,32),wm); sea.rotation.x=-Math.PI/2; sea.position.set(ext[2]+8,.02,ext[3]+8); g.add(sea); g.userData.sea=wm; }
  // الأحياء: مصغّرات حقيقية في مواقعها، تظهر كلما انضم حي جديد
  hoods.forEach((s,i)=>{ const ct=lay.centers[i]; if(!ct) return; if(ctx&&s===ctx.s) return; const [cx,cz]=ct; const L=E.lvlOf(s); const pg=new T.Group(); pg.position.set(cx-E.HS/2,0,cz-E.HS/2);
    const mini=hoodMini(s,E.HS,2.6,!!ctx&&near(cx,cz,6.5)); pg.add(mini); pg.userData.mini=mini; pg.userData.ctr=[cx,cz];
    const lab=signSprite((c.amin===s.id?'🔑 ':'')+'حي '+(s.hayName||E.ar(s.hay)),c.woty===s.id?'#F28C28':(s.id===E.get().me?'#2F8F4A':'#9B5B2E'),'#FFF6E2',ctx?.6:1.05); lab.position.set(E.HS/2,1.9+L*.12,E.HS/2); pg.add(lab);
    if(!ctx&&s.bld.some(b=>b.st==='build')){ const hm=signSprite('🔨 يبني','#C47E4A','#FFF6E2',.5); hm.position.set(E.HS/2,2.6+L*.12,E.HS/2); pg.add(hm); }
    pg.userData.pick={kind:'plot',s}; g.add(pg); picks.push(pg); });
  // أراضي مشاريع المدينة خلف الصف الأول، تُبنى بالترتيب
  E.ensureLots(c); const cb=c.bld.filter(b=>b.sz); let signs=0, k2=0; const byLot={}; cb.forEach(b=>byLot[b.lot]=b); const nxs=nextProjects(c); LOD=ctx?.4:.6; const lotG=new T.Group();
  const XP=E.cx(c), spc={}; XP.park.forEach(i=>spc[i]='park'); XP.lake.forEach(i=>spc[i]='lake');
  lay.lots.forEach(([lx,lz],i)=>{ if(!near(lx+1.5,lz+1.5,22)||!spc[i]) return; const lg=spc[i]==='park'?parkCell(c,XP.park.indexOf(i),!!ctx):lakeCell(c,XP.lake.indexOf(i),!!ctx,!ctx); lg.position.set(lx,0,lz); lotG.add(lg); if(lg.userData.ducks){ lg.userData.ducks.position.set(lx,0,lz); g.add(lg.userData.ducks); } });
  if(!ctx) gapFills(c,lay,spc,lotG);
  lay.lots.forEach(([lx,lz],i)=>{ if(!near(lx+1.5,lz+1.5,22)||spc[i]) return; const b=byLot[i]; const lg=cityLot(c,lx,lz,b,!!ctx); lg.position.set(lx,0,lz); lotG.add(lg);
    if(b){ let m; const off=(3-b.sz)/2; if(b.st==='build'){ m=construction(b.sz,true); const bar=dynSprite(300,92,.45); bar.position.set(b.sz/2,2.3,b.sz/2); m.add(bar); m.userData.bar=bar; } else { m=new T.Group(); const mm2=tintModel(model(b.n,b.sz,{}),b.col&&E.canColor(b.n)?(E.DS.bcol.find(x=>x.k===b.col)||{}).c:null); if(mm2.userData.smoke) m.userData.smoke=mm2.userData.smoke; m.add(mergeStatic(mm2)); } if(!ctx&&b.st==='done'&&b.t1>E.now()-2*E.DAY){ const nw=signSprite('✨ جديد','#2F6B57','#FFF6E2',.55); nw.position.set(b.sz/2,b.sz*.9+1.4,b.sz/2); m.add(nw); } m.position.set(lx+off,.04,lz+off); b._lx=lx+off; b._ly=lz+off; m.userData.cbld=b; g.add(m); picks.push(m); }
    else { const nx=nxs[k2++];
      if(nx){ const pole=G(Cyl(.03,.03,.5,mtex('wood',TX.wood()),-.4,0,0,6),Cyl(.03,.03,.5,mtex('wood',TX.wood()),.4,0,0,6),Box(1,.34,.04,mtex('wood',TX.wood()),0,.42,0)); pole.position.set(lx+1.5,0,lz+1.5); g.add(pole);
        const sp=dynSprite(460,170,.9); sp.position.set(lx+1.5,1.25,lz+1.5); sp.userData.need={c,n:nx.n}; drawNeed(sp,c,nx); needSprites.push(sp); const hit=G(Box(2.6,.6,2.6,new T.MeshBasicMaterial({visible:false}),1.3,0,1.3)); hit.position.set(lx+.2,0,lz+.2); hit.userData.pick={kind:'need',c,n:nx.n}; g.add(sp,hit); }
      if(R.lotNums&&!ctx){ const ln=signSprite('أرض '+E.ar(i+1),'#C47E4A','#FFF6E2',.32); ln.position.set(lx+1.5,.45,lz+(nx?2.6:1.5)); g.add(ln); }
      else if(signs<2 && c.woke){ signs++; const sb=signBoard('أرض لمشاريع المدينة','#2F8F4A',1.1); sb.position.set(lx+1.5,.42,lz+1.5); g.add(sb,Cyl(.03,.03,.42,mtex('wood',TX.wood()),lx+1.1,0,lz+1.5,6),Cyl(.03,.03,.42,mtex('wood',TX.wood()),lx+1.9,0,lz+1.5,6)); } } });
  const mg=mergeStatic(lotG); mg.traverse(o=>{ if(o.isMesh){ o.castShadow=!ctx; o.receiveShadow=true; } }); g.add(mg); LOD=1;
  // الزينة التي وزّعها الأمين
  if(!ctx) (c.deco||[]).forEach(d=>{ const o=cityDecoObj(c,d.k); o.position.set(d.x,.045,d.z); o.userData.pick={kind:'cdeco',d}; g.add(o); });
  const cz0=lay.core[3];
  if(ctx) return g;
  citySecurity(c,W,g); cityAgents(c,W,g);
  if(has('جسور مشاة')) for(const [x,z,ry] of [[0,cr[1],0],[0,cr[3],0],[cr[0],0,Math.PI/2],[cr[2],0,Math.PI/2]]){ const br=G(Box(1.4,.08,.4,mat('#4BA7E0'),0,1.0,0),Cyl(.05,.05,1,mat('#DDD'),-.65,0,0,6),Cyl(.05,.05,1,mat('#DDD'),.65,0,0,6)); br.position.set(x,0,z); br.rotation.y=ry; g.add(br); }
  if(has('ساهر')){ const s2=G(Cyl(.04,.04,1.2,mat('#555'),0,0,0,8),Box(.25,.18,.2,mat('#333'),0,1.15,0)); s2.position.set(cr[2]+.5,0,1); g.add(s2); }
  if(paved) for(const [x,z] of [[cr[2]+.4,cr[3]+.4],[cr[0]-.4,cr[1]-.4]]){ const tl=AF('city/trafficlight_A',.3,x,z,0,0,1.1); if(tl) g.add(tl); }
  if(has('مطار')){ const pl=G(Sph(.3,mat('#FFFFFF'),0,0,0,4,1,1),Box(.45,.04,2.4,mat('#FFFFFF'),0,0,0),Box(.22,.6,.04,mat('#4BA7E0'),-1,.3,0)); g.add(pl); g.userData.plane=pl; g.userData.planeBox=ext; }
  if(!c.woke){ const zz=[]; const mx=(lay.core[0]+lay.core[2])/2, mz=(lay.core[1]+lay.core[3])/2; for(let i=0;i<6;i++){ const s=signSprite('z','rgba(0,0,0,0)','#FFFFFF',.9); s.position.set(mx-6+i*2.4,3,mz); g.add(s); zz.push(s); } g.userData.zz=zz; }
  return g; }

// ---------- الشخصيات المتحركة ----------
let agents=[], agentKey='', world_gates=[];
// بوابات الحي: طرفا كل شارع داخلي على السور، و«خارجها» على الطريق المحيط
function hayGates(s){ const Gs=E.grid(s), SL=E.streetLines(Gs), out=[]; const ro=-.85, RO=Gs+.85;
  SL.forEach(L=>{ const c=L+.5; out.push({x:c,y:-.15,rot:0,ox:c,oy:ro,side:0,dx:0,dy:1},{x:c,y:Gs+.15,rot:0,ox:c,oy:RO,side:2,dx:0,dy:-1},{x:-.15,y:c,rot:Math.PI/2,ox:ro,oy:c,side:3,dx:1,dy:0},{x:Gs+.15,y:c,rot:Math.PI/2,ox:RO,oy:c,side:1,dx:-1,dy:0}); }); return out; }
// مسار على الطريق المحيط (مع عقارب الساعة) من نقطة إلى نقطة
function ringPath(Gs,p,ps,q,qs){ const a=-.85,b=Gs+.85; const C=[[b,a],[b,b],[a,b],[a,a]]; const path=[]; let s=ps; let guard=0; while(s!==qs&&guard++<5){ path.push(C[s]); s=(s+1)%4; } path.push(q); return path; }
function gateTrip(s,g0,kind){ const Gs=E.grid(s), gs=world_gates; if(!gs.length) return null; const police=E.city(s.city).bld.some(b=>b.n==='مركز شرطة'&&b.st==='done');
  const gA=g0||gs[Math.floor(Math.random()*gs.length)]; let gB=gs[Math.floor(Math.random()*gs.length)]; if(gB===gA&&gs.length>1) gB=gs[(gs.indexOf(gA)+1)%gs.length];
  const wait=police?(kind==='car'?1400:900):0; const path=[];
  path.push([gA.ox,gA.oy,0],[gA.x,gA.y,wait,gA]);
  // داخل الحي على الشوارع فقط: إلى التقاطع ثم إلى البوابة الأخرى
  const SL=E.streetLines(Gs); const L0=SL[0]+.5; const ix=gA.dx?gB.x<0||gB.x>Gs?L0:gB.x:gA.x, iy=gA.dy?(gB.y<0||gB.y>Gs?L0:gB.y):gA.y;
  const mid=[gA.dy?gA.x:(gB.dx?L0:gB.x), gA.dx?gA.y:(gB.dy?L0:gB.y)]; path.push([mid[0],mid[1],kind==='walker'&&Math.random()<.5?1500:0]);
  if(kind==='walker'&&Math.random()<.6){ const occ=E.occupied(s); const bs=s.bld.filter(b=>b.st==='done'&&b.sz); if(bs.length){ const b=bs[Math.floor(Math.random()*bs.length)]; path.push([b.x+b.sz/2,b.y+b.sz+.1,2500]); path.push([mid[0],mid[1],0]); } }
  path.push([gB.x,gB.y,0,gB],[gB.ox,gB.oy,0]);
  ringPath(Gs,null,gB.side,[gA.ox,gA.oy],gA.side).forEach(p=>path.push([p[0],p[1],0]));
  return path; }
function buildAgents(s,g){ agents=[]; const Gs=E.grid(s); const done=s.bld.filter(b=>b.st==='done'&&b.sz); const occ=E.occupied(s); const free=[]; for(let i=0;i<Gs;i++)for(let j=0;j<Gs;j++) if(!occ[i+','+j]) free.push([i+.5,j+.5]);
  const rnd=E.rng(s.id+Gs*7+done.length); const pick=()=>free.length?free[Math.floor(rnd()*free.length)]:[Gs/2,Gs/2];
  const add=(o,a)=>{ g.add(o); a.o=o; agents.push(a); };
  const active=s.bld.filter(b=>b.st==='build'); const nB=E.builders(s);
  active.forEach(b=>{ const p=b.sz?[b.x-.15,b.y+b.sz*.6]:[-1.3+rnd()*(Gs+2.6),-.85]; const hm=Box(.02,.12,.02,mat('#7A4A22'),.08,.15,0); const o=person({vest:1}); o.add(hm); add(o,{k:'builder',x:p[0],y:p[1],hammer:hm}); });
  for(let i=active.length;i<nB;i++){ const o=person({vest:1}); o.rotation.z=1.3; add(o,{k:'sleep',x:Gs+.6+i*.3,y:-1.5}); }
  s.bld.filter(b=>b.st==='move').forEach(b=>add(person({vest:1,carry:1}),{k:'walker',x:b.x+.2,y:b.y+.2,tx:b.x+b.sz-.2,ty:b.y+b.sz-.2,sp:.00025,box:[b.x+.1,b.y+.1,b.x+b.sz-.1,b.y+b.sz-.1]}));
  const ppl=Math.min(18,Math.floor(E.people(s)/4)); for(let i=0;i<ppl;i++){ const kid=rnd()<.35; const SL=E.streetLines(Gs), on={vert:rnd()<.5,L:SL[Math.floor(rnd()*SL.length)],side:rnd()<.5?-1:1}, c=on.L+.5+on.side*.43, ps=.4+rnd()*(Gs-.8), x=on.vert?c:ps, y=on.vert?ps:c; add(person({kid,col:rnd()<.35?['#FF8C42','#4BA7E0','#4FA83A','#FFD23F'][i%4]:'#FFFFFF',shemagh:rnd()<.5?'#E8463A':'#FFFFFF'}),{k:'street',x,y,on,route:[],sp:kid?.00026:.0002+rnd()*.00006,kid,wait:rnd()*3000}); }
  done.forEach(b=>{ if(b.n==='مزرعة'||b.n==='مزرعة نخيل') add(person({col:'#4BA7E0'}),{k:'walker',x:b.x+.3,y:b.y+.3,tx:b.x+1.7,ty:b.y+1.7,sp:.00015,box:[b.x+.2,b.y+.2,b.x+1.8,b.y+1.8]});
    if(b.n==='ساحة ألعاب'||b.n==='حديقة الحي') for(let i=0;i<3;i++) add(person({kid:1,col:['#FF8C42','#4BA7E0','#FFD23F'][i]}),{k:'walker',kid:1,x:b.x+.5+i*.4,y:b.y+1.2,tx:b.x+1.5,ty:b.y+.5,sp:.0003,box:[b.x+.2,b.y+.2,b.x+1.8,b.y+1.8]}); });
  if(E.has(s,'طرق')){ const n=2+(E.has(s,'محطة وقود')?2:0)+(E.has(s,'مواقف سيارات')?1:0); const cf=['city/car_taxi','city/car_sedan','city/car_hatchback','city/car_stationwagon']; for(let i=0;i<n;i++){ const cm=AF(cf[i%4],.4,0,0,0,0); const o=cm||car(['#FFFFFF','#E8463A','#4BA7E0','#FFD23F','#4FA83A'][i%5]); const a={k:'trip',kind:'car',sp:.0007,lane:.17,delay:i*2500}; add(o,a); } }
  // شاحنات الشحن: لكل مصنع على الشارع شاحنة تأتي فتحمّل الإنتاج وتخرج من البوابة
  done.filter(b=>E.needsRoad(b.n)).forEach((b,i)=>{ const sp=loadSpot(s,b); if(!sp) return; const o=truck(cargoCol(b.n)); add(o,{k:'trip',kind:'car',sp:.0006,lane:.17,delay:1500+i*3200,mk:()=>shipTrip(s,b,sp)}); });
  // زوّار يدخلون ويخرجون من البوابات مشياً
  const nv=Math.min(6,2+Math.floor(E.people(s)/20)); for(let i=0;i<nv;i++) add(person({col:['#FFFFFF','#FFFFFF','#4BA7E0','#FF8C42'][i%4],shemagh:i%2?'#E8463A':'#FFFFFF'}),{k:'trip',kind:'walker',sp:.00024,lane:.43,delay:i*1800});
  if(!E.has(s,'طرق')) for(let i=0;i<3;i++) add(chick(),{k:'walker',x:Gs+.8,y:Gs*.3+i,tx:Gs+1.2,ty:Gs*.5,sp:.00012,face:-Math.PI/2,box:[Gs+.4,1,Gs+1.6,Gs-1]});
}
// وضعية الماشي/السيارة: التفاف تدريجي، والسيارة على يمين الطريق والماشي على الرصيف، وخطوات الأرجل حسب المسافة
function pose(a,o,dx,dy,step,dt){ const car=a.kind==='car'; const L=Math.hypot(dx,dy); if(L>1e-6){ const w=Math.atan2(dx,dy)+(car?-Math.PI/2:(a.face||0)); if(a.ry==null) a.ry=w; a.ry+=Math.atan2(Math.sin(w-a.ry),Math.cos(w-a.ry))*Math.min(1,dt/(car?220:160)); o.rotation.y=a.ry;
    const off=a.lane||0, tx=-dy/L*off, ty=dx/L*off, kk=Math.min(1,step/(car?.25:.12)+.02); a.ox=(a.ox||0)+(tx-(a.ox||0))*kk; a.oy=(a.oy||0)+(ty-(a.oy||0))*kk; }
  o.rotation.x=0; o.rotation.z=0;
  a.ph=(a.ph||0)+step*28; const lg=o.userData.legs; if(lg){ const sw=step>0?Math.sin(a.ph)*.55:lg[0].rotation.x*.8; lg[0].rotation.x=sw; lg[1].rotation.x=-sw; }
  o.position.set(a.x+(a.ox||0), car?.04:(step>0?Math.abs(Math.sin(a.ph))*.008:0), a.y+(a.oy||0)); }
// مسار على الأرصفة: من الشارع الحالي إلى التقاطع ثم على الشارع الآخر
function streetRoute(a,s,target){ const Gs=E.grid(s), SL=E.streetLines(Gs); const nv=!a.on.vert; let L2=SL[Math.floor(Math.random()*SL.length)], pos=.4+Math.random()*(Gs-.8);
  if(target){ L2=SL.reduce((b,L)=>Math.abs(L+.5-(nv?target[0]:target[1]))<Math.abs(b+.5-(nv?target[0]:target[1]))?L:b,SL[0]); pos=nv?target[1]:target[0]; }
  const side2=Math.random()<.5?-1:1, c2=L2+.5+side2*.43; const corner=a.on.vert?[a.x,c2]:[c2,a.y]; const end=nv?[c2,pos]:[pos,c2];
  a.on={vert:nv,L:L2,side:side2}; a.route=[corner,end]; }
function stepAgents(dt,t,s){ const Gs=E.grid(s); const h=E.hourOf(E.now()); const prayer=[5,12.3,15.6,18.1,19.5].some(p=>h>p-.4&&h<p+.2); const mosque=s.bld.find(b=>(b.n==='مسجد'||b.n==='جامع الحي')&&b.st==='done');
  for(const a of agents){ const o=a.o;
    if(a.k==='trip'){ if(a.delay>0){ a.delay-=dt; o.visible=false; continue; } o.visible=true;
      if(!a.path||a.i>=a.path.length){ if(a.mk&&a.path){ a.path=null; a.delay=7000+Math.random()*6000; o.visible=false; continue; } if(a.mk){ const tr=a.mk(); a.path=tr&&tr.path; a.loadI=tr&&tr.loadI; } else a.path=gateTrip(s,null,a.kind); a.i=0; if(!a.path){ o.visible=false; a.delay=1e9; continue; } const p0=a.path[0]; a.x=p0[0]; a.y=p0[1]; a.i=1; }
      if(o.userData.cargo) o.userData.cargo.visible=a.i>a.loadI+1||(a.i===a.loadI+1&&(a.wait||0)<2200);
      if(a.wait>0){ a.wait-=dt; if(a.gate&&a.gate.arm) a.gate.arm.rotation.z=a.wait<500?Math.min(1.3,(500-a.wait)/300):0; if(a.wait<=0&&a.gate&&a.gate.arm) setTimeout(()=>{ if(a.gate&&a.gate.arm) a.gate.arm.rotation.z=0; },700); continue; }
      const tp=a.path[a.i]; const dx=tp[0]-a.x, dy=tp[1]-a.y, dist=Math.hypot(dx,dy);
      if(a.kind==='car'&&dist>.03){ const ux=dx/dist, uy=dy/dist, px=a.x+(a.ox||0), py=a.y+(a.oy||0); let block=false; for(const b of agents){ if(b===a||!b.o.visible||b.k==='sleep'||b.k==='builder') continue; const bx=b.x+(b.ox||0)-px, by=b.y+(b.oy||0)-py, ah=bx*ux+by*uy, lat=Math.abs(-bx*uy+by*ux); if(b.kind==='car'&&Math.cos((b.ry||0)-(a.ry||0))<.5) continue; if(ah>0&&ah<(b.kind==='car'?.7:.55)&&lat<(b.kind==='car'?.2:.3)){ block=true; break; } } if(block){ pose(a,o,dx,dy,0,dt); continue; } }
      if(dist<.03){ a.x=tp[0]; a.y=tp[1]; if(tp[2]>0){ a.wait=tp[2]; a.gate=tp[3]||null; } a.i++; continue; }
      const st=Math.min(dist,a.sp*dt); a.x+=dx/dist*st; a.y+=dy/dist*st; pose(a,o,dx,dy,st,dt); continue; }
    if(a.k==='street'){ if(a.wait>0){ a.wait-=dt; pose(a,o,0,0,0,dt); continue; } if(!a.route.length){ const goM=prayer&&mosque&&!a.kid; streetRoute(a,s,goM?[mosque.x+mosque.sz/2,mosque.y+mosque.sz/2]:null); }
      const tp=a.route[0], dx=tp[0]-a.x, dy=tp[1]-a.y, dist=Math.hypot(dx,dy); if(dist<.02){ a.route.shift(); if(!a.route.length) a.wait=Math.random()<.4?1500+Math.random()*4000:300; continue; } const st=Math.min(dist,a.sp*dt); a.x+=dx/dist*st; a.y+=dy/dist*st; pose(a,o,dx,dy,st,dt); continue; }
    if(a.k==='car'){ a.p=(a.p+a.sp*dt)%1; const L=Gs+2.6, r=-1.3+.45, seg=L-.9, d=a.p*4*seg; let x,y,ry;
      if(d<seg){x=r+d;y=r+.15;ry=0;} else if(d<2*seg){x=r+seg-.15;y=r+d-seg;ry=-Math.PI/2;} else if(d<3*seg){x=r+seg-(d-2*seg);y=r+seg-.15;ry=Math.PI;} else {x=r+.15;y=r+seg-(d-3*seg);ry=Math.PI/2;} o.position.set(x,.04,y); o.rotation.y=ry; continue; }
    if(a.k==='builder'){ o.position.set(a.x,0,a.y); o.rotation.y=-.8; a.hammer.rotation.z=Math.sin(t/150)*.9; continue; }
    if(a.k==='sleep'){ o.position.set(a.x,.05,a.y); continue; }
    if(a.wait>0){ a.wait-=dt; pose(a,o,0,0,0,dt); continue; }
    const dx=a.tx-a.x, dy=a.ty-a.y, dist=Math.hypot(dx,dy);
    if(dist<.05){ a.wait=400+Math.random()*2600; if(a.box){ a.tx=a.box[0]+Math.random()*(a.box[2]-a.box[0]); a.ty=a.box[1]+Math.random()*(a.box[3]-a.box[1]); } else if(prayer&&mosque&&!a.kid){ a.tx=mosque.x+mosque.sz/2+(Math.random()-.5)*.3; a.ty=mosque.y+mosque.sz+.15; } else { a.tx=.5+Math.random()*(Gs-1); a.ty=.5+Math.random()*(Gs-1); } continue; }
    const st=Math.min(dist,a.sp*dt); a.x+=dx/dist*st; a.y+=dy/dist*st; pose(a,o,dx,dy,st,dt); } }

// ---------- البناء والتحديث ----------
const smokes=[];
// التكبير على حي في المدينة يُظهره كاملاً في مكانه (مبانيه الحقيقية وزرعه وناسه) بدل المصغّر، دون الانتقال إليه
let focus={id:null};
function hoodDetail(s){ const g=new T.Group(); g.add(hoodMini(s,E.HS,2.6,true)); const Gs=E.grid(s), L=GMAX+5.2, k=E.HS/L, o0=2.6+(GMAX-Gs)/2;
  const ppl=new T.Group(); ppl.scale.setScalar(k); ppl.position.set(o0*k,0,o0*k); g.add(ppl); const r=E.rng(s.id*7+3); const lines=E.streetLines(Gs); const anims=[];
  const n=Math.min(10,3+Math.round(E.lvlOf(s)*1.5)); const cols=['#2E6FB0','#E8463A','#F2C94C','#FFFFFF','#2F8F4A','#9B5B2E'];
  for(let i=0;i<n;i++){ const p=person({col:cols[i%6],kid:r()<.25}); ppl.add(p); const ln=lines.length?lines[i%lines.length]+.5:-.6, horiz=i%2===0, side=(r()<.5?-.4:.4), sp=.00006+r()*.00003, ph=r();
    anims.push(t=>{ const u=((t*sp+ph)%2), v=(u<1?u:2-u)*(Gs+1.4)-.7; const dir=u<1?1:-1; if(horiz) p.position.set(v,.06,ln+side); else p.position.set(ln+side,.06,v); p.rotation.y=horiz?(dir>0?Math.PI/2:-Math.PI/2):(dir>0?0:Math.PI); const lg=p.userData.legs; if(lg) lg.forEach((l,j)=>l.rotation.x=Math.sin(t/140+j*Math.PI)*.5); }); }
  g.traverse(o=>{ if(o.userData.anim) anims.push(o.userData.anim); }); g.userData.anims=anims; return g; }
function cityFocus(){ let best=null; if(dist<22*FK){ let bd=1e9; for(const pg of picks){ const pk=pg.userData.pick; if(!pk||pk.kind!=='plot'||!pg.userData.ctr) continue; const d=Math.hypot(pg.userData.ctr[0]-target.x,pg.userData.ctr[1]-target.z); if(d<bd){ bd=d; best=pg; } } if(bd>E.HS*1.3) best=null; }
  if(best===focus.pg) return; if(focus.pg){ focus.pg.remove(focus.g); focus.pg.userData.mini.visible=true; focus.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  focus={id:null}; if(!best) return; const g=hoodDetail(best.userData.pick.s); best.add(g); best.userData.mini.visible=false; focus={id:best.userData.pick.s.id,pg:best,g}; }
R.focusId=()=>focus.id;
function rebuild(){ focus={id:null};
  if(world){ scene.remove(world); world.traverse(o=>{ if(o.geometry&&!o.isInstancedMeshShared) o.geometry.dispose(); }); }
  picks=[]; bubbles=[]; updaters=[]; agents=[]; needSprites=[];
  const S=E.get(); let g;
  if(sceneSpec.type==='hay'){ const s=E.st(sceneSpec.sid); g=buildHay(s,sceneSpec.own); buildAgents(s,g); }
  else g=buildCity(E.city(sceneSpec.cid));
  world=g; scene.add(g);
  g.traverse(o=>{ if(o.userData.anim) updaters.push(o.userData.anim); if(o.userData.sway!=null) updaters.push(t=>{ o.rotation.z=Math.sin(t/1100+o.userData.sway)*.03; }); if(o.userData.smoke){ const [x,y,z]=o.userData.smoke; for(let i=0;i<4;i++){ const p=new T.Mesh(new T.SphereGeometry(.08,10,8),new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.8,roughness:1})); o.add(p); smokes.push(p); updaters.push(t=>{ const k=(t/1700+i/4+x)%1; p.position.set(x+Math.sin(k*6+i)*.08,y+k*.9,z); p.scale.setScalar(.6+k*1.8); p.material.opacity=.85*(1-k); }); } } });
}
function keyOf(){ const S=E.get(); if(sceneSpec.type==='hay'){ const s=E.st(sceneSpec.sid); return 'h'+s.id+'|'+E.grid(s)+'|'+E.lvlOf(s)+'|'+s.hayName+'|'+(sceneSpec.own?1:0)+'|'+s.bld.map(b=>b.n+b.st+b.x+','+b.y).join(';')+'|'+(ghost&&ghost.move?ghost.move.uid:'')+'|'+(s.deco||[]).map(d=>d.k+d.x+','+d.y).join(';')+'|'+(s.fields||[]).map(f=>f.k+f.x+','+f.y).join(';')+'|'+cityKey(E.city(s.city)); }
  return cityKey(E.city(sceneSpec.cid)); }
function cityKey(c){ return 'c'+c.id+'|'+(R.lotNums?'L':'')+'|'+!!c.woke+'|'+c.amin+'|'+c.woty+'|'+c.bld.map(b=>b.n+b.st+b.lot+(b.col||'')).join(';')+'|'+JSON.stringify(c.design||{})+'|'+JSON.stringify(c.exp||{})+'|'+JSON.stringify((c.sec&&[c.sec.fixed,c.sec.known,!!c.sec.towers])||0)+'|'+(c.deco||[]).map(d=>d.k+d.x+','+d.z).join(';')+'|'+E.cityHoods(c).map(s=>s.bld.map(b=>b.st[0]+b.x+'.'+b.y).join('')+'/'+E.lvlOf(s)+s.hayName+'/'+(s.deco||[]).length+'/'+(s.fields||[]).length).join(','); }
function updateGhost(){ if(ghostG){ scene.remove(ghostG); ghostG=null; } if(!ghost) return; const g=new T.Group(); const tm=new T.MeshBasicMaterial({color:ghost.ok?0x7CC24A:0xE8463A,transparent:true,opacity:.55}); const t=new T.Mesh(new T.BoxGeometry(ghost.sz,.1,ghost.sz),tm); t.position.set(ghost.sz/2,.06,ghost.sz/2); g.add(t);
  const m=model(ghost.def.n,ghost.sz,{}); m.traverse(o=>{ if(o.material&&!Array.isArray(o.material)){ o.material=o.material.clone(); o.material.transparent=true; o.material.opacity=.7; } }); g.add(m); g.position.set(ghost.x,0,ghost.y); ghostG=g; scene.add(g);
  // شبكة إرشادية
  const s=E.st(sceneSpec.sid), Gs=E.grid(s); const grid=new T.GridHelper(Gs,Gs,0xffffff,0xffffff); grid.material.transparent=true; grid.material.opacity=.45; grid.position.set(Gs/2-ghost.x,.1,Gs/2-ghost.y); g.add(grid); }
let lastGhost='';
function camUpdate(){ camera.position.copy(target).addScaledVector(DIR,dist); camera.lookAt(target); }
function frame(ts){ const dt=Math.min(100,ts-(lastT||ts)); lastT=ts; anim=ts;
  if(W&&H){ const k=keyOf(); if(k!==worldKey){ worldKey=k; rebuild(); }
    const gk=ghost?[ghost.x,ghost.y,ghost.ok,ghost.def.n].join():''; if(gk!==lastGhost){ lastGhost=gk; updateGhost(); }
    const night=setSky(); world.traverse(o=>{ if(o.userData.tower) o.userData.tower.emissiveIntensity=night?.7:0; });
    const S=E.get();
    if(sceneSpec.type==='hay'){ const s=E.st(sceneSpec.sid); stepAgents(dt,ts,s);
      for(const m of picks){ const b=m.userData.bld; if(!b) continue; if(m.userData.bar&&(b.st==='build'||b.st==='move'||b.st==='up')){ const p=Math.min(1,(E.now()-b.t0)/(b.t1-b.t0)); if(m.userData.prog) m.userData.prog(ts,p); if(!m.userData.lastP||Math.abs(m.userData.lastP-p)>.005||ts-(m.userData.lt||0)>1000){ m.userData.lastP=p; m.userData.lt=ts; drawProgress(m.userData.bar,p,E.dur(b.t1-E.now()),b.st==='move'?'#4BA7E0':'#7CC24A'); } }
        else if(m.userData.prog) m.userData.prog(ts,1);
        if(m.userData.crop) m.userData.crop(ts,E.ripe(s,b)); }
      for(const bb of bubbles){ const b=bb.userData.bub; const r=E.ready(s,b); bb.visible=r; if(r){ const amt=E.incOf(s,b); const lab=E.ar(amt%1?amt.toFixed(1):amt); if(bb.userData.lab!==lab){ bb.userData.lab=lab; drawBubble(bb,PRODUCT[b.n]||'💰',lab); } bb.position.y=1.15+b.sz*.25+Math.sin(ts/300+b.uid)*.06; } } }
    else { const c=E.city(sceneSpec.cid); for(const m of picks){ const b=m.userData.cbld; if(b&&m.userData.bar){ const p=Math.min(1,(E.now()-b.t0)/(b.t1-b.t0)); m.userData.prog(ts,p); if(ts-(m.userData.lt||0)>800){ m.userData.lt=ts; drawProgress(m.userData.bar,p,E.bn(b.n)+' · '+E.dur(b.t1-E.now()),'#7CC24A'); } } }
      if(world.userData.sea) world.userData.sea.map.offset.set(ts/40000,ts/60000); if(world.userData.plane){ const k=(ts/16000)%1, pb=world.userData.planeBox; world.userData.plane.position.set(pb[0]-14+k*(pb[2]-pb[0]+28),7+Math.sin(k*3),pb[1]-6+k*(pb[3]-pb[1]+12)); world.userData.plane.rotation.y=-.55; }
      if(world.userData.zz) world.userData.zz.forEach((z,i)=>{ const k=(ts/3000+i/6)%1; z.position.y=2+k*4; z.material.opacity=1-k; }); }
    if(ts-(R._nt||0)>1000){ R._nt=ts; needSprites.forEach(sp=>{ const d=E.CITYN[sp.userData.need.n]; if(d) drawNeed(sp,sp.userData.need.c,d); }); }
    if(sceneSpec.type==='hay') world.traverse(m=>{ const b=m.userData.cbld; if(b&&m.userData.bar&&b.st==='build'&&ts-(m.userData.lt||0)>1000){ m.userData.lt=ts; const p=Math.min(1,(E.now()-b.t0)/(b.t1-b.t0)); m.userData.prog&&m.userData.prog(ts,p); drawProgress(m.userData.bar,p,E.bn(b.n)+' · '+E.dur(b.t1-E.now()),'#7CC24A'); } });
    if(sceneSpec.type==='city'){ cityFocus(); if(focus.g) for(const u of focus.g.userData.anims) u(ts,dt); }
    for(const u of updaters) u(ts,dt);
    world.traverse(o=>{ if(o.userData.lamp) o.children[1].material=LAMP; });
    if(backdrop){ backdrop.userData.clouds.children.forEach(c=>{ c.userData.a+=c.userData.v*dt/1000; c.position.x=Math.cos(c.userData.a)*c.userData.r; c.position.z=Math.sin(c.userData.a)*c.userData.r; }); }
    const d=E.dayOf(E.now()); const h=E.hourOf(E.now()); const ang=(h-6)/12*Math.PI; sun.position.set(target.x+Math.cos(ang)*14+6,Math.max(4,Math.sin(ang)*20),target.z-8); sun.target.position.copy(target);
    stepFly(); camUpdate(); renderer.render(scene,camera);
    // طبقة ثنائية الأبعاد للجسيمات والعملات
    octx.clearRect(0,0,W,H); particles=particles.filter(p=>(p.life-=dt)>0); particles.forEach(p=>{ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=.0008*dt; octx.fillStyle=p.c; octx.beginPath(); octx.arc(p.x,p.y,3.5,0,7); octx.fill(); });
    floats=floats.filter(f=>(f.life-=dt)>0); floats.forEach(f=>{ const k=1-f.life/1200; octx.font='800 22px "IBM Plex Sans Arabic",sans-serif'; octx.textAlign='center'; octx.lineWidth=5; octx.strokeStyle='#4A2E1A'; octx.strokeText(f.s,f.x,f.y-k*50); octx.fillStyle='#FFD23F'; octx.fillText(f.s,f.x,f.y-k*50); });
    flyers=flyers.filter(f=>{ f.k+=dt/700; if(f.k>=1){ f.done&&f.done(); return false; } if(f.k<0) return true; const e=f.k*f.k*(3-2*f.k); const x=f.x0+(f.x1-f.x0)*e, y=f.y0+(f.y1-f.y0)*e-Math.sin(f.k*Math.PI)*70;
      if(f.em){ octx.font='24px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; octx.textAlign='center'; octx.textBaseline='middle'; octx.fillText(f.em,x,y); } else { octx.beginPath(); octx.arc(x,y,9,0,7); octx.fillStyle='#F2B33D'; octx.fill(); octx.strokeStyle='#4A2E1A'; octx.lineWidth=1.5; octx.stroke(); octx.beginPath(); octx.arc(x,y,6,0,7); octx.fillStyle='#FFD23F'; octx.fill(); } return true; });
  }
  requestAnimationFrame(frame); }
let particles=[], flyers=[], floats=[];

// ---------- واجهة R ----------
function ndc(sx,sy){ return new T.Vector2(sx/W*2-1,-(sy/H)*2+1); }
R.inv=(sx,sy)=>{ camUpdate(); camera.updateMatrixWorld(); ray.setFromCamera(ndc(sx,sy),camera); const p=new T.Vector3(); ray.ray.intersectPlane(ground,p); return [p.x,p.z]; };
R.toScreen=(x,y,z=0)=>{ camUpdate(); camera.updateMatrixWorld(); const v=new T.Vector3(x,Z(z),y).project(camera); return [(v.x+1)/2*W,(1-v.y)/2*H]; };
R.hit=(sx,sy)=>{ camUpdate(); camera.updateMatrixWorld(); ray.setFromCamera(ndc(sx,sy),camera);
  if(sceneSpec.type==='hay'){ const vis=bubbles.filter(b=>b.visible); const hb=ray.intersectObjects(vis,false); if(hb.length) return {kind:'bubble',b:hb[0].object.userData.bub};
    const hits=ray.intersectObjects(world.children,true); for(const h of hits){ let o=h.object; while(o&&o!==world){ if(o.userData.bld) return {kind:'bld',b:o.userData.bld}; if(o.userData.cbld) return {kind:'cbld',b:o.userData.cbld}; if(o.userData.pick) return o.userData.pick; o=o.parent; } }
    const [gx,gy]=R.inv(sx,sy); const s=E.st(sceneSpec.sid), Gs=E.grid(s); if(gx<-.2||gy<-.2||gx>Gs||gy>Gs) return {kind:'road'}; return {kind:'ground',x:Math.floor(gx),y:Math.floor(gy)}; }
  const hits=ray.intersectObjects(world.children,true); for(const h of hits){ let o=h.object; while(o&&o!==world){ if(o.userData.cbld) return {kind:'cbld',b:o.userData.cbld}; if(o.userData.pick) return o.userData.pick; o=o.parent; } } return {kind:'none'}; };
R.burst=(x,y,n=30)=>{ for(let i=0;i<n;i++) particles.push({x,y,vx:(Math.random()-.5)*.35,vy:-Math.random()*.45,life:900+Math.random()*500,c:['#FFD23F','#E8463A','#4FA83A','#4BA7E0','#FFFFFF'][i%5]}); };
R.fly=(x0,y0,x1,y1,n,done,em)=>{ for(let i=0;i<n;i++) flyers.push({x0:x0+(Math.random()-.5)*20,y0:y0+(Math.random()-.5)*10,x1,y1,k:-i*.12,em:i%2?null:em,done:i===n-1?done:null}); };
R.floatText=(x,y,s)=>floats.push({x,y,s,life:1200});
R.coinAt=()=>{};
R.resize=()=>{ const r=cv.getBoundingClientRect(); W=r.width; H=r.height; if(!W||!H) return; renderer.setSize(W,H,false); camera.aspect=W/H; camera.updateProjectionMatrix(); const dpr=Math.min(2,window.devicePixelRatio||1); ov.width=W*dpr; ov.height=H*dpr; ov.style.width=W+'px'; ov.style.height=H+'px'; octx.setTransform(dpr,0,0,dpr,0,0); };
R.fit=()=>{ fly=null; const sc=sun.shadow.camera; const B=sceneSpec.type==='hay'?16:28; sc.left=-B; sc.right=B; sc.top=B; sc.bottom=-B; sc.far=B*5; sc.updateProjectionMatrix(); if(sceneSpec.type==='hay'){ const s=E.st(sceneSpec.sid), Gs=E.grid(s); target.set(Gs/2,0,Gs/2+.3); dist=FK*(Gs+3)*(Gs>10?1.4:1.65)*Math.max(1,(H/W)*1.15); } else { const e=cityExtent(E.city(sceneSpec.cid)); target.set((e[0]+e[2])/2,0,(e[1]+e[3])/2+.5); const L=Math.max(e[2]-e[0],e[3]-e[1]); dist=FK*L*1.45*Math.max(1,(H/W)*1.1); const B2=L*.8; sc.left=-B2; sc.right=B2; sc.top=B2; sc.bottom=-B2; sc.far=B2*5; sc.updateProjectionMatrix(); } fitDist=dist; };
R.info=()=>{ let n=0; world&&world.traverse(()=>n++); const top=world.children.map((c,i)=>{ let t=0,m=0; c.traverse(o=>{ if(o.isMesh&&o.geometry){ m++; const g=o.geometry; t+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1); } }); return [i,m,Math.round(t)]; }).sort((a,b)=>b[2]-a[2]).slice(0,8); return Object.assign({objs:n,top},renderer.info.render); };
R.world=()=>world;
R.look=(x,z,d)=>{ target.set(x,0,z); if(d) dist=d*FK; };
R.dist=()=>dist/FK;
R.setScene=sc=>{ const ch=sceneSpec.type!==sc.type||sceneSpec.sid!==sc.sid||sceneSpec.cid!==sc.cid; sceneSpec=sc; if(ch){ worldKey=''; R.fit(); } };
R.agentsDbg=()=>agents.map(a=>[a.k,+(a.x||0).toFixed(2),+(a.y||0).toFixed(2),a.o.visible]); R.dbg=()=>agents.filter(a=>a.k==='trip').map(a=>[a.kind,+(a.x||0).toFixed(2),+(a.y||0).toFixed(2),a.i,Math.round(a.wait||0)]); R.scene=()=>sceneSpec; R.setGhost=g=>{ ghost=g; }; R.ghost=()=>ghost;
// كاميرا: سحب وتكبير يمرّان عبر R.cam
R.cam={ get x(){return 0;}, set x(v){}, get y(){return 0;}, set y(v){}, get z(){return 60*FK/dist;}, set z(v){} };
R.pan=(dx,dy)=>{ const a=R.inv(W/2,H/2), b=R.inv(W/2-dx,H/2-dy); target.x+=b[0]-a[0]; target.z+=b[1]-a[1]; };
// انتقال سلس: التصغير الزائد في الحي يفتح المدينة، والتكبير على حي في المدينة يدخله
let fitDist=0, edgeCool=0, fly=null;
R.flyTo=(x,z,d,ms=900)=>{ fly={x0:target.x,z0:target.z,d0:dist,x1:x,z1:z,d1:d,t0:performance.now(),ms}; };
function stepFly(){ if(!fly) return; const k=Math.min(1,(performance.now()-fly.t0)/fly.ms), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; target.x=fly.x0+(fly.x1-fly.x0)*e; target.z=fly.z0+(fly.z1-fly.z0)*e; dist=fly.d0+(fly.d1-fly.d0)*e; if(k>=1) fly=null; }
function edge(kind,arg){ const now=performance.now(); if(now<edgeCool||fly) return false; edgeCool=now+1400; R.onEdge&&R.onEdge(kind,arg); return true; }
R.flyHood=s=>{ const [x,z]=R.hoodCell(s); R.flyTo(x,z,11*FK,800); };
R.hoodCell=(s)=>{ const c=E.city(s.city), i=E.cityHoods(c).indexOf(s), p=E.cityLayout(c).centers[i]; return p?[p[0],p[1]]:[0,0]; };
// دخول المدينة من الحي: الكاميرا تبدأ فوق الحي ثم تبتعد لتظهر المدينة كاملة
R.introCity=s=>{ R.fit(); const [x,z]=R.hoodCell(s), tx=target.x, tz=target.z, td=dist; target.set(x,0,z); dist=9*FK; R.flyTo(tx,tz,td,1100); };
// دخول الحي من المدينة: تبدأ بعيدة ثم تقترب
R.introHay=()=>{ R.fit(); const tx=target.x,tz=target.z,td=dist; dist=td*2.4; R.flyTo(tx,tz,td,900); };
R.zoom=(f,sx,sy)=>{ if(fly) return; const nd=dist/f;
  const before=R.inv(sx,sy); dist=Math.max(5*FK,Math.min((sceneSpec.type==='hay'?fitDist*1.9:Math.max(90*FK,fitDist*1.6)),nd)); camUpdate(); const after=R.inv(sx,sy); target.x+=before[0]-after[0]; target.z+=before[1]-after[1]; };
// صور مصغرة
let tR=null, tS=null, tC=null; const thumbs={};
R.thumb=(n,sz)=>{ const key=n+sz; if(thumbs[key]) return thumbs[key]; if(!tR){ const c=document.createElement('canvas'); c.width=240; c.height=170; tR=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true}); tR.outputEncoding=T.sRGBEncoding; tR.toneMapping=T.NoToneMapping; tR.setSize(240,170,false);
    tS=new T.Scene(); tS.add(new T.HemisphereLight(0xdff0ff,0x7a8a50,.55)); const d=new T.DirectionalLight(0xfff1d6,1.5); d.position.set(5,9,3); tS.add(d); tC=new T.PerspectiveCamera(30,240/170,.1,100); }
  const s=sz||1; const g=new T.Group(); const base=Box(s+.3,.06,s+.3,mtex('grass',TX.grass()),s/2,-.06,s/2); g.add(base);
  if(sz) g.add(model(n,s,{})); else { const infra={'طرق':()=>Box(1,.04,1,mtex('asphalt',TX.asphalt()),.5,0,.5),'أرصفة':()=>Box(1,.08,.2,mtex('stone',TX.stone()),.5,0,.8),'شبكة مياه':()=>Cyl(.08,.1,.3,mat('#E8463A'),.5,0,.5),'شبكة صرف':()=>Cyl(.2,.2,.03,mat('#555'),.5,0,.5),'سور الحي':()=>{const f=fence(1,'x','#FFFFFF',.36); f.position.z=.5; return f;},'لوحة اسم الحي':()=>{const b=signBoard('حيّك','#2F8F4A',.7); b.position.set(.5,.45,.5); return b;},'شجر':()=>{const t=tree(1.4,'#4FA83A',true); t.position.set(.5,0,.5); return t;},'تركيب إنارات':()=>G(Cyl(.03,.04,1,mat('#4A6070'),.5,0,.5),Sph(.08,LAMP,.5,1,.5)),'إشارات':()=>G(Cyl(.03,.03,.8,mat('#555'),.5,0,.5),Box(.14,.36,.12,mat('#2B2B2B'),.5,.7,.5)),'مظلات انتظار':()=>G(Box(.7,.03,.35,mat('#4FA83A'),.5,.6,.5),Box(.6,.05,.14,mtex('wood',TX.wood()),.5,.2,.5)),'زخرفة الطرق':()=>{const f=flowers(2); f.position.set(.5,0,.5); f.scale.setScalar(2); return f;},'مصنع مياه':()=>{const w=waterSite(2,.5,.5); w.scale.setScalar(.6); w.position.set(.5,0,.5); w.children.forEach(c=>{ if(c.isSprite) c.visible=false; }); return w;}}[n]; if(infra) g.add(infra()); }
  tS.add(g); const c=new T.Vector3(s/2,s*.25,s/2); tC.position.copy(c).addScaledVector(DIR,s*3.4+1.4); tC.lookAt(c); tR.render(tS,tC); thumbs[key]=tR.domElement.toDataURL(); tS.remove(g); return thumbs[key]; };
R.init=canvas=>{ cv=canvas; renderer=new T.WebGLRenderer({canvas:cv,antialias:true}); renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.NoToneMapping;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene(); camera=new T.PerspectiveCamera(FOV,1,1,1200);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.left=-16; sc.right=16; sc.top=16; sc.bottom=-16; sc.near=1; sc.far=80; sun.shadow.bias=-.0008; sun.shadow.normalBias=.02;
  scene.add(sun,sun.target,hemi,amb); backdrop=makeBackdrop(); backdrop.position.set(8,0,8); scene.add(backdrop);
  ov=document.createElement('canvas'); ov.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2'; cv.parentNode.appendChild(ov); octx=ov.getContext('2d');
  R.resize(); new ResizeObserver(()=>{ R.resize(); }).observe(cv); requestAnimationFrame(frame); };
R._world=c=>cityWorld(c);
// أدوات للّقطات التعبيرية في الملف التعريفي (لا أثر لها على اللعب)
R._kit=()=>({T,person,policeCar,car,truck,Box,Sph,Cyl,Cone,mat,signSprite,sun,hemi,amb,scene:world&&world.parent});
window.R=R;
})();
