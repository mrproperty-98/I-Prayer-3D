"""Bina ikon aplikasi (PNG) daripada bentuk aset/ikon.svg dengan warna rasmi. Guna: python3 alat/ikon/bina.py   (perlu Playwright + Chrome)"""
import os
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
B='<path d="M14 50V33c0-9 8-13 18-21 10 8 18 12 18 21v17h-9V35c0-5-4-8-9-12-5 4-9 7-9 12v15z" fill="%s"/><circle cx="32" cy="45" r="4.5" fill="%s"/>'
def svg(latar,a,b,rx,z=1):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{f"<rect width=\'64\' height=\'64\' rx=\'{rx}\' fill=\'{latar}\'/>" if latar else ""}<g transform="translate({32-32*z} {32-32*z}) scale({z})">{B%(a,b)}</g></svg>'
S='#536B5C';G='#F7F5EF';E='#D8BD82'
open(H+'/aset/ikon.svg','w').write(svg(S,G,E,15))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);g=b.new_page()
    for n,w,s in(('192',192,svg(S,G,E,15)),('512',512,svg(S,G,E,15)),('180',180,svg(S,G,E,0,.86)),('topeng-512',512,svg(S,G,E,0,.72)),('lencana',96,svg('','#fff','#fff',0,1.15))):
        g.set_viewport_size({'width':w,'height':w});g.set_content(f'<body style="margin:0;background:transparent">{s.replace("<svg ","<svg style=display:block ",1)}</body>');g.screenshot(path=f'{H}/aset/ikon/{n}.png',omit_background=True)
    b.close()
