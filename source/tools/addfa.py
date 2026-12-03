#!/usr/bin/env python3
"""usage: addfa.py <file>  lines: id|full sentence|filler(optional, default headword). Appends [tpl,[filler],[id]] to data/lang/fa.json 's'."""
import json,sys,os,re
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
p=S+'data/lang/fa.json';D=json.load(open(p,encoding='utf-8'))
have={str(c) for r in D['s'] for c in r[2]};n=bad=0
for ln in open(sys.argv[1],encoding='utf-8').read().split('\n'):
    ln=ln.strip()
    if not ln:continue
    a=ln.split('|');i,sent=a[0],a[1]
    if i in have:continue
    if i not in D['w']:print('NOID',ln);bad+=1;continue
    want=a[2] if len(a)>2 and a[2] else D['w'][i][0]
    k=sent.find(want)
    if k<0:print('NOFILL',ln);bad+=1;continue
    D['s'].append([sent[:k]+'{0}'+sent[k+len(want):],[want],[int(i)]]);have.add(i);n+=1
json.dump(D,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('added',n,'bad',bad,'total',len(D['s']))
