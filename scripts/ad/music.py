# 광고 음악·효과음: 모두 직접 합성 (100BPM, 오음계 뜯는 소리 + 장구 느낌 북 + 베이스)
import numpy as np, wave
SR=48000; BPM=100; B=60/BPM; BAR=4*B; TOTAL=46.8; rng=np.random.default_rng(3)
N=int((TOTAL+1.5)*SR); L=np.zeros(N); R=np.zeros(N); SEND=np.zeros(N)
def add(x,t,g=1,pan=0,send=0):
    i=int(t*SR); 
    if i>=N or i<0: return
    x=x[:N-i]; L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2)*1.414; R[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)*1.414; SEND[i:i+len(x)]+=x*g*send
def hz(m): return 440*2**((m-69)/12)
def pluck(m,dur=1.6,bright=.5,bend=0):
    # 가야금 느낌: 현 뜯기(Karplus-Strong) + 살짝 눌러 떠는 농현
    f=hz(m); n=int(dur*SR); P=SR/f; k=int(P); fr=P-k; buf=rng.uniform(-1,1,k+2); buf=np.convolve(buf,[.25,.5,.25],'same') if bright<.5 else buf
    out=np.empty(n+k+2); out[:k+2]=buf; d=.998 if m<60 else .9975
    # 덩어리로 계산 (한 주기씩)
    pos=k+2
    while pos<n+k+2:
        e=min(pos+k-1,n+k+2); s=np.arange(pos,e); out[pos:e]=d*((1-fr)*(.5*out[s-k]+.5*out[s-k-1])+fr*(.5*out[s-k-1]+.5*out[s-k-2])); pos=e
    x=out[k+2:]; t=np.arange(len(x))/SR
    if bend: w=t+bend*np.sin(2*np.pi*5.2*t)*np.clip(t*3-.3,0,1)*.0012; x=np.interp(w,t,x)
    return x*np.exp(-t*1.4)*np.minimum(1,(dur-t)*20)*.7
def kick(): t=np.arange(int(.36*SR))/SR; return np.sin(2*np.pi*(48*t+ 95*(1-np.exp(-t*34))/34*3))*np.exp(-t*9.5)+.25*rng.normal(size=len(t))*np.exp(-t*220)
def drum(m=1): # 장구 채편 느낌
    t=np.arange(int(.2*SR))/SR; return (np.sin(2*np.pi*(310*m*t+18*(1-np.exp(-t*60))))*np.exp(-t*30)+.5*rng.normal(size=len(t))*np.exp(-t*85))*.8
def clap():
    t=np.arange(int(.22*SR))/SR; x=rng.normal(size=len(t)); x=x-np.convolve(x,np.ones(9)/9,'same'); e=sum(np.exp(-np.clip(t-d,0,9)*(150 if d<.02 else 24))*(t>=d) for d in(0,.011,.022)); return x*e*.5
def hat(d=60): t=np.arange(int(.09*SR))/SR; x=rng.normal(size=len(t)); x=np.diff(x,prepend=0); return x*np.exp(-t*d)*.45
def bass(m,dur): 
    t=np.arange(int(dur*SR))/SR; f=hz(m); x=np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.16*np.sin(6*np.pi*f*t); return np.tanh(x*1.3)*np.minimum(1,t*180)*np.exp(-t*1.7)*np.minimum(1,(dur-t)*40)
def pad(ms,dur):
    t=np.arange(int(dur*SR))/SR; x=sum(np.sin(2*np.pi*hz(m)*(1+q)*t+rng.uniform(0,6))*(.6 if q else 1) for m in ms for q in(0,.0026,-.0022)); return x/len(ms)/2.2*np.minimum(1,t*2.2)*np.minimum(1,(dur-t)*2.2)
def whoosh(dur=.42,up=True):
    n=int(dur*SR); t=np.linspace(0,1,n); x=rng.normal(size=n); X=np.fft.rfft(x); f=np.fft.rfftfreq(n,1/SR); y=np.zeros(n)
    for c in range(8):
        fc=260*2**(c*.62); y+=np.fft.irfft(X*np.exp(-((np.log2(np.maximum(f,1)/fc))**2)*3),n)*np.exp(-((t-((c+.5)/8 if up else 1-(c+.5)/8))**2)*26)
    return y/np.abs(y).max()*np.sin(np.pi*t)**.7
def pop(f=620): t=np.arange(int(.09*SR))/SR; return np.sin(2*np.pi*(f*t+f*.5*(1-np.exp(-t*50))/50))*np.exp(-t*42)
def tick(): t=np.arange(int(.05*SR))/SR; return np.sin(2*np.pi*1900*t)*np.exp(-t*120)+.3*rng.normal(size=len(t))*np.exp(-t*300)
# 화음: 라장조 오음계(D E F# A B) — I vi IV V 느낌
ROOT=[38,35,31,33]; CH=[[62,66,69,74],[59,62,66,71],[55,62,67,71],[57,61,64,69]]
MEL=[ # 마디마다 (박, 음)
 [(0,74),(.75,76),(1.5,78),(2.5,81),(3.25,78)],[(0,76),(1,74),(1.75,71),(2.5,74)],[(0,69),(.75,71),(1.5,74),(2.5,76),(3,78)],[(0,76),(1.5,81),(2.5,78),(3.5,76)]]
