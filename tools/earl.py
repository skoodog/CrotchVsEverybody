"""Blender 4.5, run from this checkout with --background --python tools/earl.py.
The glTF contains Earl's neutral body and facial shape keys. The project also
has a second actor posed at full infection. Dimensions and joint origins in m.
"""
from pathlib import Path
from math import sin,cos,exp,pi,sqrt
import bpy,random
root=Path(__file__).resolve().parents[1]/"assets"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=30
scene.frame_end=75
def material(name,atlas=None,color=(.12,.06,.03,1)):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=color
    if atlas:
        node=m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=bpy.data.images.load(str(root/(atlas+'.png')))
        node.image.pack()
        node.location=(-400,250)
        m.node_tree.links.new(node.outputs[0],n.inputs['Base Color'])
    return m
normal=material('Earl | Night shift','mechanic')
viral=material('Earl | Viral','undead')
leather=material('Boot leather')
black=material('Rubber',color=(.008,.007,.006,1))
def xyz(x,y,z):return (x,-z,y)
def attach(name,parent=None,offset=(0,0,0),data=None):
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.parent=parent
    ob.location=xyz(*offset)
    return ob
def mesh(name,parent,verts,faces,uv,m):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    geo.materials.append(m)
    layer=geo.uv_layers.new(name='Atlas')
    for f,coords in zip(geo.polygons,uv):
        f.use_smooth=True
        for i,(x,y) in zip(f.loop_indices,coords):layer.data[i].uv=(x/1254,1-y/1254)
    geo.update()
    return attach(name,parent,data=geo)
def gauss(d,r):return exp(-(d/r)**2)
def relief(x,y):
    # Orbital sockets, brows, lids, nose, nostrils, cheek, philtrum and chin
    g=lambda a,b,c,d:gauss(abs(x)-a,c)*gauss(y-b,d)
    return (.015*g(0,.122,.012,.044)+.025*g(0,.097,.016,.014)
        +.008*g(.016,.091,.009,.008)-.004*g(.01,.086,.005,.004)
        -.012*g(.036,.137,.024,.015)+.004*g(.036,.137,.014,.006)
        +.010*g(.033,.154,.028,.009)+.007*g(.052,.106,.025,.017)
        +.009*g(.022,.072,.025,.011)+.005*g(0,.05,.029,.009)
        -.003*g(.0,.059,.028,.003)+.009*g(.0,.024,.037,.02)
        -.003*g(.05,.063,.01,.014)+.0011*cos(660*y)*g(0,.175,.046,.019))
def ring(name,parent,rows,front,back,n=18,steps=3,cloth=0,m=normal):
    # Rows are height, width and depth radii, front pixel row, print radius,
    # centre depth, back pixel row. One continuous seam with per-corner UVs.
    verts=[];faces=[];uv=[];slices=[]
    sleeve=name.startswith('Sleeve')
    def shoulder_curve(y):
        # UV guide along the sleeve cap, inside the photo silhouette.
        return max(0,485-y)*.29+max(0,411-y)*.74+max(0,380-y)*.64
    knots=[(*r[:5],r[5] if len(r)>5 else 0,r[6] if len(r)>6 else r[3]) for r in rows]
    for r,t in zip(knots,knots[1:]):
        for k in range(steps):slices.append([a+(b-a)*k/steps for a,b in zip(r,t)])
    slices.append(knots[-1])
    for j,(y,w,d,ty,r,dz,by) in enumerate(slices):
        for k in range(n*2):
            a=pi*(k/n-.5);u=sin(a);v=cos(a)
            fold=cloth*(.015*sin(84*y+3.8*sin(3*a+y*11))+.009*cos(49*y+8*a)+.006*sin(164*y+4*a))
            x=w*u*(1+fold);z=dz+d*v*(1+fold)
            if name=='Face' and v<0:z-=relief(x,y)*min(1,-v*4)
            if name=='Coat':
                z+=min(v,0)*(.017*gauss(y-.23,.13)+.004*gauss(x,.007))
                if v<0:z-=.008*gauss(abs(x)-.126,.071)*gauss(y-.375,.073)
            verts.append(xyz(x,y,z))
            if not j:continue
            ix=lambda row,i:row*2*n+i%(2*n)
            faces.append([ix(j-1,k),ix(j-1,k+1),ix(j,k+1),ix(j,k)])
            def pixel(h,l):
                u=sin(pi*(l/n-.5));r=slices[h][4]
                if sleeve:
                    dx=shoulder_curve(slices[h][3])*(1 if name.endswith('R') else -1)
                    return (back-dx+u*r,slices[h][6]) if k<n else (front+dx-u*r,slices[h][3])
                return (back+u*r,slices[h][6]) if k<n else (front-u*r,slices[h][3])
            uv.append([pixel(j-1,k),pixel(j-1,k+1),pixel(j,k+1),pixel(j,k)])
    return mesh(name,parent,verts,faces,uv,m)
