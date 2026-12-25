# apart  : cover what is missing, surplus by lifetime value, surplus never counts as cover
# merged : same, but everything received counts as cover
# equal  : full symmetry - everyone's total received / total brought is pulled to one ratio
# today  : each income by lifetime value
def split(rule,R,W,cov,rec):
    n=len(W); S=sum(W)
    if rule=='today' or S==0: return [0]*n,[R*w/S if S else 0 for w in W]
    if rule=='equal':
        idx=[i for i in range(n) if W[i]>0]; act=idx[:]
        while True:
            r=(R+sum(rec[i] for i in act))/sum(W[i] for i in act)
            bad=[i for i in act if r*W[i]<rec[i]-1e-9]
            if not bad: break
            act=[i for i in act if i not in bad]
        g=[max(0,r*W[i]-rec[i]) if i in act else 0 for i in range(n)]; return [0]*n,g
    base=cov if rule=='apart' else rec
    m=[max(0,W[i]-base[i]) for i in range(n)]; M=sum(m); q=min(1,R/M) if M else 0; X=max(0,R-M)
    return [x*q for x in m],[X*w/S for w in W]
def run(rule,adds,incomes,every=1):
    n=len(adds[0]); W=[0.]*n; cov=[0.]*n; rec=[0.]*n; out=[]; pot=0
    for t,(a,R) in enumerate(zip(adds,incomes)):
        W=[w+x for w,x in zip(W,a)]; pot+=R
        if (t+1)%every and t+1<len(adds): out.append(([0]*n,[0]*n,[0]*n)); continue
        c,s=split(rule,pot,W,cov,rec); g=[x+y for x,y in zip(c,s)]
        assert abs(sum(g)-pot)<1e-3,(rule,t,sum(g),pot); pot=0
        cov=[x+y for x,y in zip(cov,c)]; rec=[x+y for x,y in zip(rec,g)]; out.append((c,s,g))
    return out,W,cov,rec
f=lambda x:f'{x:,.0f}'
