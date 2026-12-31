"""Render bahagian Masjidil Haram dengan Blender Cycles sebagai "kad cahaya".
Setiap kad = warna asas (A) + tiga cahaya berasingan dalam satu gambar (L: R langit, G matahari, B lampu malam).
Aplikasi mencampurkannya sendiri, jadi pagi hingga malam bertukar lancar tanpa lampu sebenar.
Guna: python3 bina_haram.py <folder seni kiswah> <folder keluar> [sampel=64] [bahagian,...]
Paksi Blender: x kanan, z atas, kamera memandang +y (muka kad menghadap -y)."""
import sys,os,math,numpy as np,bpy
from mathutils import Vector
SENI,OUT=sys.argv[1],sys.argv[2];SP=int(sys.argv[3]) if len(sys.argv)>3 else 64;PILIH=sys.argv[4].split(',') if len(sys.argv)>4 else ['pintu','hajar','belakang','hijr','serambi','bangunan','menara']
os.makedirs(OUT,exist_ok=True);pi,cos,sin=math.pi,math.cos,math.sin
def kosong():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=SP;c.use_denoising=True;c.max_bounces=5;c.diffuse_bounces=4;c.glossy_bounces=2;c.device='CPU'
    s.render.film_transparent=True;s.view_settings.view_transform='Standard';s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_mode='RGBA';w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;global B;B={};return s
def bahan(n,warna=(.8,.8,.8),kasar=.6,logam=0,imej=None,pancar=0,corak=None):
    if n in B:return B[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];e=t.nodes.new('ShaderNodeEmission');p.inputs['Roughness'].default_value=kasar;p.inputs['Metallic'].default_value=logam
    if imej:
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(imej);i.extension='EXTEND';src=i.outputs[0]
        r=t.nodes.new('ShaderNodeSeparateColor');t.links.new(src,r.inputs[0]);j=t.nodes.new('ShaderNodeMath');j.operation='SUBTRACT';t.links.new(r.outputs[0],j.inputs[0]);t.links.new(r.outputs[2],j.inputs[1])
        k=t.nodes.new('ShaderNodeMath');k.operation='MULTIPLY';k.use_clamp=True;k.inputs[1].default_value=2.4;t.links.new(j.outputs[0],k.inputs[0]);t.links.new(k.outputs[0],p.inputs['Metallic'])  # emas = logam
        b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.7;b.inputs['Distance'].default_value=.02;t.links.new(src,b.inputs['Height']);t.links.new(b.outputs[0],p.inputs['Normal'])
    elif corak: # marmar: urat halus
        x=t.nodes.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=corak;x.inputs['Detail'].default_value=8;x.inputs['Distortion'].default_value=1.4;o=t.nodes.new('ShaderNodeTexCoord');t.links.new(o.outputs['Object'],x.inputs['Vector']);r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.36;r.color_ramp.elements[1].position=.62
        r.color_ramp.elements[0].color=(*[c*.80 for c in warna],1);r.color_ramp.elements[1].color=(*warna,1);t.links.new(x.outputs[0],r.inputs[0]);src=r.outputs[0]
    else:v=t.nodes.new('ShaderNodeRGB');v.outputs[0].default_value=(*warna,1);src=v.outputs[0]
    t.links.new(src,p.inputs['Base Color']);t.links.new(src,e.inputs[0]);l=None
    if pancar:l=t.nodes.new('ShaderNodeEmission');l.inputs[0].default_value=(1,.78,.48,1);l.inputs[1].default_value=pancar
    B[n]=(m,t,p,e,l);return B[n]
def mod(albedo,malam):
    for m,t,p,e,l in B.values():
        o=t.nodes['Material Output'];t.links.new((e if albedo else(l if l and malam else p)).outputs[0],o.inputs['Surface'])