base=attach('Earl')
body=attach('Body',base)
upper=attach('Spine',body,(0,.91,0))
head=attach('Head',upper,(0,.624,-.042))
face=ring('Face',head,[
 (-.012,.004,.012,243,5,-.054,243),(.001,.041,.062,238,34,-.042,241),
 (.017,.062,.079,222,54,-.027,231),(.036,.078,.09,193,71,-.016,223),
 (.059,.085,.096,162,76,-.009,210),(.078,.088,.102,150,79,-.006,195),
 (.097,.092,.106,134,82,-.003,182),(.113,.094,.106,122,85,-.002,167),
 (.136,.095,.108,110,87,0,147),(.154,.097,.111,94,88,0,131),
 (.175,.098,.113,80,89,.002,111),(.199,.095,.109,61,87,.004,86),
 (.223,.09,.098,44,78,.007,60),(.241,.078,.083,34,60,.007,43),
 (.255,.059,.066,24,40,.012,29),(.265,.037,.041,18,22,.013,17),(.272,.001,.001,9,1,.014,10)
 ],942,322,60,7)
face.shape_key_add(name='Basis')
disease=face.shape_key_add(name='Infection')
mouth=face.shape_key_add(name='Jaw')
smile=face.shape_key_add(name='Sneer')
for i,point in enumerate(face.data.vertices):
    x,f,y=point.co
    w=max(0,min(1,(f-.043)*20))
    g=lambda a,b,c,d:w*gauss(abs(x)-a,c)*gauss(y-b,d)
    disease.data[i].co.y+=.008*g(.04,.152,.032,.013)-.013*g(.055,.076,.027,.025)-.008*g(.035,.131,.025,.013)+.006*g(.06,.11,.019,.015)
    disease.data[i].co.x-=x*.085*g(.069,.054,.038,.035)
    disease.data[i].co.z-=.007*g(0,.034,.054,.032)
    jaw=g(0,.023,.067,.039)*max(0,min(1,(.064-y)*64))
    mouth.data[i].co.z-=.03*jaw
    mouth.data[i].co.y-=.009*jaw
    smile.data[i].co.z+=.009*g(.035,.057,.017,.015)*(1.25 if x>0 else .66)
    smile.data[i].co.y+=.004*g(.051,.105,.016,.015)
ring('Neck',upper,[(.501,.066,.051,381,53,-.015,292),(.57,.108,.084,306,89,-.013,266),(.599,.094,.080,272,75,-.02,244),(.643,.072,.074,241,61,-.025,225),(.67,.074,.073,226,63,-.022,220),(.735,.072,.07,203,59,-.012,192)],944,321,27)
ring('Coat',upper,[(-.02,.165,.115,946,161),(.035,.206,.142,910,184),(.08,.21,.155,883,194),(.12,.21,.16,837,195),
 (.18,.21,.166,761,190),(.252,.213,.161,678,185),(.32,.222,.164,595,183),(.398,.235,.164,495,181),
 (.457,.246,.152,428,187),(.496,.25,.142,383,195),(.535,.242,.125,350,192),
 (.56,.204,.11,325,165),(.588,.157,.099,319,118),(.605,.081,.074,272,61),(.612,.001,.001,272,1)],946,323,42,5,1)