S=lambda bar,beat=0: bar*BAR+beat*B
nb=19
for b in range(nb):
    h={14:2,15:0,16:3}.get(b,b%4); r,c=ROOT[h],CH[h]; quiet=b in(4,); full=b>=2 and not quiet; mont=b in(14,15,16); end=b>=17
    if b<2: # 첫 두 마디: 북과 뜯는 소리만
        for q in(0,1.5,2.5): add(kick(),S(b,q),.4)
        for q in(1,3): add(drum(),S(b,q),.3,.2,.15)
    if full and not end:
        for q in((0,1,2,3) if mont else (0,1.5,2,3.5) if b%2 else (0,1.5,2)): add(kick(),S(b,q),.42)
        for q in(1,3): add(clap(),S(b,q),.62,0,.25)
        for q in np.arange(0,4,.5): add(hat(70 if q%1 else 45),S(b,q),.34 if q%1 else .2,.25)
        for q in(.75,2.75,3.5): add(drum(1.12 if q>3 else 1),S(b,q),.34,-.3,.2)
        for q,n in((0,r),(1.5,r),(2.5,r+12 if b%2 else r+7),(3.5,r)): add(bass(n+(12 if n<36 else 0),.55 if q!=0 else .8),S(b,q),.17)
    if not end: add(pad(c[:3],BAR+.2),S(b),.13 if b<2 else .1,0,.3)
    # 가락
    if b!=4 and not end:
        for q,m in MEL[b%4]: add(pluck(m,1.5,.6,1),S(b,q),.95 if b>=2 else .85,-.12,.4)
        if b>=2:
            for i,q in enumerate(np.arange(0,4,.5)): add(pluck(c[(i*2+b)%4]+(12 if i%2 else 0),.8,.6),S(b,q),.36,.45,.25)
    if b==4: # 문제 장면: 똑딱거리며 쌓임
        for i,q in enumerate([0,.5,1,1.5,2,2.25,2.5,2.75,3,3.25,3.5,3.75]): add(pop(420+i*32),S(b,q),.34,(-1)**i*.35,.1)
        for q in np.arange(0,4,.5): add(tick(),S(b,q),.16)
        for q in(0,2): add(kick(),S(b,q),.45)
# 끝: 넓은 화음 + 마지막 가락
for i,m in enumerate([50,57,62,66,69,74,78]): add(pluck(m,3.6,.6,1),S(17)+i*.055,.8,(i-3)*.15,.5)
add(kick(),S(17),.5); add(bass(38,2.2),S(17),.24); add(pad([62,66,69],6.6),S(17),.15,0,.5)
for q,m in((2,81),(2.75,83),(3.5,86)): add(pluck(m,2.4,.6,1),S(17,q),.8,.1,.6)
for i,m in enumerate([62,69,74,81]): add(pluck(m,3,.6,1),S(18,1)+i*.09,.7,(i-1.5)*.2,.6)
add(kick(),S(18,1),.3)
# 효과음: 장면 바뀜
for t in(S(1),S(2),S(4)-.05,S(6),S(8),S(10),S(12),S(13),S(14),S(15),S(16),S(17)): add(whoosh(),t-.3,.22,0,.15)
for i in range(12): add(drum(.8+.05*(i%4)),S(14)+i*.6,.34 if i%4 else .5,(-1)**i*.2,.2)   # 서울·부산·제주, 한 마디에 한 도시
for b,ms in((14,[55,62,67,71,74]),(15,[57,62,66,69,74]),(16,[57,61,64,69,76])):
    for k,x in enumerate(ms): add(pluck(x+12,2.2,.6,1),S(b)+k*.03,.5,(k-2)*.2,.45)
add(tick(),S(6)+62/30,.5); add(pop(760),S(6)+62/30,.4)            # 지도에 그리기 누름
for i in range(5): add(pop(520+i*90),S(6)+(74+i*9)/30,.3,(i-2)*.2,.2)  # 코스 번호
for i in range(9): add(pop(480+(i*53)%260),S(8)+i*.07,.2,(i-4)*.1,.1); add(pop(600+(i*61)%260),S(8)+84/30+i*.07,.2,(4-i)*.1,.1)
add(tick(),S(10)+56/30,.5); add(pop(760),S(10)+56/30,.36)
# 울림 (간단한 여러 겹 지연)
rev=np.zeros(N); 
for d,g in((.0297,.5),(.0371,.46),(.0411,.42),(.0437,.4),(.081,.3),(.123,.24),(.19,.17),(.27,.11)):
    k=int(d*SR); rev[k:]+=SEND[:-k]*g
rl=np.convolve(rev,np.ones(6)/6,'same'); k=int(.013*SR); rr=np.concatenate([np.zeros(k),rl[:-k]])
L+=rl*.55; R+=rr*.55
def eq(x):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=1+.9*np.exp(-(np.log2(np.maximum(f,1)/1900)/1.3)**2); g*=np.where(f<38,(f/38)**2,1); return np.fft.irfft(X*g,len(x))
L,R=eq(L),eq(R)
x=np.stack([L,R],1)[:int(TOTAL*SR)]; f=int(.9*SR); x[-f:]*=np.linspace(1,0,f)[:,None]**1.5
x/=np.percentile(np.abs(x),99.7); x=np.tanh(x*.95)*.86
w=wave.open('snd/ad.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close(); print(x.shape, np.abs(x).max(), np.sqrt((x**2).mean()))

F=np.abs(np.fft.rfft(x[:,0]))**2; f=np.fft.rfftfreq(len(x),1/SR); T=F.sum()
print([ (a,b,round(float(F[(f>=a)&(f<b)].sum()/T*100),1)) for a,b in((20,120),(120,300),(300,800),(800,2500),(2500,8000),(8000,20000))])
