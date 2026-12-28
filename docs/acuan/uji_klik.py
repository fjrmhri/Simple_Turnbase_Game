
import asyncio,http.server,threading,functools
from playwright.async_api import async_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='pub'));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);ok=n=0;fk=[];luas=[]
        for k in('aruna','meer','khade','zabx'):
            for mx,my in((0,0),(-1,-1),(1,1)):
                pg=await b.new_page(viewport={'width':1920,'height':1200});await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?shot=pov&ui=pov&tk={k}&mx={mx}&my={my}');await pg.wait_for_function('window.SIAP===1',timeout=120000);await pg.wait_for_timeout(250)
                await pg.evaluate("()=>{window.LOG=[];document.querySelectorAll('button.p').forEach(e=>e.addEventListener('click',()=>LOG.push(+e.querySelector('kbd').innerText)))}")
                c=await pg.evaluate("()=>[...document.querySelectorAll('button.p')].map(e=>{const r=e.querySelector('kbd').getBoundingClientRect();return[+e.querySelector('kbd').innerText,r.x+r.width/2,r.y+r.height/2]})")
                for no,x,y in c:
                    await pg.evaluate('LOG.length=0');await pg.mouse.click(x,y);n+=1;ok+=await pg.evaluate('LOG.length===1&&LOG[0]')==no
                await pg.evaluate("document.activeElement.blur()");u=[]
                for i in range(4):
                    await pg.keyboard.press('Tab');u.append(await pg.evaluate("+(document.activeElement.querySelector('kbd')||{}).innerText"))
                await pg.evaluate('LOG.length=0');await pg.keyboard.press('Enter');e=await pg.evaluate('LOG[0]');fk.append((k,u,e))
                luas.append(await pg.evaluate("()=>{const h={};for(let y=0;y<innerHeight;y+=6)for(let x=0;x<innerWidth;x+=6){const e=document.elementFromPoint(x,y)?.closest('button.p');if(e){const n=e.querySelector('kbd').innerText;h[n]=(h[n]||0)+36}}return Math.min(...Object.values(h))}"));await pg.close()
        print('klik benar',ok,'dari',n);print('urutan Tab',set(str(x[1]) for x in fk),'Enter memilih',set(x[2] for x in fk));print('luas klik terkecil px2',min(luas));await b.close()
asyncio.run(main())