ring('Hips',body,[(.777,.036,.066,1130,34),(.824,.175,.113,1052,158),(.897,.206,.138,964,186),(.939,.193,.132,920,175)],945,321,26)
ring('Belt',body,[(.917,.203,.151,944,181),(.921,.214,.158,937,190),(.968,.216,.163,892,188),(.97,.209,.156,886,184)],948,322,32,1)
# Layered lapels follow the stitched opening on the chest.
for sign in (-1,1):
    coords=[(.085,.614,-.085,1029,275),(.155,.576,-.104,1088,316),(.105,.569,-.119,1040,325),(.086,.513,-.15,1021,370),(.011,.448,-.164,955,437)]
    v=[xyz(x*sign,y,z) for x,y,z,u,t in coords]
    uv=[(947+sign*(947-u),t) for x,y,z,u,t in coords]
    mesh('Lapel'+('L' if sign<0 else 'R'),upper,v,[[0,1,2],[0,2,4],[2,3,4]],[[uv[k] for k in tri] for tri in [(0,1,2),(0,2,4),(2,3,4)]],normal)

# Staggered locks form the receding hairline, nape and temple silhouettes.
random.seed(84)
verts=[];faces=[];uv=[]
for _ in range(880):
    a=random.uniform(-2.41,2.41)
    start=random.uniform(.16,.26)
    h=random.uniform(.026,.071);twist=random.uniform(-.36,.29)
    if abs(a)>1.69 and start<.173:continue
    width=random.uniform(.0013,.0037)
    base_i=len(verts);u=random.uniform(298,368);v=random.uniform(91,164)
    for k in range(6):
        t=k/5;y=start-t*h
        theta=a+twist*t+.027*sin(t*9)
        radius=1.01-.5*(max(0,y-.19)/.087)**2+.071*sin(pi*t)
        for s in [-1,1]:
            verts.append(xyz(.102*radius*sin(theta)+s*width*(1-.96*t)*cos(theta),y,
                          .005+.114*radius*cos(theta)-s*width*(1-.96*t)*sin(theta)))
        if k:
            j=base_i+2*k
            faces.append((j-2,j-1,j+1,j))
            uv.append([(u,v+k*5),(u+3,v+k*5),(u+3,v+k*5+5),(u,v+k*5+5)])