def jejaring(n,V,F,b,uv=None,licin=False):
    m=bpy.data.meshes.new(n);m.from_pydata([tuple(map(float,v)) for v in V],[],F);m.materials.append(b[0]);
    if uv is not None:
        u=m.uv_layers.new();
        for l in m.loops:u.data[l.index].uv=uv[l.vertex_index]
    m.update();o=bpy.data.objects.new(n,m);bpy.context.scene.collection.objects.link(o)
    if licin:
        for p in m.polygons:p.use_smooth=True
    return o
def kotak(b,x0,x1,y0,y1,z0,z1):
    V=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)];return jejaring('k',V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],b)
def putar(b,pr,cx,cy,n=24,licin=True,cz=0):
    V=[(cx+r*cos(2*pi*i/n),cy+r*sin(2*pi*i/n),cz+z) for r,z in pr for i in range(n)];F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(pr)-1) for i in range(n)];return jejaring('p',V,F,b,licin=licin)
def lengkung(t,r,h,naik=1.18):
    """garis bukaan: kaki kanan, lengkung tirus, kaki kiri. t 0..1"""
    if t<.2:return(r,h*t/.2)
    if t>.8:return(-r,h*(1-t)/.2)
    u=(t-.2)/.6;s=1 if u<.5 else -1;q=min(u,1-u)*2 # dua lengkok bertemu di puncak
    a=q*pi/2;k=.93;x=r*(1-(1-cos(a))**1.0);return(s*r*cos(a)**k,h+r*naik*(sin(a)**1.0*.86+.14*q**3))
def dinding(b,x0,x1,z0,z1,cx,r,h,y,tebal,bt=None,naik=1.18,n=40):
    """dinding dengan satu bukaan lengkung, bertebal"""
    ts=[i/n for i in range(n+1)];D=[(cx+a,z0+c) for a,c in(lengkung(t,r,h,naik) for t in ts)]
    def luar(i):
        t=ts[i]
        if t<=.2:return(x1,z0+(z1-z0)*t/.2)
        if t>=.8:return(x0,z0+(z1-z0)*(1-t)/.2)
        return(x1+(x0-x1)*(t-.2)/.6,z1)
    L=[luar(i) for i in range(n+1)];V=[(a,y,c) for a,c in D]+[(a,y,c) for a,c in L];F=[(i,n+1+i,n+2+i,i+1) for i in range(n)];jejaring('d',V,F,b)
    V=[(a,y,c) for a,c in D]+[(a,y+tebal,c) for a,c in D];jejaring('t',V,[(i,i+1,n+2+i,n+1+i) for i in range(n)],bt or b)
