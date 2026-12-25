from rules import *
R3=('apart','merged','equal','today')
def t(title,adds,inc,every=1):
    print('\n##',title)
    for r in R3:
        o,W,c,rec=run(r,adds,inc,every); print(f'  {r:7}',' | '.join('/'.join(f(x) for x in m[2]) for m in o[:6]),' TOTAL','/'.join(f(x) for x in rec),'of','/'.join(f(x) for x in W))
# 1 the one who stays against the one who left, after equal profit
t('twins: each brought 100k, received 120k. then only the first works 10k/month, income 12k',[[100000,100000]]+[[10000,0]]*12,[240000]+[12000]*12)
# 2 veteran after a great year, newcomer enters
t('veteran brought 100k received 200k; then both work 10k, income 20k',[[100000,0]]+[[10000,10000]]*12,[200000]+[20000]*12)
# 3 order of the months
t('GOOD month first (15k), then bad (5k): Dana 10k; then both 5k',[[10000,0],[5000,5000]],[15000,5000])
t('BAD month first (5k), then good (15k): same work',[[10000,0],[5000,5000]],[5000,15000])
t('good month, then one bad month, then normal',[[10000,0],[5000,5000],[5000,5000],[5000,5000]],[15000,5000,15000,10000])
# 4 how often one splits, with ups and downs and people changing
import random
def freq(seed):
    rnd=random.Random(seed); A=[];I=[]
    for m in range(36): A.append([10000,10000 if m<18 else 0,10000 if m>=12 else 0]); I.append(rnd.choice([5000,15000,25000,35000,50000]))
    return A,I
print('\n## how much a person total changes: monthly against yearly split, ups and downs, 200 runs (percent of what they received)')
for r in R3:
    d=[]
    for s in range(200):
        A,I=freq(s); a=run(r,A,I,1)[3]; b=run(r,A,I,12)[3]; d+= [abs(x-y)/max(x,y)*100 for x,y in zip(a,b)]
    d.sort(); print(' ',r,'median %.1f%%  90th %.1f%%  max %.1f%%'%(d[len(d)//2],d[int(len(d)*.9)],d[-1]))