mesh('Hair',head,verts,faces,uv,normal)
for s,key in [(-1,'L'),(1,'R')]:
    shoulder=attach('Shoulder'+key,upper,(s*.233,.499,-.002))
    fore=attach('Forearm'+key,shoulder,(0,-.299,0))
    wrist=attach('Wrist'+key,fore,(0,-.33,0))
    ring('Sleeve'+key,shoulder,[(y,w,w*1.02,p,r) for y,w,p,r in [
        (-.611,.046,974,29),(-.58,.052,944,31),(-.553,.054,932,38),(-.533,.071,908,41),
        (-.478,.079,851,43),(-.41,.078,785,41),(-.337,.085,722,41),(-.309,.078,684,43),
        (-.29,.089,664,43),(-.246,.089,614,44),(-.167,.09,554,42),(-.098,.094,485,42),
        (-.04,.093,447,40),(.01,.089,408,31),(.054,.071,375,34),(.084,.04,363,21),(.094,.001,353,1)]],
        936-s*233,317+s*230,21,4,1.25)
    thigh=attach('Hip'+key,body,(s*.098,.902,0))
    knee=attach('Knee'+key,thigh,(0,-.435,0))
    ankle=attach('Ankle'+key,knee,(0,-.384,0))
    ring('Pants'+key,thigh,[(y,w,w*1.12,p,72) for y,w,p in [
        (-.826,.074,1189),(-.803,.083,1194),(-.77,.08,1168),(-.746,.085,1159),(-.696,.075,1190),
        (-.62,.078,1184),(-.516,.081,1148),(-.47,.089,1146),(-.451,.083,1145),(-.425,.088,1150),
        (-.386,.091,1144),(-.31,.094,1129),(-.175,.108,1087),(-.085,.108,1029),(.013,.106,959),(.048,.086,938)]],
        944-s*98,322+s*97,20,3,1.15)
    ring('Boot'+key,ankle,[(y,w,d,5,1,z) for y,w,d,z in [
        (-.049,.078,.155,-.051),(-.015,.079,.155,-.052),(.014,.075,.145,-.048),(.042,.068,.113,-.026),
        (.084,.061,.077,-.011),(.115,.051,.064,0),(.128,0,0,0)]],5,5,m=leather)
    ring('Sole'+key,ankle,[(y,w,d,5,1,-.052) for y,w,d in [
        (-.086,.001,.001),(-.081,.078,.152),(-.071,.082,.16),(-.042,.081,.16),(-.038,.076,.147)]],5,5,steps=1,m=black)
    # Hand envelopes in the source file are replaced by articulated digits at runtime.
    ring('Palm'+key,wrist,[(-.105,.027,.028,1068,28),(-.074,.035,.05,1027,39),(-.039,.028,.049,1002,32),(.04,.034,.036,971,30)],941-s*251,315+s*249,12)
    for i in range(5):
        finger=ring('Finger'+key+str(i),wrist,[(-.177+i*.006,.001,.001,1141,2),(-.162+i*.006,.01,.011,1131,8),(-.113,.012,.013,1091,9),(-.083,.013,.014,1059,10)],941-s*251,315+s*249,8)
        finger.location.y=(i-2)*.019
        if i==4:finger.location.z=.036;finger.rotation_euler.x=.37
    ear=ring('Ear'+key,head,[(-.042,.004,.005,171,3),(-.03,.012,.014,161,10),(.012,.015,.019,131,10),(.035,.012,.013,114,8),(.04,.001,.001,107,1)],942-s*85,319+s*85,12)
    ear.location=xyz(.096*s,.124,.002)
    ear.rotation_euler.y=s*.24
bpy.context.view_layer.update()
# Export one compact shared topology, retaining all three relative shape keys.
for ob in list(scene.objects):
    ob.select_set(not ob.name.startswith(('Palm','Finger')))
bpy.ops.export_scene.gltf(filepath=str(root/'earl.glb'),use_selection=True,export_format='GLB',
    export_materials='NONE',export_texcoords=True,export_animations=False,export_morph=True,export_morph_normal=True)
def clone(ob,parent):
    cp=ob.copy()
    if ob.data:
        cp.data=ob.data.copy()
        if cp.data.materials[0]==normal:cp.data.materials[0]=viral
        if ob==face:
            cp.data.shape_keys.key_blocks['Infection'].value=1
            cp.data.shape_keys.key_blocks['Jaw'].value=.32
    cp.name='Viral_'+ob.name
    scene.collection.objects.link(cp);cp.parent=parent
    for child in list(ob.children):clone(child,cp)
    return cp
second=clone(base,None)
base.location.x=-.57;second.location.x=.57
second.name='Viral Earl'
bpy.data.objects['Viral_Spine'].rotation_euler.x=-.19
bpy.data.objects['Viral_Head'].rotation_euler.x=.17
for side in ['L','R']:
    bpy.data.objects['Viral_Shoulder'+side].rotation_euler.x=.51 if side=='L' else .36
bpy.ops.object.select_all(action='DESELECT')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='TEXTURE'
        region=area.spaces.active.region_3d
        region.view_distance=3.4
        region.view_location=(0,0,.94)
        region.view_rotation=(.02,.01,.7,.712)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Earl.blend'),compress=True)
