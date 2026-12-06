import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1280,'height':820})
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(800)
        await pg.click('#loginF button'); await pg.wait_for_timeout(200)
        await pg.evaluate("""(()=>{ const S=E.get(); const s=E.me(); s.pts=150; s.lastL=2; s.notif=[];
          for(const n of ['طرق','أرصفة','تركيب إنارات','إشارات','سور الحي']) s.bld.push({uid:S.seq++,n,x:-1,y:-1,sz:0,st:'done',t0:0,t1:0});
          for(const [n,x,y] of [['بيوت',0,0],['مواقف سيارات',5,0],['مسجد',7,5],['بقالة',2,2],['بئر ماء',0,6]]){ const d=E.HAYN[n]; s.bld.push({uid:S.seq++,n,x,y,sz:d.sz,st:'done',t0:0,t1:0,cyc:S.t}); }
          s.bld.push({uid:S.seq++,n:'مواقف سيارات',x:3,y:4,sz:2,st:'done',t0:0,t1:0});
          const c=E.city(0); c.woke=1; c.bld.push({uid:S.seq++,n:'مركز شرطة',st:'done',x:0,y:0,sz:3}); E.fixStreets(); E.save(); })()""")
        await pg.reload(); await pg.wait_for_timeout(1500); await pg.click('#loginF button'); await pg.wait_for_timeout(300); await pg.evaluate('E.me().notif=[]')
        print(await pg.evaluate("JSON.stringify(E.me().bld.filter(b=>b.sz).map(b=>[b.n,b.x,b.y]))"))
        await pg.wait_for_timeout(6000); await pg.screenshot(path='/tmp/m0.png')
        await pg.evaluate("(()=>{ const p=R.toScreen(4.5,-0.2,0); R.pan(-(p[0]-640),-(p[1]-323)); R.zoom(3.2,640,323); })()")
        for i in range(3):
            await pg.wait_for_timeout(1600); await pg.screenshot(path=f'/tmp/m{i+1}.png')
        print(errs); await b.close()
asyncio.run(main())
