import math, io, pathlib, json, base64, concurrent.futures, time
import numpy as np
import subprocess
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent
CACHE=ROOT/'.terrain-tile-cache';CACHE.mkdir(exist_ok=True)
OUT=ROOT/'public'/'terrain';OUT.mkdir(parents=True,exist_ok=True)
PEAKS=[
('Everest',27.9881,86.9250,8849),('Kangchenjunga',27.7025,88.1475,8586),
('Mont Blanc',45.8326,6.8652,4806),('Kilimanjaro',-3.0674,37.3556,5895),
('Denali',63.0695,-151.0074,6190),('Fuji',35.3606,138.7274,3776),('Aconcagua',-32.6532,-70.0109,6961),
('K2',35.8808,76.5158,8611),('Ben Nevis',56.7969,-5.0035,1345),('Kosciuszko',-36.4559,148.2635,2228)]
N=225; EXTENT_KM=20
BASE='https://s3.amazonaws.com/elevation-tiles-prod/terrarium'
def fetch_tile(t):
 z,x,y=t;p=CACHE/f'{z}-{x}-{y}.png'
 if p.exists():return t,p
 for i in range(3):
  try:
   raw=subprocess.check_output(['curl','-fsSL','--max-time','25',f'{BASE}/{z}/{x}/{y}.png'])
   im=Image.open(io.BytesIO(raw));assert im.size==(256,256)
   p.write_bytes(raw);return t,p
  except Exception as e:
   if i==2:raise RuntimeError(f'tile {t}: {e}')
   time.sleep(1+i)
def plan(peak):
 name,lat,lon,alt=peak;z=11 if abs(lat)>56 else 12
 scale=256*2**z
 px=(lon+180)/360*scale;py=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*scale
 mpp=math.cos(math.radians(lat))*2*math.pi*6378137/scale
 half=EXTENT_KM*1000/2/mpp
 coords_x=np.linspace(px-half,px+half,N);coords_y=np.linspace(py-half,py+half,N)
 x1=math.floor(coords_x.min()/256);x2=math.floor((coords_x.max()+1)/256)
 y1=math.floor(coords_y.min()/256);y2=math.floor((coords_y.max()+1)/256)
 return (peak,z,coords_x,coords_y,x1,x2,y1,y2)
plans=[plan(p) for p in PEAKS];tiles=set((z,x,y) for _,z,_,_,x1,x2,y1,y2 in plans for x in range(x1,x2+1) for y in range(y1,y2+1))
print('Downloading',len(tiles),'public elevation tiles',flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
 results=dict(ex.map(fetch_tile,sorted(tiles)))
for (name,lat,lon,alt),z,xs,ys,x1,x2,y1,y2 in plans:
 mosaic=np.empty(((y2-y1+1)*256,(x2-x1+1)*256),dtype=np.float32)
 for x in range(x1,x2+1):
  for y in range(y1,y2+1):
   rgb=np.array(Image.open(results[(z,x,y)]).convert('RGB'),dtype=np.float32)
   elev=rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
   mosaic[(y-y1)*256:(y-y1+1)*256,(x-x1)*256:(x-x1+1)*256]=elev
 xx,yy=np.meshgrid(xs-x1*256-.5,ys-y1*256-.5)
 xi=np.floor(xx).astype(int);yi=np.floor(yy).astype(int);dx=xx-xi;dy=yy-yi
 data=(mosaic[yi,xi]*(1-dx)*(1-dy)+mosaic[yi,xi+1]*dx*(1-dy)+mosaic[yi+1,xi]*(1-dx)*dy+mosaic[yi+1,xi+1]*dx*dy)
 data=np.rint(data).astype('<i2');assert data.shape==(N,N) and data.max()>data.min() and data.max()<10000
 d={'name':name,'latitude':lat,'longitude':lon,'summitElevation':alt,'width':N,'height':N,'extentKm':EXTENT_KM,'min':int(data.min()),'max':int(data.max()),'center':int(data[N//2,N//2]),'zoom':z,'sampleMeters':round(EXTENT_KM*1000/(N-1),1),'source':'Mapzen Terrain Tiles (AWS Open Data, Terrarium)','tiles':[[z,x,y] for x in range(x1,x2+1) for y in range(y1,y2+1)],'encoding':'int16-le-base64','elevation':base64.b64encode(data.tobytes()).decode()}
 out=OUT/(name.lower().replace(' ','-')+'.json');out.write_text(json.dumps(d,separators=(',',':')))
 print(name,'min',d['min'],'max',d['max'],'center',d['center'],'sample',d['sampleMeters'],'m',flush=True)
