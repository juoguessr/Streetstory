"""Stage complete portable source and local copies of every CDN asset.
Run prepare, inspect the staged directory, then run pack. Never copies secrets or Git.
"""
import argparse,json,shutil,zipfile,hashlib,urllib.request
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('action',choices=['prepare','pack']);parser.add_argument('--stage',default='/tmp/les-rues-racontent-source');parser.add_argument('--archive',default='/tmp/les-rues-racontent-complet_v2.zip');parser.add_argument('--asset-base',default='http://localhost:8080');parser.add_argument('--asset-dir');args=parser.parse_args()
root=Path(__file__).resolve().parent.parent;stage=Path(args.stage)
excluded={'.git','.jj','node_modules','dist','dist-ssr','.output','.tanstack','.nitro','.wrangler','.netlify','.oj-cache','.lovable','__pycache__'}
def safe(path):
 return not any(part in excluded for part in path.parts) and not path.name.startswith('.env') and not path.name.endswith(('.log','.local','.pyc','.tsbuildinfo')) and path.name not in {'.dev.vars','.link-events-done.json','gc.xml','ht.xml'}
if args.action=='prepare':
 if stage.exists():shutil.rmtree(stage)
 stage.mkdir(parents=True)
 for source in root.rglob('*'):
  relative=source.relative_to(root)
  if not safe(relative) or not source.is_file() or source.is_symlink():continue
  dest=stage/relative;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(source,dest)
 manifest=[]
 for pointer in stage.rglob('*.asset.json'):
  data=json.loads(pointer.read_text());url=data['url'];filename=data['original_filename'];dest=stage/'public'/'assets'/data['asset_id']/filename;dest.parent.mkdir(parents=True,exist_ok=True)
  remote=url if url.startswith('https://') else args.asset_base.rstrip('/')+url
  local=Path(args.asset_dir)/filename if args.asset_dir else None
  if local and local.exists():raw=local.read_bytes()
  else:
    request=urllib.request.Request(remote,headers={'User-Agent':'Mozilla/5.0 LesRuesRacontentExport/1.0'})
    with urllib.request.urlopen(request,timeout=90) as response:raw=response.read()
  if len(raw)!=data['size']:raise ValueError('Asset size mismatch: '+filename)
  dest.write_bytes(raw);data['url']='/'+str(dest.relative_to(stage/'public'));pointer.write_text(json.dumps(data,indent=2)+'\n')
  manifest.append({'file':str(dest.relative_to(stage)),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
 (stage/'ASSET-MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print('Prepared',stage,'with',len(manifest),'localized assets. Inspect entries before packing.')
else:
 if not (stage/'ASSET-MANIFEST.json').exists():raise ValueError('Prepare first')
 entries=list(stage.rglob('*'))
 for entry in entries:
  if not safe(entry.relative_to(stage)):raise ValueError('Excluded entry: '+str(entry))
 archive=Path(args.archive)
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as output:
  for entry in entries:
   if entry.is_file():output.write(entry,str(Path('les-rues-racontent')/entry.relative_to(stage)))
 print('Created',archive,archive.stat().st_size,'bytes')
