"""Package locally available and optional original-resolution, credited photographs.
No generated filler or padding; missing originals fall back to shipped optimized photos.
"""
import argparse, concurrent.futures, json, pathlib, shutil, subprocess, urllib.parse, urllib.request, zipfile
ROOT=pathlib.Path(__file__).resolve().parent.parent
p=argparse.ArgumentParser()
p.add_argument("--platform",choices=["android","windows"],required=True)
p.add_argument("--reuse-apk",type=pathlib.Path,help="Reuse credited original photos from a verified previous build.")
p.add_argument("--originals",action="store_true",help="Fetch original versions of existing licensed Commons photos; optional.")
args=p.parse_args()
out=ROOT/("apps/android/app/build/generated/offline-assets/academy" if args.platform=="android" else "apps/windows/academy-stage")
if out.exists():shutil.rmtree(out)
out.mkdir(parents=True)
for name in ["index.html","style.css","content.js","academy.js"]:shutil.copy(ROOT/"apps/offline"/name,out/name)
shutil.copytree(ROOT/"apps/offline/fonts",out/"media/fonts")
def copy(path):
    dst=out/"media"/path;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy(ROOT/"public"/path,dst)
    return path
def read(name):return json.loads((ROOT/"src"/name).read_text())
atlas=[]
heights={"Everest":8849,"K2":8611,"Kangchenjunga":8586,"Aconcagua":6961,"Denali":6190,"Kilimanjaro":5895,"Mont Blanc":4806,"Fuji":3776,"Kosciuszko":2228,"Ben Nevis":1345}
for title,m in read("peakPhotos.json").items():
    atlas.append(dict(id="peak-"+str(len(atlas)),title=title,group="Ten summit atlas",caption=f"{heights[title]:,} m · summit elevation (Mont Blanc: 2023 survey).",path=copy(m["src"].removeprefix("./")),**{x:m[x] for x in ("author","url","license","terms")}))
world={"everest":("Everest · Himalayas","Continental collision and uplift"),"ojos":("Ojos del Salado","Andean volcanic range"),"stanley":("Mount Stanley","Rwenzori fault-block range"),"andes":("Tropical Andes","Cloud forest near Mindo"),"himalaya":("Himalaya","Valley of Flowers, Uttarakhand"),"afromontane":("Eastern Afromontane","Heather-zone bog in the Rwenzori"),"alps":("European Alps","Alpine meadows"),"rockies":("Rocky Mountains","High tundra"),"southern-alps":("New Zealand Southern Alps","Hooker Valley and Aoraki / Mount Cook")}
for m in read("worldPhotos.json"):
    title,cap=world[m["id"]];atlas.append(dict(id="world-"+m["id"],title=title,group="Global mountain regions",caption=cap,path=copy("world/"+m["id"]+".webp"),**{x:m[x] for x in ("author","url","license","terms")}))
for m in read("fieldPhotos.json"):
    path="field-notes/"+m["id"]+("-4k" if m.get("fullWidth") else "")+".webp"
    atlas.append(dict(id="field-"+m["id"],title=m["caption"],group="Sikkim field notes",caption=m["caption"],path=copy(path),**{x:m[x] for x in ("author","url","license","terms")}))
# Unsplash cover images already licensed and credited in Seasons.jsx. Extract only known URLs from source.
import re
src=(ROOT/"src/Seasons.jsx").read_text()
credits=dict(re.findall(r'(\w+):\s*"(https://unsplash\.com/photos/[^"]+)"',src))
captions={"spring":"Mountain stream in a green valley","summer":"Alpine lake","autumn":"Autumn forest and mountains","winter":"Snow-covered mountain summit","trees":"Sunlight on forest floor","tahr":"Himalayan tahr","leopard":"Snow leopard","goose":"Bar-headed geese","glacier":"Crevasses in glacial ice","everest":"Himalayan skyline","bat":"Bat at rest","vol":"Volcanic eruption","bio":"Misty mountain forest","cave":"Limestone cave","astro":"Milky Way over mountains"}
for id,cap in captions.items():
    path="art/"+id+".webp";copy(path)
    if id in credits:
        atlas.append(dict(id="art-"+id,title=cap,group="Seasonal landscapes & wildlife",caption=cap,path=path,author="Photographer on source page",license="Unsplash License",terms="https://unsplash.com/license",url=credits[id]))
