#!/usr/bin/env python3
"""usage: tr_force.py <tgt> <src> <file.jsonl> : merge rows ignoring length ratio (still requires key match, non-empty, no '{')"""
import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tr_export import key,tfile,load
tgt,src,f=sys.argv[1:4];m=load(tgt,src);n=0
for ln in open(f,encoding='utf8'):
    if not ln.strip():continue
    o=json.loads(ln);x=(o.get('x') or '').strip()
    if x and '{' not in x and key(o['t'])==o['k'] and o['k'] not in m:m[o['k']]=x;n+=1
json.dump({'v':1,'m':m},open(tfile(tgt,src),'w'),ensure_ascii=False,separators=(',',':'));print('forced',n,'total',len(m))
