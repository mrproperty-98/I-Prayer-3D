"""Rangka dan klip mesti sama dengan model rujukan (Fasa 1). Guna: python3 ujian/uji_rangka.py   |  --tulis <l.glb.gz> <w.glb.gz> untuk menulis rujukan"""
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));R=H+'/ujian/rangka.json';P=subprocess.Popen(['python3','-m','http.server','8896','-d',H],stdout=-3,stderr=-3);time.sleep(.7);gagal=0
UKUR="""async([m,u])=>{const T=await import('three'),i=iprayer3d;i.henti();const M=await i.avatar.muat({id:'uji'+m,url:u}),N=Object.keys(M.tulang).filter(n=>M.tulang[n].isBone).sort(),o={},v=new T.Vector3();
 for(const [n,k] of M.klip){const X=new T.AnimationMixer(M.akar);X.clipAction(k).play();o[n]=[];for(const q of [0,.33,.66,.999]){X.setTime(k.duration*q);M.akar.updateMatrixWorld(true);o[n].push(N.flatMap(j=>v.setFromMatrixPosition(M.tulang[j].matrixWorld).toArray().map(x=>+x.toFixed(4))))}X.stopAllAction()}
 // muka: semasa sujud, hidung dan dahi menyentuh sejadah
 const mu=M.akar.getObjectByName('Muka');let y=9;if(mu){const X=new T.AnimationMixer(M.akar),k=M.klip.get('sujud');X.clipAction(k).play();X.setTime(k.duration*.999);M.akar.updateMatrixWorld(true);mu.skeleton.update();const g=mu.geometry.attributes.position;for(let a=0;a<g.count;a++){mu.getVertexPosition(a,v).applyMatrix4(mu.matrixWorld);y=Math.min(y,v.y)}}
 return {tulang:N.length,klip:o,muka:!!mu,rendah:y}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();g.goto('http://localhost:8896/');g.wait_for_function('window.iprayer3d?.siap',timeout=240000)
    if '--tulis' in sys.argv:json.dump({m:{k:v for k,v in g.evaluate(UKUR,[m,u]).items() if k in('tulang','klip')} for m,u in zip(('lelaki','wanita'),sys.argv[2:])},open(R,'w'),separators=(',',':'));print('ditulis');sys.exit()
    J=json.load(open(R))
    for x in json.load(open(H+'/data/model.json'))['model']:
        m=x['id'];r=g.evaluate(UKUR,[m,x['url']]);a=J[m];beza=max(abs(p-q) for k in a['klip'] for s,t in zip(a['klip'][k],r['klip'].get(k,[])) for p,q in zip(s,t)) if set(a['klip'])==set(r['klip']) else 9
        for n,ok,i in((f'{m}: {len(a["klip"])} klip dan {a["tulang"]} tulang sama dengan rujukan',beza<.0005 and r['tulang']==a['tulang'],f'beza terbesar {beza*1000:.1f} mm'),(f'{m}: muka arca ada, hidung dan dahi sampai ke sejadah semasa sujud',r['muka'] and -.03<r['rendah']<.02,f"{r['rendah']*100:.1f} cm")):print('LULUS' if ok else 'GAGAL',n,i);gagal+=not ok
finally:P.terminate()
sys.exit(gagal>0)
