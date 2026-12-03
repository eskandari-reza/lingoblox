#!/usr/bin/env python3
"""In sentence fillers replace 'A／B' / 'A / B' alternatives with the first alternative; re-key tr.<l>.*.json. usage: fix_alts.py <lang>"""
import json,re,os,sys,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tr_export import key,fill
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
l=sys.argv[1];p=S+'data/lang/%s.json'%l;D=json.load(open(p,encoding='utf-8'));mp={};n=0
sp=re.compile(r'\s*[／/]\s*')
for s in D['s']:
    if any(('／' in f or '/' in f) for f in s[1]):
        k0=key(fill(s));s[1]=[sp.split(f)[0] if sp.search(f) else f for f in s[1]];mp[k0]=key(fill(s));n+=1
json.dump(D,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
for tf in glob.glob(S+'data/lang/tr.%s.*.json'%l):
    m=json.load(open(tf))['m'];out={mp.get(k,k):v for k,v in m.items()};json.dump({'v':1,'m':out},open(tf,'w'),ensure_ascii=False,separators=(',',':'))
print(l,'fixed',n)
