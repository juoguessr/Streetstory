"""Build offline city targets from the supplied GeoNames map ZIP (CC BY 4.0).
Usage: python3 scripts/build-city-landmarks.py /path/to/map.zip
"""
import json,math,sys,zipfile
from pathlib import Path
from collections import defaultdict
with zipfile.ZipFile(sys.argv[1]) as archive:
 def read(name):
  paths=[n for n in archive.namelist() if n.endswith('/'+name+'.geojson') or n==name+'.geojson']
  if len(paths)!=1:raise ValueError('Expected one '+name)
  return json.loads(archive.read(paths[0]))['features']
 cities=read('cities_1')+read('cities_2')
 points=read('poi_1')+read('poi_2')
grid=defaultdict(list)
allowed={'MUS':'Musée','MNMT':'Monument','CSTL':'Château','PAL':'Palais','STDM':'Stade','UNIV':'Université','RSTN':'Gare','BDG':'Pont','TMPL':'Temple','TOWR':'Tour','AIRP':'Aéroport'}
for point in points:
 p=point['properties'];lon,lat=point['geometry']['coordinates']
 if p.get('k') in allowed:grid[(math.floor(lat*10),math.floor(lon*10))].append(point)
result={}
for city in cities:
 p=city['properties'];lon,lat=city['geometry']['coordinates']
 if p.get('p',0)<10000:continue
 near=[];seen=set();gy,gx=math.floor(lat*10),math.floor(lon*10)
 for y in range(gy-1,gy+2):
  for x in range(gx-2,gx+3):
   for point in grid[(y,x)]:
    a=point['properties'];plon,plat=point['geometry']['coordinates']
    distance=math.hypot((plat-lat)*111320,(plon-lon)*111320*math.cos(math.radians(lat)))
    if distance>5000 or a['n'] in seen or a.get('c')!=p.get('c'):continue
    seen.add(a['n']);near.append((distance,{'id':'geonames/'+str(a['g']),'name':a['n'],'kind':allowed[a['k']],'lat':plat,'lon':plon,'source':'GeoNames'}))
 near.sort(key=lambda row:row[0])
 if near:result[str(p['g'])]=[row[1] for row in near[:12]]
path=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/city-landmarks.json');path.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print(len(result),'cities with offline targets;',sum(len(v) for v in result.values()),'targets;',path.stat().st_size,'bytes')
