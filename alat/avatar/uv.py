"""Buka UV guna Blender (bpy). Guna: python3 uv.py masuk.npz keluar.npz
masuk: v,f,skala (skala setiap muka, untuk beri tangan lebih banyak ruang tekstur) ; keluar: uv setiap sudut (nf,3,2)"""
import sys,numpy as np,bpy
d=np.load(sys.argv[1]);out={}
for nama in [k[2:] for k in d.files if k.startswith('v_')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    v,f=d['v_'+nama],d['f_'+nama]
    me=bpy.data.meshes.new('m');me.from_pydata(v.tolist(),[],f.tolist());me.update()
    ob=bpy.data.objects.new('m',me);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=float(d['sudut_'+nama])*np.pi/180,island_margin=.004,area_weight=.3)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    uv=np.zeros(len(me.loops)*2,np.float32);me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2)
    if 's_'+nama in d.files:
        # besarkan pulau tertentu, kemudian susun semula
        s=d['s_'+nama];uv=uv*s[:,None,None];me.uv_layers.active.data.foreach_set('uv',uv.ravel())
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.pack_islands(margin=.004,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
        uv=np.zeros(len(me.loops)*2,np.float32);me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2)
    out[nama]=uv;print(nama,uv.min(),uv.max())
np.savez(sys.argv[2],**out)
