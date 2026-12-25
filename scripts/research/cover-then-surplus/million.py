from rules import *
R4=('apart','merged','equal','today')
# Dana: 300,000 cash/equipment + 25,000 hours a month. Avi: 100,000 + 25,000 a month. Year 1 = 1,000,000 brought, 1 NIS came in.
def adds(months,noa_from=None,avi_until=999,dana_until=999):
    return [[(300000 if t==0 else 0)+(25000 if t<dana_until else 0),(100000 if t==0 else 0)+(25000 if t<avi_until else 0),25000 if noa_from is not None and t>=noa_from else 0] for t in range(months)]
inc=lambda months,late=100000:[1 if t==11 else 0 if t<12 else 95000 if t<36 else late for t in range(months)]
print('YEAR 1: one shekel:',[ [round(x,3) for x in run(r,adds(12),inc(12))[0][11][2]] for r in R4])
o,W,c,rec=run('apart',adds(36),inc(36)); print('end of year 3: brought',[f(x) for x in W],'received',[f(x) for x in rec],'first surplus month',next(i+1 for i,x in enumerate(o) if sum(x[1])>1))
def show(title,A,I,yrs,months):
    print('\n##',title)
    for r in R4:
        o,W,c,rec=run(r,A,I)
        print(f'  {r:7}','months',[(m,[f(x) for x in o[m-1][2]]) for m in months])
        print('          years',[(y,[f(sum(o[t][2][k] for t in range(12*(y-1),12*y))) for k in range(3)]) for y in yrs],'total rec',[f(x) for x in rec],'of',[f(x) for x in W])
show('Noa joins month 37, both founders keep working (income 100,000, work 75,000)',adds(84,36),inc(84),(1,2,3,4,5,6,7),(36,37,38,39,48,60,84))
show('Avi leaves after year 3, nobody new. Dana works alone (income 35,000, work 25,000)',adds(84,None,36),inc(84,35000),(4,5,6,7),(37,38,39,40,48,60,84))
show('Avi leaves after year 3, Noa replaces him (income 60,000, work 50,000)',adds(84,36,36),inc(84,60000),(4,5,6,7),(37,38,39,48,60,84))