copy("app-icons/icon-192.png")
# Verify every referenced source asset exists; optionally include authentic original JPEGs for zooming.
# Bound the entire asset pack, and fetch only previously attributed Commons files.
limit=92_000_000 if args.platform=="android" else 84_000_000
per_image=12_000_000 if args.platform=="android" else 24_000_000
films=json.loads((ROOT/"apps/offline/films.json").read_text())
def fetch(m):
    # The previous package contains only earlier verified, attributed originals.
    # Reuse by fixed atlas ID and confirm JPEG signature and size.
    if args.reuse_apk and args.reuse_apk.is_file():
        try:
            with zipfile.ZipFile(args.reuse_apk) as previous:
                name="assets/academy/media/originals/"+m["id"]+".jpg"
                info=previous.getinfo(name)
                if info.file_size<=per_image:
                    b=previous.read(info)
                    if b.startswith(b"\xff\xd8\xff") and len(b)>=(out/"media"/m["path"]).stat().st_size:
                        print("Reused verified original:",m["id"],len(b))
                        return b
        except (KeyError, OSError, zipfile.BadZipFile):
            pass
    try:
        u=urllib.parse.urlparse(m["url"])
        if u.netloc!="commons.wikimedia.org" or not u.path.startswith("/wiki/File:"):return None
        title=urllib.parse.unquote(u.path.split("/wiki/File:",1)[1])
        if not title.lower().endswith((".jpeg",".jpg")):return None
        url="https://commons.wikimedia.org/wiki/Special:FilePath/"+urllib.parse.quote(title,safe="")
        request=urllib.request.Request(url,headers={"User-Agent":"SUMMITS/FourSeasonsOfflinePreview (https://github.com/mrrdx6t9-oss/SUMMITS; educational photo atlas)"})
        with urllib.request.urlopen(request,timeout=18) as r:
            if urllib.parse.urlparse(r.url).netloc!="upload.wikimedia.org":return None
            if int(r.headers.get("Content-Length","0"))>per_image:return None
            b=r.read(per_image+1)
            if len(b)>per_image or not b.startswith(b"\xff\xd8\xff"):return None
        if len(b)<(out/"media"/m["path"]).stat().st_size:return None
        return b
    except Exception as e:
        print(f'Original unavailable for {m["id"]}: {type(e).__name__}')
        return None
if args.originals:
    size=sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
    eligible=[m for m in atlas if m["url"].startswith("https://commons.wikimedia.org/")]
    (out/"media/originals").mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for m,b in zip(eligible,pool.map(fetch,eligible)):
            if b is None or size+len(b)>limit:continue
            rel="originals/"+m["id"]+".jpg";(out/"media"/rel).write_bytes(b);m["original"]=rel;size+=len(b)
# Fetch only explicitly attributed public-domain visualizations, cap the real download.
if args.originals:
    size=sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
    (out/"media/films").mkdir(exist_ok=True)
    for film in films:
        remaining=limit-size
        cap=90_000_000
        if remaining<1_000_000:continue
        tmp=out/"media/films"/(film["id"]+".download")
        final=out/"media/films"/(film["id"]+".mp4")
        try:
            req=urllib.request.Request(film["url"],headers={"User-Agent":"SUMMITS educational offline academy"})
            with urllib.request.urlopen(req,timeout=25) as response:
                if int(response.headers.get("Content-Length","0"))>cap:continue
                loaded=0
                with tmp.open("wb") as stream:
                    while True:
                        chunk=response.read(1_048_576)
                        if not chunk:break
                        loaded+=len(chunk)
                        if loaded>cap:raise ValueError("size budget")
                        stream.write(chunk)
            with tmp.open("rb") as header:
                if b"ftyp" not in header.read(32):raise ValueError("not MP4")
            if film["silent"]:
                ffmpeg=shutil.which("ffmpeg")
                if not ffmpeg:raise ValueError("ffmpeg unavailable for silent NASA export")
                # A high-quality 1080p offline teaching copy preserves detail without exceeding app limits.
                subprocess.run([ffmpeg,"-hide_banner","-loglevel","error","-y","-i",str(tmp),"-map","0:v:0","-an","-vf","scale=-2:1080","-c:v","libx264","-crf","20","-preset","fast","-movflags","+faststart",str(final)],check=True,timeout=180)
            else:
                if tmp.stat().st_size>remaining and shutil.which("ffmpeg"):
                    subprocess.run([shutil.which("ffmpeg"),"-hide_banner","-loglevel","error","-y","-i",str(tmp),"-vf","scale=-2:720","-c:v","libx264","-crf","23","-preset","fast","-c:a","aac","-movflags","+faststart",str(final)],check=True,timeout=180)
                else:tmp.replace(final)
            if final.stat().st_size>remaining:raise ValueError("size budget")
            film["path"]="films/"+final.name;size+=final.stat().st_size
            print("Included field film:",film["id"],final.stat().st_size,"bytes")
        except Exception as e:
            print("Film unavailable:",film["id"],type(e).__name__)
            if final.exists():final.unlink()
        finally:
            if tmp.exists():tmp.unlink()
(out/"films.js").write_text("const FILMS="+json.dumps(films,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
(out/"atlas.js").write_text("const ATLAS="+json.dumps(atlas,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
(out/"credits.json").write_text(json.dumps(atlas,indent=2,ensure_ascii=False),encoding="utf-8")
print("Offline atlas:",len(atlas),"credited plates,",sum("original" in m for m in atlas),"original-resolution additions")
print("Offline films:",sum("path" in f for f in films),"/",len(films))
print("Pack bytes:",sum(f.stat().st_size for f in out.rglob("*") if f.is_file()))
if args.platform=="windows":
    target=ROOT/"apps/windows/offline-pack.zip"
    with zipfile.ZipFile(target,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for f in sorted(out.rglob("*")):
            if f.is_file():z.write(f,f.relative_to(out).as_posix())
    print("Embedded pack ZIP bytes:",target.stat().st_size)
