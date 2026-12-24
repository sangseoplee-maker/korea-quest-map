import eng_read as E, re, sys, itertools
n=0
for p in E.PS:
    e=[]; W=[len(E.plain(' '.join(s[min(i,len(s)-1)] for s in p['S'])).split()) for i in (0,1)]
    for k in 'THG':
        if len(p.get(k,[]))!=5: e.append(k)
    if len(p['U'][1])!=5: e.append('U수')
    if len(p['M'][1])!=5: e.append('M수')
    allv=[E.plain(' '.join(s[min(i,len(s)-1)] for s in p['S'])) for i in (0,1)]
    for b in p['B']:
        if len(b)!=5: e.append('B수')
        if not any(x.lower() in t.lower() for x in b[0][0].split(' || ') for t in allv): e.append('B없음:'+b[0][0])
    if not any(x.lower() in t.lower() for x in p['U'][0].split(' || ') for t in allv): e.append('U없음:'+p['U'][0])
    if p['R'][0][0]<2: e.append('R 시작')
    for i,_ in p['I']:
        if not 2<=i<=len(p['S']): e.append('I')
    for s in p['S']:
        for x in s:
            if re.search(r'[\[\]|]',E.plain(x)): e.append('표시:'+x[:60])
            for m in E.MK.finditer(x):
                if m[1]=='g' and not m[4]: e.append('이유 없음 '+m[2])
    if min(W)<94 or max(W)>(218 if p['cr'] else 200): e.append('길이')
    if e: print(p['id'],W,e)
    n+=1
print(n,'지문')
