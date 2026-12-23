# Packt Hoehen (Terrain Tiles) und Karte (Overture/OpenStreetMap) nach src/alpen/daten.js. Aufruf im Ordner mit den Rohdaten.
import json,math,base64,sys
import numpy as np
from PIL import Image,ImageDraw
from shapely.geometry import shape,box,LineString
from shapely.ops import transform
la0,lo0=47.5565,10.7430;kx=111320*math.cos(math.radians(la0));ky=111409
pr=lambda g:transform(lambda x,y,z=None:((x-lo0)*kx,-(y-la0)*ky),shape(g))
def lade(f):
    d=np.load(f);return d['H'],int(d['x0']),int(d['y0']),int(d['Z'])
def hol(D,X,Y):
    H,x0,y0,Z=D;n=2**Z;lat=la0-Y/ky;lon=lo0+X/kx
    x=((lon+180)/360*n-x0)*256-.5;y=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-y0)*256-.5
    i=np.floor(x).astype(int);j=np.floor(y).astype(int);s=x-i;t=y-j
    return (H[j,i]*(1-s)+H[j,i+1]*s)*(1-t)+(H[j+1,i]*(1-s)+H[j+1,i+1]*s)*t
def gitter(D,R,c):
    a=np.arange(-R,R+c/2,c);X,Y=np.meshgrid(a,a);return hol(D,X,Y)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
R,C,RF,CF=1400,8,10000,80
hn=gitter(lade('nah.npz'),R,C);hf=gitter(lade('fern.npz'),RF,CF)
J=lambda f:json.load(open(f))
def male(R,c,schichten):
    n=int(2*R/c)+1;S=4;im=Image.new('L',(n*S,n*S),0);d=ImageDraw.Draw(im);q=lambda p:[((x+R)/c*S+S/2,(y+R)/c*S+S/2) for x,y,*_ in p]
    for objs,w in schichten:
        for g in objs:
            for p in (g.geoms if g.geom_type.startswith('Multi') else [g]):
                if p.geom_type!='Polygon':continue
                m=Image.new('L',im.size,0) if p.interiors else None
                if m is None:d.polygon(q(p.exterior.coords),fill=w);continue
                e=ImageDraw.Draw(m);e.polygon(q(p.exterior.coords),fill=255)
                for r in p.interiors:e.polygon(q(r.coords),fill=0)
                im.paste(w,mask=m)
    a=np.asarray(im);return a[S//2::S,S//2::S].astype(np.uint8)
lc=J('weit_land_cover.json');ld=J('land.json');wa=J('weit_water.json')
# Bodenarten: 0 Wiese 1 Wald 2 Fels 3 Buschwerk 4 Wasser 5 Ort
LC=lambda k:[pr(x['geometry']) for x in lc if x['subtype']==k and (x['cartography'] or {}).get('max_zoom')==15]
LD=lambda *k:[pr(x['geometry']) for x in ld if x['class'] in k]
seen=[pr(x['geometry']) for x in wa if x['geometry']['type']!='LineString' and x['subtype'] in('lake','river','water','pond','reservoir') and pr(x['geometry']).area>400]
basis=[(LC('forest'),1),(LC('shrub'),3),(LC('barren'),2),(LC('urban'),5)]
bn=male(R,C,basis+[(LD('forest','wood'),1),(LD('scrub','heath'),3),(LD('grassland','meadow'),0),(LD('bare_rock','scree'),2),(seen,4)])
bf=male(RF,CF,basis+[(seen,4)])
gr=box(-1390,-1390,1390,1390)
def linien(objs,tol):
    o=[]
    for g,k in objs:
        g=g.intersection(gr)
        for l in (g.geoms if hasattr(g,'geoms') else [g]):
            if l.geom_type=='LineString' and l.length>8:o.append([k]+[round(v,1) for p in l.simplify(tol).coords for v in p[:2]])
    return o
KL={'primary':4,'secondary':4,'tertiary':3,'residential':3,'unclassified':3,'living_street':3,'service':2.4,'track':1.9,'path':1.1,'footway':1.4,'steps':1.3,'unknown':1.2}
wege=linien([(pr(x['geometry']),KL[x['class']]) for x in J('segment.json') if x['subtype']=='road' and x['class'] in KL],1)
bach=linien([(pr(x['geometry']),3.2 if (x.get('names')or{}).get('primary')=='Pöllat' else 1.4) for x in wa if x['geometry']['type']=='LineString' and x['subtype'] in('stream','river')],1)
see=[]
for g in seen:
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.area>3000 and max(map(abs,p.bounds))<9000:
            h=hol(lade('nah.npz') if max(map(abs,p.bounds))<1600 else lade('fern.npz'),*[np.array([getattr(p.representative_point(),k)]) for k in 'xy'])[0]
            see.append([round(float(h),2)]+[round(v,1) for q in p.exterior.simplify(2).coords for v in q[:2]])
haus=[]
for b in J('building.json'):
    g=pr(b['geometry'])
    if g.geom_type!='Polygon' or not gr.contains(g) or g.area<12:continue
    c=g.centroid;n=(b.get('names')or{}).get('primary') or ''
    if 418<c.x<560 and -160<c.y<-70 or -545<c.x<-440 and 70<c.y<125:continue
    haus.append([n,round(b.get('height') or (b.get('num_floors') or 2)*3+2,1)]+[round(v,1) for q in g.exterior.simplify(.5).coords for v in q[:2]])
e16=lambda h:np.clip(np.round((h-700)/.05),-32768,32767).astype('<i2')
s=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
open(sys.argv[1],'w').write('// Erzeugt mit werkzeug/daten_packen.py. Hoehen: Terrain Tiles (Mapzen/AWS). Karte: OpenStreetMap-Mitwirkende (ODbL) ueber Overture Maps.\n'
 f'export const NAH={{R:{R},C:{C},h:"{b64(e16(hn))}",b:"{b64(bn)}"}};\nexport const FERN={{R:{RF},C:{CF},h:"{b64(e16(hf))}",b:"{b64(bf)}"}};\n'
 f'export const WEGE={s(wege)};\nexport const BAECHE={s(bach)};\nexport const SEEN={s(see)};\nexport const HAEUSER={s(haus)};\n')
print(hn.shape,hf.shape,np.bincount(bn.ravel()),np.bincount(bf.ravel()),len(wege),len(bach),len(see),len(haus),[(x[0],len(x)) for x in see])
pal=np.array([[150,200,90],[40,100,45],[150,145,140],[110,150,70],[60,130,190],[210,170,130]],np.uint8)
gy,gx=np.gradient(hn,C);sh=np.clip(.75-.5*gx-.3*gy,.3,1.3)[...,None]
im=Image.fromarray(np.clip(pal[bn]*sh,0,255).astype(np.uint8)).resize((1053,1053));d=ImageDraw.Draw(im);q=lambda l:[((l[i]+R)*1053/2800,(l[i+1]+R)*1053/2800) for i in range(1,len(l),2)]
for w in wege:d.line(q(w),fill=(240,220,160))
for w in bach:d.line(q(w),fill=(40,120,230),width=2)
for h in haus:d.polygon(q(h[1:]),fill=(200,60,40))
for c in [(480,-115),(-515,100)]:d.ellipse([(c[0]+R)*.376-6,(c[1]+R)*.376-6,(c[0]+R)*.376+6,(c[1]+R)*.376+6],outline=(255,0,255),width=3)
im.save('karte.png')
