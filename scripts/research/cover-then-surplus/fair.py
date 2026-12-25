import random
from rules import *
# Months where the money covers this month's work AND every older shortage. Did each person who worked get at least their hours?
R=('apart','merged','equal','today'); bad=dict.fromkeys(R,0); tot=dict.fromkeys(R,0); worst=dict.fromkeys(R,1.); idle=dict.fromkeys(R,0)
for seed in range(3000):
    rnd=random.Random(seed); n=rnd.randint(2,5); start=[0]+[rnd.randint(0,20) for _ in range(n-1)]; stop=[rnd.choice([99,99,rnd.randint(s+3,36)]) for s in start]; rate=[rnd.randint(3,30)*1000 for _ in range(n)]
    A=[[rate[k] if start[k]<=m<stop[k] else 0 for k in range(n)] for m in range(36)]
    if any(sum(a)==0 for a in A): continue
    I=[sum(a)*rnd.uniform(0,.4) if m<8 else sum(a)*rnd.uniform(.8,2.2) for m,a in enumerate(A)]
    for r in R:
        o,W,c,rec=run(r,A,I); w=[0]*n; cv=[0]*n; got=[0]*n
        for m,(cc,ss,g) in enumerate(o):
            w=[x+y for x,y in zip(w,A[m])]
            # shortage measured the same way for all rules: value brought that agreed price has never been covered for
            miss=sum(max(0,x-y) for x,y in zip(w,cv))
            if I[m]>=miss-1e-6:
                for k in range(n):
                    if A[m][k]:
                        tot[r]+=1
                        if g[k]<A[m][k]-1: bad[r]+=1; worst[r]=min(worst[r],g[k]/A[m][k])
            q=min(1,I[m]/miss) if miss else 0
            cv=[x+max(0,a-x)*q for x,a in zip(cv,w)]
for r in R: print(f'{r:7} person-months with enough money for everyone: {tot[r]:,}  got less than their own hours: {bad[r]:,} ({100*bad[r]/tot[r]:.1f}%)  worst: {100*worst[r]:.0f}% of the hours')
# the one real choice: what divides the surplus. Month Noa joins: income 100,000, work 75,000, all older value covered
W=[1225000,1025000,25000]; print('surplus 25,000 by everything since day one',[f(25000*w/sum(W)) for w in W],' by this month only',[f(25000/3)]*3)
