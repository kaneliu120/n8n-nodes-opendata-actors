#!/usr/bin/env python3
# Builds actors/catalog.json (all public lentic_clockss Actors listed in the
# OpenData fleet manifest) from each site repo's actor.json, input schema,
# dataset schema and README "Apify API" example input. Run on a machine that
# has the site repos and readme_lint (SITES_TOOLS / FLEET_MANIFEST env vars).
import os
import json,re,ast,sys,collections
sys.path.insert(0,os.environ.get('SITES_TOOLS','/Users/kane/Projects/worker-shared/tools'))
import readme_lint as L
from pathlib import Path
m=json.load(open(os.environ['FLEET_MANIFEST']))
CATMAP={'TRAVEL':'Travel','ECOMMERCE':'eCommerce','LEAD_GENERATION':'Business','JOBS':'Jobs','REAL_ESTATE':'Real Estate','SOCIAL_MEDIA':'Social','NEWS':'News, Media','DEVELOPER_TOOLS':'Tools','AUTOMATION':'Tools','OTHER':'Data','MARKETING':'Business','AI':'Artificial Intelligence/Machine Learning','VIDEOS':'Entertainment','BUSINESS':'Business'}
def short(t,n=200):
  t=re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',t or '')).strip()
  return t if len(t)<=n else t[:n-1].rsplit(' ',1)[0]+'…'
def readme_example(md,name):
  mm=re.search(r'run_input\s*=\s*(\{.*?\})\s*\)\s*\n',md,re.S)
  if not mm: return None
  try:
    v=ast.literal_eval(mm.group(1).replace('true','True').replace('false','False'))
    return v if isinstance(v,dict) else None
  except Exception: return None
out=[];probs=[]
for s in m['sites']:
  if not s.get('hubListed'): continue
  site,repo=L.resolve(s['slug'])
  aj=json.loads((repo/'actor/.actor/actor.json').read_text())
  ip=L.schema_path(aj.get('input')) or 'actor/.actor/input_schema.json'
  inp=json.loads((repo/ip).read_text())
  props=inp.get('properties',{}); req=inp.get('required',[]) or []
  rf=next(c for c in ('maxResults','maxItems','limit') if c in props)
  md=(repo/'actor/README.md').read_text()
  ex=readme_example(md,aj['name'])
  src='readme'
  if not ex:
    src='prefill'; ex={}
    for k,v in props.items():
      if k in req or 'prefill' in v:
        val=v.get('prefill',v.get('default'))
        if val is not None: ex[k]=val
  ex=dict(ex); ex[rf]=min(5, props[rf].get('maximum',5) or 5)
  unknown=[k for k in ex if k not in props]
  if unknown: probs.append((s['slug'],'unknown keys',unknown))
  missing=[k for k in req if k not in ex]
  if missing: probs.append((s['slug'],'missing required',missing))
  main=[]
  order=list(req)+[k for k in ex if k not in req and k!=rf]
  for k in order:
    if k in props and k not in main: main.append(k)
  fields=[]
  for k in main[:6]:
    v=props[k]
    f={'name':k,'title':v.get('title',k),'type':v.get('type','string'),'description':short(v.get('description'),180),'required':k in req}
    if 'enum' in v and len(v['enum'])<=40: f['enum']=v['enum']
    fields.append(f)
  cat=s.get('category') or next((CATMAP.get(c) for c in aj.get('categories',[]) if CATMAP.get(c)),'Data')
  rv=props[rf]
  # dataset fields
  dsf=[]
  ds=(aj.get('storages') or {}).get('dataset')
  if isinstance(ds,str):
    try: ds=json.loads((repo/'actor/.actor'/ds).read_text())
    except Exception: ds=None
  if isinstance(ds,dict):
    dsf=list(((ds.get('fields') or {}).get('properties') or {}).keys())
    for vv in (ds.get('views') or {}).values():
      for x in ((vv.get('transformation') or {}).get('fields') or []):
        x=x.split('.')[0]
        if x not in dsf: dsf.append(x)
  key=[]
  for p in s.get('products') or []:
    for k in p.get('keyFields') or []:
      if k not in key: key.append(k)
  outf=[k for k in key if (not dsf or k in dsf)] or dsf
  outf=[k for k in outf if k not in ('raw','quality','rowType','service')][:10]
  # clay token
  tok=None
  for k in order:
    if k not in ex or k==rf: continue
    v=props[k]; val=ex[k]
    if v.get('type')=='string' and 'enum' not in v and isinstance(val,str):
      tok={'field':k,'shape':'string'}; break
    if v.get('type')=='array' and isinstance(val,list) and val and isinstance(val[0],str) and not (v.get('items') or {}).get('enum'):
      tok={'field':k,'shape':'array'}; break
    if v.get('type')=='array' and isinstance(val,list) and val and isinstance(val[0],dict) and 'url' in val[0]:
      tok={'field':k,'shape':'urlObjects'}; break
  if not tok:
    for k in sorted(order,key=lambda k: k in ('mode','searchType','channel')):
      if k not in ex or k==rf: continue
      v=props[k]; val=ex[k]
      if isinstance(val,str): tok={'field':k,'shape':'string'}; break
      if isinstance(val,list) and val and isinstance(val[0],dict):
        sk=[kk for kk,vv in val[0].items() if isinstance(vv,str)]
        pref=[kk for kk in sk if re.search(r'value|url|query|keyword',kk,re.I)]
        if sk: tok={'field':k,'shape':'objectKey','subKey':(pref or sk)[-1]}; break
  if not outf:
    mm=re.search(r'## Output example.*?```json\n(.*?)```',md,re.S)
    if mm:
      try:
        o=json.loads(mm.group(1)); o=o[0] if isinstance(o,list) else o
        outf=[k for k in o if k not in ('raw','quality','rowType')][:10]
      except Exception: pass
    if not outf: probs.append((s['slug'],'no output fields'))
  if tok:
    tt=props[tok['field']].get('title') or tok['field']
    if tok['shape']=='objectKey': tt=re.sub(r'([a-z])([A-Z])',r'\1 \2',tok['subKey']).title()
    t=re.sub(r'[^A-Za-z0-9 ]+',' ',tt).split()
    tok['column']=' '.join(t[:4]) or tok['field']
    if tok['column'].lower() in ('max results',): tok['column']='Search'
  else: probs.append((s['slug'],'no clay token',list(ex)))
  out.append({'slug':s['slug'],'actorName':aj['name'],'actorId':'lentic_clockss~'+aj['name'],'title':aj.get('title') or s['title'],
    'datasetTitle':s['title'],'category':cat,'description':short(s.get('shortDescription') or aj.get('description'),220),
    'website':s.get('website'),'rowLimitField':rf,'rowLimitMax':rv.get('maximum'),'rowLimitDefault':rv.get('default'),
    'mainInputs':fields,'datasetFields':dsf,'outputFields':outf,'clayToken':tok,'exampleInput':ex,'exampleSource':src,'inputFieldNames':sorted(props)})
out.sort(key=lambda x:x['slug'])
json.dump({'generatedAt':'2026-11-29','count':len(out),'actors':out},open(os.environ.get('CATALOG_OUT','actors/catalog.json'),'w'),indent=1,ensure_ascii=False)
print(len(out),collections.Counter(o['exampleSource'] for o in out),collections.Counter(o['category'] for o in out))
for p in probs: print(p)