def jalur(b,cx,z0,r,h,lebar,y,tebal,naik=1.18,n=40,selang=None,b2=None):
    """bingkai timbul di sekeliling lengkung; selang = batu dua warna"""
    ts=[i/n for i in range(n+1)];P=[lengkung(t,r,h,naik) for t in ts];Q=[lengkung(t,r+lebar,h,naik*(r)/(r+lebar)*1.12) for t in ts]
    for g in range(2 if selang else 1):
        I=[i for i in range(n) if not selang or(i//selang)%2==g];V=[];F=[]
        for i in I:
            k=len(V);a,c,d,e=P[i],P[i+1],Q[i+1],Q[i];V+=[(cx+p[0],y-tebal,z0+p[1]) for p in(a,c,d,e)]+[(cx+p[0],y+.02,z0+p[1]) for p in(a,c,d,e)];F+=[(k,k+3,k+2,k+1),(k,k+1,k+5,k+4),(k+3,k+7,k+6,k+2),(k,k+4,k+7,k+3),(k+1,k+2,k+6,k+5)]
        jejaring('j',V,F,(b2 if g else b))
def lampu_kawasan(x,y,z,kuasa,saiz,ke,warna=(1,.9,.74)):
    l=bpy.data.lights.new('a','AREA');l.energy=kuasa;l.size=saiz;l.color=warna;o=bpy.data.objects.new('a',l);o.location=(x,y,z);o.rotation_euler=(Vector(ke)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def render(nama,w,h,W,H,z0=0,malam=(),el=48,az=30,fokus_y=-40,simpan_alfa=True):
    """w,h piksel; W,H meter; tiga cahaya + warna asas"""
    s=bpy.context.scene;s.render.resolution_x,s.render.resolution_y=w,h;s.render.resolution_percentage=100
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(W,H);c.clip_end=400;o=bpy.data.objects.new('c',c);o.location=(0,fokus_y,z0+H/2);o.rotation_euler=(pi/2,0,0);s.collection.objects.link(o);s.camera=o
    m=bpy.data.lights.new('m','SUN');m.angle=.03;mo=bpy.data.objects.new('m',m);e,a=math.radians(el),math.radians(az);mo.rotation_euler=Vector((-sin(a)*cos(e),cos(a)*cos(e),-sin(e))).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(mo)
    bg=s.world.node_tree.nodes['Background'];K={}
    for n in('A','R','G','B'):
        mod(n=='A',n=='B');bg.inputs[0].default_value=(1,1,1,1);bg.inputs[1].default_value={'R':1,'B':.0}.get(n,0);m.energy=pi if n=='G' else 0
        for x in malam:x.hide_render=n!='B'
        s.cycles.samples=16 if n=='A' else SP;s.cycles.use_denoising=n!='A';f=f'{OUT}/_{nama}_{n}.exr';s.render.filepath=f;bpy.ops.render.render(write_still=True)
        i=bpy.data.images.load(f);q=np.empty(w*h*4,np.float32);i.pixels.foreach_get(q);K[n]=q.reshape(h,w,4)[::-1];os.remove(f)
    alfa=K['A'][...,3];lum=lambda q:q[...,:3]@np.array([.2126,.7152,.0722]);A=lum(K['A']);L=np.stack([lum(K[n])/np.maximum(A,.02) for n in'RGB'],-1);np.savez_compressed(f'{OUT}/{nama}.npz',A=K['A'][...,:3].astype(np.float16),alfa=alfa.astype(np.float16),L=L.astype(np.float16));print(nama,'siap',[round(float(np.percentile(L[...,i][alfa>.5],95)),2) for i in range(3)],flush=True)
MARMAR=(.80,.785,.755)
def muka_kaabah(n,w):
    s=kosong();T=13.1;nx,nz=280,300;xs=np.linspace(-w/2,w/2,nx);zs=np.linspace(.55,T,nz);X,Z=np.meshgrid(xs,zs);r=np.random.default_rng(len(n));fr=lambda f,p:np.sin(X*f+p)
    y=.034*fr(2.1,r.uniform(0,6))+.030*fr(4.7,r.uniform(0,6))+.014*fr(9.3,1);y*=np.clip((9-Z)/9,0,1)**.6*1.4;y+=.02*np.sin(Z*1.3+X*.4);k=np.abs(X-(4.15-w/2))<1.75;y=np.where(k&(Z<8.7)&(n=='pintu'),y*.12-.03,y)
    V=np.stack([X,y,Z],-1).reshape(-1,3);uv=np.stack([(X+w/2)/w,Z/T],-1).reshape(-1,2);F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(nz-1) for i in range(nx-1)]
    c=bahan('kiswah',kasar=.42,imej=f'{SENI}/{n}.png');c[2].inputs['Sheen Weight'].default_value=.35;c[2].inputs['Sheen Roughness'].default_value=.4;jejaring('kain',V,F,c,uv,True)
    mm=bahan('marmar',MARMAR,.35,corak=.9);em=bahan('emas',(.83,.62,.27),.28,1)
    # syazarwan: kaki marmar condong dengan gelang emas pengikat kiswah
    V=[(-w/2-.6,-.52,0),(w/2+.6,-.52,0),(w/2+.6,-.46,.22),(-w/2-.6,-.46,.22),(w/2+.6,-.02,.62),(-w/2-.6,-.02,.62)];jejaring('s',V,[(0,1,2,3),(3,2,4,5)],mm)
    for i in range(int(w)):
        a=-w/2+.5+i*(w-1)/(int(w)-1);g=putar(em,[(.055,-.02),(.075,0),(.055,.02)],0,0,12);g.rotation_euler=(pi/2,0,0);g.location=(a,-.2,.5)
    kotak(mm,-w/2-.05,w/2+.05,-.05,.6,T-.12,T+.02);kotak(mm,-30,30,-60,-.4,-.2,0)
    if n=='hijr': # mizab, saluran air emas di atas dinding Hijr Ismail
        kotak(em,-.13,.13,-1.4,.2,T-.42,T-.16)
    if n=='hajar':pass
    la=[lampu_kawasan(x,-34,24,9000,3,(x*.3,0,6),(1,.93,.8)) for x in(-16,0,16)]
    h=1152 if n in('pintu','hajar') else 576;render(n,round(h*w/T),h,w,T,malam=la)
def serambi():
    """serambi gerbang: dua ruang 6 m (berulang), kubah kecil di atas, lampu gantung di dalam"""
    kosong();b=6.;mm=bahan('marmar',MARMAR,.5,corak=.6);kl=bahan('kelabu',(.42,.43,.44),.5,corak=.8);em=bahan('emas',(.83,.62,.27),.3,1);kb=bahan('kubah',(.62,.64,.63),.45);dl=bahan('dalam',(.80,.74,.63),.6,corak=.5);lp=bahan('lampu',(1,.93,.8),.3,pancar=26);kc=bahan('kisi',(.24,.19,.12),.5);kp=bahan('karpet',(.16,.22,.18),.9)
    H=6.5
    for i in range(-3,3):
        c=(i+.5)*b;x0,x1=i*b,(i+1)*b
        dinding(mm,x0,x1,0,H,c,2.2,3.0,0,.75,naik=1.05);jalur(mm,c,0,2.2,3.0,.42,0,.07,1.05,40,2,kl)
        for y,t in((5.6,.3),):dinding(dl,x0,x1,0,H,c,1.5,2.4,y,t,naik=1.05);jalur(em,c,0,1.5,2.4,.10,y,.05,1.05)
        kotak(kc,x0,x1,8.3,8.4,0,H);kotak(dl,x0,x1,.12,9,H-.35,H-.1);kotak(kp,x0,x1,.7,8.3,-.05,.01)
        for d in(-.42,.42):putar(mm,[(.24,0),(.24,.2),(.16,.3),(.15,2.3),(.26,2.6),(.26,2.75)],x0+d,5.3,16)
        # tiang depan berkembar dengan kepala tiang emas
        for d in(-.52,.52):
            xx=x0+d;putar(mm,[(.30,0),(.30,.18),(.24,.26),(.20,.36),(.185,2.55),(.20,2.62)],xx,-.20,20);putar(em,[(.20,2.60),(.23,2.68),(.33,2.92),(.36,3.02),(.36,3.08)],xx,-.20,20);kotak(mm,xx-.36,xx+.36,-.56,.1,3.05,3.2)
        # panel bulat di antara gerbang
        g=putar(em,[(.44,0),(.50,-.05),(.56,0)],0,0,32);g.rotation_euler=(pi/2,0,0);g.location=(x0,-.02,4.95);g=putar(kl,[(0.001,-.02),(.44,-.02)],0,0,8,False);g.rotation_euler=(-pi/2,0,0);g.location=(x0,-.02,4.95)
        # lis, jalur hias, dan pucuk benteng
        kotak(mm,x0,x1,-.14,.75,H-.78,H-.62);kotak(em,x0,x1,-.16,.7,H-.62,H-.57);kotak(mm,x0,x1,-.24,.75,H-.12,H+.06)
        for k in range(12):
            a=x0+(k+.5)*b/12;q=.17;jejaring('w',[(a-q,-.04,H-.38),(a,-.04,H-.58+.03),(a+q,-.04,H-.38),(a,-.04,H-.18-.03)],[(0,1,2,3)],kl if k%2 else em)
            jejaring('p',[(a-.2,-.1,H+.06),(a+.2,-.1,H+.06),(a+.2,-.1,H+.34),(a+.11,-.1,H+.46),(a,-.1,H+.68),(a-.11,-.1,H+.46),(a-.2,-.1,H+.34)],[tuple(range(7))],mm)
        putar(mm,[(2.25,H),(2.25,H+.75),(2.35,H+.8),(2.35,H+.92),(2.2,H+.95)],c,3.2,40);putar(kb,[(2.2*cos(a)**.9 if a<pi/2-.01 else .02,H+.95+2.1*sin(a)) for a in np.linspace(0,pi/2,14)],c,3.2,48)
        putar(em,[(.12,H+3.0),(.16,H+3.15),(.06,H+3.25),(.13,H+3.42),(.05,H+3.55),(.02,H+3.95)],c,3.2,14)
        for y in(2.6,6.6):putar(lp,[(.02,3.95),(.2,3.8),(.28,3.55),(.2,3.3),(.02,3.2)],c,y,16);kotak(em,c-.012,c+.012,y-.012,y+.012,3.95,H-.3)
    kotak(bahan('tanah',(.78,.77,.74),.4),-40,40,-60,.7,-.2,0)
    la=[lampu_kawasan(x,-26,20,7000,3,(x*.8,0,4),(1,.93,.8)) for x in(-18,-6,6,18)]
    render('serambi',1024,1024,12,12,malam=la)
def bangunan():
    """bangunan perluasan di belakang: tiga tingkat gerbang, dua ruang 6 m"""
    kosong();b=6.;mm=bahan('marmar',(.76,.745,.715),.55,corak=.4);kl=bahan('kelabu',(.46,.47,.48),.5,corak=.6);em=bahan('emas',(.80,.6,.27),.35,1);dl=bahan('dalam',(.60,.56,.48),.7);lp=bahan('lampu',(1,.93,.8),.3,pancar=22);kc=bahan('kaca',(.12,.15,.15),.15)
    for i in range(-3,3):
        c=(i+.5)*b;x0,x1=i*b,(i+1)*b;z=0
        for t,(H,r,h) in enumerate([(8.2,2.1,4.4),(8.2,2.1,4.4),(6.4,1.75,2.9)]):
            dinding(mm,x0,x1,z,z+H,c,r,h,0,.9,naik=1.12);jalur(mm,c,z,r,h,.36,0,.09,1.12,40,2,kl);kotak(dl,x0,x1,5,5.2,z,z+H);kotak(dl,x0,x1,.12,5,z+H-.3,z+H-.05);kotak(kl,c-r,c+r,.3,.36,z,z+1.1);kotak(em,c-r,c+r,.26,.4,z+1.1,z+1.18)
            for d in(-.38,.38):putar(mm,[(.2,z),(.2,z+.3),(.15,z+.4),(.14,z+h-.5),(.24,z+h-.1),(.24,z+h)],x0+d,-.12,14)
            kotak(mm,x0,x1,-.28,.5,z+H-.42,z+H-.12);kotak(em,x0,x1,-.30,.5,z+H-.50,z+H-.43);putar(lp,[(.02,.5),(.3,.25),(.02,0)],c,2.4,12,cz=z+h+.4)
            for k in range(8):a=x0+(k+.5)*b/8;q=.22;jejaring('w',[(a-q,-.03,z+H-.95),(a,-.03,z+H-1.25),(a+q,-.03,z+H-.95),(a,-.03,z+H-.65)],[(0,1,2,3)],kl)
            z+=H
        kotak(mm,x0,x1,-.4,.6,z,z+.35)
        for k in range(6):a=x0+(k+.5)*b/6;jejaring('p',[(a-.42,-.2,z+.35),(a+.42,-.2,z+.35),(a+.42,-.2,z+.95),(a+.2,-.2,z+1.2),(a,-.2,z+1.7),(a-.2,-.2,z+1.2),(a-.42,-.2,z+.95)],[tuple(range(7))],mm)
    kotak(bahan('tanah',(.78,.77,.74),.4),-40,40,-60,.7,-.2,0)
    la=[lampu_kawasan(x,-30,2,9000,4,(x,0,13),(1,.88,.68)) for x in(-18,-6,6,18)]
    render('bangunan',492,1024,12,25,malam=la)
def menara():
    kosong();mm=bahan('marmar',(.80,.785,.755),.5,corak=.3);kl=bahan('kelabu',(.5,.51,.52),.5);em=bahan('emas',(.83,.62,.27),.3,1);hj=bahan('hijau',(.20,.33,.25),.5);lp=bahan('lampu',(1,.93,.8),.3,pancar=9)
    kotak(mm,-3.4,3.4,-3.4,3.4,0,24)
    for z in(8,16,23.4):kotak(kl,-3.55,3.55,-3.55,3.55,z,z+.5)
    for z,h in((1.5,3.6),(10,3.2),(17.6,3.0)):jalur(kl,0,z,1.2,h*.7,.35,-3.4,.15);kotak(bahan('gelap',(.16,.15,.14),.6),-1.2,1.2,-3.45,-3.3,z,z+h*.7+.6)
    putar(mm,[(3.0,24),(3.0,44),(3.2,44.4)],0,0,8,False)
    for z in range(26,44,3):putar(kl,[(3.04,z),(3.04,z+.35)],0,0,8,False)
    def serambi_m(z,r):putar(mm,[(r,z),(r+.5,z+.6),(r+1.0,z+1.3),(r+1.5,z+2.0),(r+1.55,z+2.1),(r+1.55,z+3.1),(r+1.45,z+3.1),(r+1.45,z+2.1),(0.1,z+2.1)],0,0,16,False);putar(em,[(r+1.6,z+2.05),(r+1.6,z+2.2)],0,0,16,False);putar(lp,[(r+1.1,z+2.12),(r+1.3,z+2.3)],0,0,16,False)
    serambi_m(44,3.0);putar(mm,[(2.5,46),(2.5,62)],0,0,16)
    for z in range(48,62,3):putar(kl,[(2.54,z),(2.54,z+.4)],0,0,16)
    serambi_m(62,2.5)
    for i in range(8):a=2*pi*(i+.5)/8;putar(mm,[(.24,64),(.24,69.5),(.36,69.9)],1.75*cos(a),1.75*sin(a),10)
    putar(lp,[(.7,64.2),(.7,69)],0,0,12);putar(mm,[(2.3,69.8),(2.5,70.1),(2.5,70.8),(2.0,71)],0,0,20);putar(hj,[(2.0*cos(a)**.8 if a<1.56 else .1,71+3.4*sin(a)) for a in np.linspace(0,pi/2,12)],0,0,24)
    putar(em,[(.3,74.2),(.5,75),(.2,75.6),(.42,76.4),(.14,77),(.3,77.6),(.08,78.2),(.06,80)],0,0,12)
    # bulan sabit
    V=[];n=24
    for i in range(n+1):
        a=math.radians(-60+300*i/n);k=sin(pi*i/n);V+=[(1.25*sin(a+pi*.17),0,81.2-1.25*cos(a+pi*.17)),((1.25-.5*k)*sin(a+pi*.17),0,81.2-(1.25-.5*k)*cos(a+pi*.17)+.12*k)]
    jejaring('b',V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],em)
    la=[lampu_kawasan(x,-22,30,26000,3,(0,0,z),(1,.93,.8)) for x,z in((-16,38),(16,38),(-10,64),(10,64))]
    render('menara',192,1536,10.5,84,malam=la)
LEBAR={'pintu':11.68,'hajar':10.18,'belakang':12.04,'hijr':9.9}
for x in PILIH:
    if x in LEBAR:muka_kaabah(x,LEBAR[x])
    else:{'serambi':serambi,'bangunan':bangunan,'menara':menara}[x]()
