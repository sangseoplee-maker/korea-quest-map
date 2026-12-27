# 두 번째 광고 음악·효과음: 모두 직접 합성. 120BPM(한 박 = 15장), 밝은 마림바 + 뜯는 소리 + 손뼉. python3 music2.py → snd/ad2.wav
import numpy as np, wave, os, re, pathlib
SR=48000; BPM=120; B=.5; BAR=2.; TOTAL=51.
src=pathlib.Path(os.environ.get('M1','music.py')).read_text()
# 악기 소리는 첫 광고(music.py)와 같은 함수를 씀
rng=np.random.default_rng(11); N=int((TOTAL+1.5)*SR); L=np.zeros(N); R=np.zeros(N); SEND=np.zeros(N)
a=src.index('def add('); b=src.index('# 화음:'); exec(src[a:b])
def mar(m,dur=.7): # 마림바
    t=np.arange(int(dur*SR))/SR; f=hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*7)+.34*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*60))*np.minimum(1,t*900)
def swish(): return whoosh(.3)
# 사장조 오음계 느낌: G Em C D
ROOT=[43,40,36,38]; CH=[[67,71,74,79],[64,67,71,76],[64,67,72,76],[66,69,74,78]]
RIFF=[[0,2,1,3,2,1,3,2],[3,2,1,2,0,1,2,3],[0,1,2,3,3,2,1,2],[3,1,2,0,1,2,3,3]]
MEL=[[(0,79),(1,83),(1.5,86),(3,83)],[(0,83),(1,79),(2.5,76),(3,79)],[(0,76),(.5,79),(1.5,84),(3,83)],[(0,81),(1,78),(2,81),(3,86)]]
S=lambda bar,q=0: bar*BAR+q*B
CUT=[7,13,17,25,31,37,46]          # 장면이 넘어가는 때(초)
def full(t): return 1 if t>=2 else 0
nb=int(TOTAL//BAR)+1
for b in range(nb):
    t0=S(b); r,c=ROOT[b%4],CH[b%4]
    if t0>=46: break
    land=37<=t0+1e-6; soft=26<=t0<30         # 게시판 장면은 한숨 고르기
    for q in range(8):                 # 마림바 잔가락
        add(mar(c[RIFF[b%4][q]]),S(b,q*.5),.34 if b else .42,(-1)**q*.35,.22)
    if soft:
        add(kick(),t0,.4); add(bass(r+(12 if r<39 else 0),1.4),t0,.2)
        for q in(1,3): add(drum(1.5),S(b,q),.22,.3,.3)
        for q in(.5,1.5,2.5,3.5): add(mar(c[int(q)%4]+12,.8),S(b,q),.2,-.4,.5)
    elif t0>=1:
        for q in range(4): add(kick(),S(b,q),.42)
        for q in(1,3): add(clap(),S(b,q),.6,0,.22)
        for q in np.arange(0,4,.5): add(hat(80 if q%1 else 50),S(b,q),.32 if q%1 else .16,.25)
        for q,n in((0,0),(.75,0),(1.5,7),(2,0),(2.75,12),(3.5,7)): add(bass(r+n if r+n>38 else r+n+12,.34),S(b,q),.19)
        if b%2: add(drum(1.15),S(b,3.75),.3,-.3,.2); add(drum(.95),S(b,3.25),.28,.3,.2)
    else:
        for q in(0,2): add(kick(),S(b,q),.42)
    add(pad(c[:3],BAR+.2),t0,.08,0,.3)
    if t0>=6:
        for q,m in MEL[b%4]: add(pluck(m,1.1,.6,1),S(b,q),.62 if not land else .8,.1,.35)
    if land:                           # 랜드마크: 한 초에 한 곳씩 북
        for q in(0,2): add(drum(.62),S(b,q),.5,-.2,.3); add(drum(.8),S(b,q)+.12,.3,.25,.3)
# 도시가 바뀌는 때(37·40·43초) 넓은 화음
for i,t in enumerate((37,40,43)):
    for k,m in enumerate(([55,62,67,71,74],[52,59,64,67,71],[48,55,60,64,67])[i]): add(pluck(m+12,2.2,.6,1),t+k*.03,.5,(k-2)*.2,.45)
# 끝 46초: 넓은 화음, 로고 줄이 그어지고 점이 찍힘(약 46.7~47.7초)
for i,m in enumerate([43,50,55,59,62,67,71,74,79]): add(pluck(m+(12 if m<50 else 0),3.8,.6,1),46+i*.05,.72,(i-4)*.12,.5)
add(kick(),46,.55); add(clap(),46,.6,0,.4); add(bass(43,2.4),46,.26); add(pad([67,71,74],5.2),46,.15,0,.5)
for i,m in enumerate([67,71,74,79,83]): add(mar(m+12,.9),46.73+i*.17,.3,(i-2)*.2,.4)
add(pop(980),47.68,.16); add(mar(91,1.4),47.68,.26,0,.6); add(kick(),47.68,.3)
for q,m in((4,79),(4.5,83),(5,86),(6.5,91)): add(pluck(m,2.6,.6,1),46+q*B,1.0,.1,.7); add(mar(m,1),46+q*B,.3,-.2,.5)
for i,m in enumerate([67,74,79,83,86]): add(pluck(m,2.6,.6,1),49.2+i*.07,.9,(i-2)*.2,.6)
# 효과음
for t in CUT: add(swish(),t-.06,.34,.3,.15)
for t in(1,3,5): add(whoosh(.5),t-.35,.26,0,.15); add(drum(1.3),t,.3,0,.2)      # 디오라마 휙
import json
def taps(n,at,off,last,l='ko'):
    p=pathlib.Path(f'f/{n}/{l}/taps.json')
    for i,*_ in (json.loads(p.read_text()) if p.exists() else []):
        t=at+(i-off)/30
        if at<=t<at+last: add(tick(),t,.5); add(pop(760),t,.34)
taps('info',7,4,6); taps('top',13,4,4); taps('trip',17,0,4.2); taps('comm',25,4,6); taps('pick',31,16,6)
for i in range(5): add(pop(520+i*90),21.4+i*.52,.32,(i-2)*.2,.2)                # 지도에 그려지는 코스 번호
for i,m in enumerate([79,83,86,91]): add(mar(m,.6),34.2+i*.08,.4,(i-1.5)*.2,.4)     # 쿠폰을 집음
for i in range(7): add(drum(.9+.07*i),30.1+i*.125,.16+.05*i,(-1)**i*.3,.2); add(drum(.8+.08*i),36.1+i*.125,.2+.06*i,(-1)**i*.3,.2)   # 다시 몰아치기
add(whoosh(1.1),35.85,.3,0,.2)
# 울림·음색·마무리는 첫 광고와 같음
a=src.index('rev=np.zeros(N)'); b=src.index('x=np.stack'); exec(src[a:b])
x=np.stack([L,R],1)[:int(TOTAL*SR)]; f=int(.9*SR); x[-f:]*=np.linspace(1,0,f)[:,None]**1.5
x/=np.percentile(np.abs(x),99.7); x=np.tanh(x*.95)*.86; os.makedirs('snd',exist_ok=True)
w=wave.open('snd/ad2.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close(); print(x.shape, np.abs(x).max(), np.sqrt((x**2).mean()))
F=np.abs(np.fft.rfft(x[:,0]))**2; f=np.fft.rfftfreq(len(x),1/SR); T=F.sum()
print([(a,b,round(float(F[(f>=a)&(f<b)].sum()/T*100),1)) for a,b in((20,120),(120,300),(300,800),(800,2500),(2500,8000),(8000,20000))])
