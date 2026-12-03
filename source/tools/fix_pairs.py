#!/usr/bin/env python3
"""usage: fix_pairs.py <lang> <file old|new|filler>  rewrite filled sentences, re-key tr.<l>.*.json"""
import json,sys,os,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tr_export import key,fill
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
l,f=sys.argv[1:3];p=S+'data/lang/%s.json'%l;D=json.load(open(p,encoding='utf-8'))
rows={}
for ln in open(f,encoding='utf8'):
    a=ln.rstrip('\n').split('|')
    if len(a) in (3,4):rows[a[0]]=a
mp={};fas={};n=0
for s in D['s']:
    o=fill(s)
    if o in rows:
        new,fl=rows[o][1:3];fa=rows[o][3] if len(rows[o])==4 else None;assert fl in new,(new,fl);k0=key(o)
        s[0]=new.replace(fl,'{0}',1);s[1]=[fl];assert fill(s)==new;mp[k0]=key(new);n+=1
        if fa:fas[key(new)]=fa

json.dump(D,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
for tf in glob.glob(S+'data/lang/tr.%s.*.json'%l):
    m=json.load(open(tf))['m'];json.dump({'v':1,'m':{**{mp.get(k,k):v for k,v in m.items()},**(fas if tf.endswith('.fa.json') else {})}},open(tf,'w'),ensure_ascii=False,separators=(',',':'))
print(l,'fixed',n)
