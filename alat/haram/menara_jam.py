"""Lukis menara jam latar. Guna: python3 alat/haram/menara_jam.py   -> aset/haram/menara_jam.webp dan menara_jam_c.webp"""
import base64,io,os
from PIL import Image
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);g=b.new_page();g.goto('file://'+H+'/alat/haram/menara_jam.html')
    for n,d in zip(('menara_jam','menara_jam_c'),g.evaluate('bina()')):
        i=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1])))
        (i if n=='menara_jam' else i.convert('RGB')).resize((384,576),Image.LANCZOS).save(f'{H}/aset/haram/{n}.webp',quality=74,method=6)
    b.close()
