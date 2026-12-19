"""Build the watch party in Blender 4.5. Run blender -b -t 4 --python tools/cast.py.
Atlas coordinates below are in pixels within one 627px character square.
Posed objects are parented around real shoulder, elbow, hip and knee pivots.
"""
from pathlib import Path
from math import pi, sin, cos, exp
import bpy, sys
poker='--poker' in sys.argv
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
materials=[]
for name in (('pokerA','pokerB','table','sugarbear') if poker else ('iowa','rivals','hosts','patrol','band')):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    node=nodes.new('ShaderNodeTexImage')
    node.image=bpy.data.images.load(str(root/'assets'/(name+'.png')))
    node.image.pack()
    mat.node_tree.links.new(node.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
    materials.append(mat)

def model(idx):
    col=idx%2;row=idx//2%2
    cx=313; heavy=idx<5;stock=idx<8
    female=idx in (8,9,10,15,19);cop=11<=idx<16
    top=[27,33,30,28,23,31,24,29,19,19,19,13,25,34,30,30,13,14,11,15][idx]
    foot=611 if idx<4 else 608 if idx<8 else 601
    shoulder=148 if idx<4 else 143 if idx<8 else 134 if idx<12 or idx>=16 else 148
    height=[1.89,1.82,1.79,1.85,1.91,1.93,1.83,1.82,1.70,1.75,1.73,1.86,1.87,1.8,1.93,1.76,1.82,1.87,1.86,1.74][idx]
    scale=height/(foot-top)
    torso=92 if heavy else 78 if stock else 54 if female else 60
    hip=86 if heavy else 74 if stock else 62
    neck=111 if idx<8 else 105
    belt=324 if heavy else 309 if stock else 266
    crotch=383 if heavy else 359 if stock else 314
    hair=[35,27,30,35,32,27,28,34,28,28,29,29,29,24,24,27,28,32,34,32][idx]
    headw=[32,28,30,30,31,27,27,29,26,26,26,27,25,25,24,24,26,28,26,25][idx]
    cap=idx in (0,4,11,12)
    if poker:
        # Seven of Spades. T-pose outlines in each 627px quadrant, plus
        # landmarks for projecting the original seated faces, including hair.
        female=idx==3;heavy=idx in (1,5);stock=idx==6;cap=False
        top=[8,11,6,7,7,12,7][idx];foot=[609,607,611,610,615,615,615][idx]
        height=[1.74,1.80,1.91,1.67,1.84,1.86,1.82][idx];scale=height/(foot-top)
        shoulder=[127,127,127,125,132,133,130][idx]
        torso=[78,93,82,53,69,111,77][idx];hip=[69,78,78,66,63,94,76][idx]
        belt=[275,292,267,243,296,285,285][idx];crotch=[342,354,324,329,343,349,337][idx]
        neck=[108,108,94,101,102,101,105][idx]
        hair=[35,30,31,30,30,27,31][idx];headw=[32,31,30,29,29,30,32][idx]
        px,py,pw,ph=[(155,191,53,157),(385,197,45,134),(589,184,46,134),
            (823,174,42,132),(1031,196,47,137),(1277,196,50,137),(504,213,140,419)][idx]
        cx=[311,309,313,311,312,313,313][idx]
    def pt(u,v,z=0):return Vector(((u-cx)*scale,-z*scale,(foot-v)*scale))
    def obj(name,parent,pos,me=None):
        o=bpy.data.objects.new('C%02d_'%idx+name,me)
        bpy.context.collection.objects.link(o)
        o.parent=parent
        o.location=pos-(parent['pivot'] and Vector(parent['pivot']) if parent else Vector())
        o['pivot']=list(pos)
        return o
    actor=obj('base',None,Vector())
    def tube(name,parent,pivot,rings,side=0,profile='cloth',steps=18):
        # Cross sections: axis origin u, v, width, depth and depth offset.
        verts=[];tex=[];polys=[]
        for j,(u,v,r,d,off) in enumerate(rings):
            for k in range(steps):
                t=2*pi*k/steps
                a,b=sin(t),cos(t)
                x=u+(0 if side else a*r)
                y=v+(r*a if side else 0)
                z=d*b+off
                su,sv=x,y
                if profile=='face':
                    if b>0:
                        z+=b*(8*exp(-((x-cx)/6)**2-((y-75)/10)**2)+3*exp(-((y-82)/4)**2)-3*exp(-((y-62)/4)**2))
                    else:
                        # UV for the back of the head uses the hairline, not the face.
                        sv=top+7+3*a+5*sin(j*1.72)
                        su=cx+a*11
                elif profile=='shirt':
                    # Map the reverse of the shirts into a plain section of fabric
                    # without crossing numerals, lettering or the neck opening.
                    if b<0 and neck-10<v<belt and idx<10:
                        if idx==6:
                            su=cx+r*a*.82
                        else:
                            su=cx+a*min(r*.86,(belt-neck)*.316)
                            sv=belt-12-max(0,belt-v)*(.27 if idx in (8,9) else .33)
                    elif v>shoulder:
                        su=cx+(x-cx)*.88
                if side:
                    # Keep the sampling footprint on the cloth or forearm.
                    w=abs(x-cx)
                    center=(145 if idx<4 else 140 if idx<8 else 134 if idx<12 else 139)
                    if idx%4>=2:center+=4
                    width=12 if w<147 else 10 if w<212 else 6 if w<245 else 3
                    if female:width*=.68
                    sv=center+width*a
                    if w>243:su=cx+side*(241+(w-241)*.45)
                elif name.startswith(('thigh','shin','shoe')):
                    su=u+(x-u)*.74
                    if name.startswith('shoe'):sv=min(foot-9,y)
                if idx>=16:
                    # The performers stand with feet apart. Sample the inside of
                    # the denim and shoes clear of the space between the legs.
                    if name.startswith(('thigh','shin','shoe')):
                        t=max(0,min(1,(y-300)/274))
                        spread=[73,78,78,71][idx-16]
                        su=cx+sign*(32+t*(spread-32))+(x-u)*.56
                        if name.startswith('shoe'):sv=min(foot-10,y)
                    elif profile=='shirt' and v>shoulder+20:
                        su=cx+(x-cx)*.76
                    elif side:
                        sv=135+(10 if abs(x-cx)<182 else 6)*a
                    elif profile=='face':
                        su=cx+.83*(su-cx)
                if poker:
                    if profile=='face':
                        # Keep the back of each head within hair / skin.
                        su=px+.92*pw*a
                        sv=py+ph*(.04+.91*(v-top)/(hv-top+3))
                        if b<0:
                            sv=py+ph*(.067+.047*(j/len(rings))+.015*sin(3*a))
                            su=px+pw*a*.53
                    elif side:
                        w=abs(x-cx)
                        su=cx+side*min(292,w)
                        sv=shoulder+a*(10 if w<202 else 6 if w<245 else 3)
                    elif profile=='shirt':
                        su=cx+(x-cx)*(.62 if y<shoulder else .79)
                        if b<0 and y>neck:
                            sv=shoulder+33+.39*(v-shoulder)
                            su=cx+(x-cx)*.47
                    elif name.startswith(('thigh','shin','shoe')):
                        t=max(0,min(1,(y-crotch)/(foot-crotch-40)))
                        spread=[71,81,70,70,74,85,73][idx]
                        su=cx+sign*(hip*.51+t*(spread-hip*.51))+(x-u)*.48
                        if female and y<330:sv=min(323,y)
                        if name.startswith('shoe'):sv=min(foot-11,v)
                if profile!='face':
                    z+=.9*b*sin(2*j+.7*k)
                verts.append(pt(x,y,z)-pivot)
                if poker and profile=='face':tex.append((su/1024,1-sv/1536) if idx==6 else (su/1672,1-sv/941))
                else:tex.append(((col+(su-1.2*(su-cx)/max(abs(su-cx),1))/627)/2,1-(row+sv/627)/2))
                if j:
                    f=(j-1)*steps+k;g=(j-1)*steps+(k+1)%steps
                    polys.append((f,g,g+steps,f+steps))
        me=bpy.data.meshes.new(name);me.from_pydata(verts,[],polys)
        me.update()
        uv=me.uv_layers.new()
        for poly in me.polygons:
            for index in poly.loop_indices:
                vertex=me.loops[index].vertex_index
                sample=tex[vertex]
                # Hard UV seam at the side of the garment and at the hairline.
                if profile in ('shirt','face') and cos((poly.index%steps+.5)*2*pi/steps)<0:
                    k=vertex%steps
                    if abs(cos(k*2*pi/steps))<.14:
                        sample=tex[vertex+(1 if k<steps/2 else -1)]
                uv.data[index].uv=sample
        for p in me.polygons:p.use_smooth=True
        me.materials.append(materials[(3 if idx==6 else 2) if poker and profile=='face' else idx//4])
        import bmesh
        bm=bmesh.new();bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(me);bm.free()
        return obj(name,parent,pivot,me)
    b=torso;waist=b*(1.052 if heavy else 1 if stock else .78 if female else .89)
    stomach=84 if heavy else 61 if stock else 38
    trunk=tube('body',actor,pt(cx,belt),[
      (cx,neck-32,3,6,0),(cx,neck-19,19,19,0),(cx,neck+1,22,22,0),
      (cx,neck+8,b*.86,b*.55,0),(cx,shoulder,b*1.05,b*.66,0),
      (cx,shoulder+31,b*.97,b*.77,4),(cx,shoulder+55,b*.9,b*.75,3),
      (cx,belt-44,waist*.96,stomach*.87,6),(cx,belt-28,waist,stomach,9),
      (cx,belt-4,waist*.97,stomach*.91,7),(cx,belt+6,waist*.96,stomach*.83,6),
      (cx,belt+12,hip*.98,hip*.68,2),(cx,crotch-10,hip,hip*.66,-3),
      (cx,crotch+6,hip*.7,hip*.43,-1),(cx,crotch+8,2,1,0)],profile='shirt',steps=28)
    r=headw;v=top;w=hair
    hv=110 if heavy else 100
    if poker:hv=[108,109,95,92,96,107,100][idx]
    face=tube('face',trunk,pt(cx,hv,0),[(cx,v+3,2,2,0),(cx,v+6,w*.51,w*.66,1),
      (cx,v+13,w*.78,w*.87,0),(cx,v+20,w*.92,w,0),(cx,57,r*.97,r*1.11,0),
      (cx,62,r,r*1.09,0),(cx,67,r,r*1.05,0),(cx,75,r*.95,r,2),
      (cx,82,r*.9,r*.93,4),(cx,89,r*.8,r*.77,7),(cx,min(96,hv-1),r*.61,r*.59,11),
      (cx,hv,r*.47,r*.39,13),(cx,hv+3,1,1,12)],profile='face',steps=30)
    if cap:
        tube('brim',face,pt(cx,54),[(cx,47,2,3,23),(cx,49,26,26,23),(cx,53,27,25,23),(cx,55,1,1,24)])
    if female and not poker:
        tube('hair',face,pt(cx,55,-24),[(cx,36,3,3,-17),(cx,43,18,16,-22),(cx,68,17,19,-26),(cx,102,14,12,-32),(cx,146,4,4,-44)],profile='face')
    for sign,key in [(-1,'L'),(1,'R')]:
        def at(q):return cx+q*sign
        def a(q,v,r,d):return (at(q),v,r,d,0)
        def arm(q,r):return a(q,shoulder-(4 if 142<q<206 else 0),r,r*1.09)
        size=30 if heavy else 25 if stock else 16 if female else 19
        side=sign
        sleeve=tube('arm'+key,trunk,pt(at(b*.81),shoulder),[
          arm(b*.51,3),arm(b*.7,size*.84),arm(b*.93,size*1.12),arm(112,size),
          arm(126,size*.95),arm(134,size*.89),arm(142,size*.74),arm(161,size*.74),arm(172,size*.6),arm(177,1)],side)
        reach=257 if idx>=16 else 282
        wrist=tube('fore'+key,sleeve,pt(at(162),shoulder-4),[
          arm(150,1),arm(154,size*.64),arm(168,size*.81),arm(185,size*.76),arm(221,size*.51),
          arm(239,size*.34),arm(242 if idx>=16 else 249,8),arm(reach-12,7),arm(reach-9,4),arm(reach,1)],side)
        f=62 if heavy else 59 if stock else 49
        sy=foot-43; knee=(crotch+sy)//2-12
        r=40 if heavy else 34 if stock else 29
        def leg(u,v,w,d=None,off=0):return (at(u),v,w,d or w*1.16,off)
        thigh=tube('thigh'+key,actor,pt(at(hip*.52),crotch-34),[
          leg(hip*.52,crotch-55,3),leg(hip*.52,crotch-42,r),leg(hip*.53,crotch-17,r*1.04),
          leg(hip*.57,crotch+9,r*.99),leg(f*.81,knee-20,r*.78),leg(f*.84,knee,r*.75),leg(f*.84,knee+16,r*.56),leg(f*.84,knee+21,1)])
        shin=tube('shin'+key,thigh,pt(at(f*.84),knee),[
          leg(f*.84,knee-12,3),leg(f*.84,knee-5,r*.69),leg(f*.87,knee+11,r*.75),
          leg(f*.91,knee+46,r*.77),leg(f*.96,sy-36,r*.61),leg(f,sy-4,r*.62),leg(f,sy+13,r*.48),leg(f,sy+17,1)])
        tube('shoe'+key,shin,pt(at(f),sy+5),[
          leg(f,sy-9,2),leg(f,sy+5,16,23),leg(f,sy+22,18,35,10),
          leg(f,sy+33,19,44,17),leg(f,foot-2,19,44,17),leg(f,foot,2,4,14)])
    actor.location.x=2.19*(idx%4-1.5)
    actor.location.y=2.5*(idx//4)
for i in range(7 if poker else 20):model(i)
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets'/('Seven-of-Spades.blend' if poker else 'Kickoff-Cast.blend')),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/('seven.glb' if poker else 'party.glb')),export_format='GLB',export_materials='NONE',export_texcoords=True,export_animations=False,export_extras=False)
