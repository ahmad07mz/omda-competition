import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':600,'height':450})
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1500)
        await pg.click('#loginF button'); await pg.wait_for_timeout(300); await pg.evaluate('E.me().notif=[]')
        for i in range(5):
            await pg.wait_for_timeout(3000); print(await pg.evaluate("JSON.stringify(R.dbg().slice(0,4))"))
        print(errs); await b.close()
asyncio.run(main())
