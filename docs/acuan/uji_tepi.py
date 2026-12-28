import asyncio,http.server,threading,functools
from playwright.async_api import async_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='pub'));threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""()=>[...document.querySelectorAll('#css3d .p')].map(e=>{const k=[...e.querySelectorAll('kbd,.t,small')].concat(e.classList.contains('bola')?[...e.querySelectorAll('.o')]:[]);const isi=k.map(x=>x.getBoundingClientRect()),r=e.getBoundingClientRect();const f=a=>[Math.min(...a.map(q=>q.left)),Math.min(...a.map(q=>q.top)),innerWidth-Math.max(...a.map(q=>q.right)),innerHeight-Math.max(...a.map(q=>q.bottom))];return{n:e.innerText.replace(/\\s+/g,' '),isi:Math.min(...f(isi)),kotak:Math.min(...f([r]))}})"""
T0=[]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for w,h in((1366,768),(1600,1000),(1920,1080),(1920,1200)):
            for k in('aruna','meer','khade','zabx'):
                br=[]
                for mx,my in((0,0),(-1,-1),(1,-1),(-1,1),(1,1)):
                    pg=await b.new_page(viewport={'width':w,'height':h});await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?shot=pov&ui=pov&tk={k}&mx={mx}&my={my}');await pg.wait_for_function('window.SIAP===1',timeout=120000);await pg.wait_for_timeout(250)
                    d=await pg.evaluate(JS);T0.append(min(x['kotak'] for x in d));m=min(d,key=lambda x:x['isi']);m2=min(d,key=lambda x:x['kotak']);br.append(f"{mx},{my}: isi {m['isi']:.0f} kotak {m2['kotak']:.0f}");await pg.close()
                print(w,h,k,'|',' | '.join(br),flush=True)
        await b.close();print('jarak bentuk terkecil',round(min(T0),1),'dari',len(T0))
asyncio.run(main())
