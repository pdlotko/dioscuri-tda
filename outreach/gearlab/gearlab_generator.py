"""Generate Gear Lab v1 puzzle packs. Python 3.10+, standard library only."""
import json
import random
from fractions import Fraction as F
from collections import Counter, defaultdict
from itertools import combinations_with_replacement, permutations, product, chain
from math import prod, factorial, isqrt
from pathlib import Path

FORMAT = "gear-lab/v1"
STANDARD = {
    "full": list(range(20,65,4)) * 2,
    "mini": [20,24,24,28,32,36,40,44,52,60,64],
    "eco": [20,20,24,24,28,32,32,36,40,44,52,60],
}
PRIMES = [19,23,29,31,37,41,43,47,53,59,61,67]

def speed(train):
    """Flat [a1,b1,...,ak,bk] -> exact output rpm for input 12 rpm."""
    return F(12*prod(train[::2]),prod(train[1::2]))

def _stock(sets):
    if not isinstance(sets,dict) or 'full' not in sets or set(sets)-set(STANDARD):
        raise ValueError("Provide full and optionally eco and mini.")
    for stock in sets.values():
        if not isinstance(stock,list) or len(stock)<2 or any(type(z)!=int or not 12<=z<=120 for z in stock):
            raise ValueError("Each inventory is a list of tooth counts from 12 to 120.")
    return {m:Counter(v) for m,v in sets.items()}

def _request(counts):
    if not counts or any(type(k)!=int or k<1 or type(n)!=int or n<0 for k,n in counts.items()) or sum(counts.values())==0:
        raise ValueError("counts = {number of pairs: number of puzzles}, e.g. {1:10, 2:20}")
    return max(k for k,n in counts.items() if n)

def _physical(v):
    # Nominal outline test for the original M4 board. No load or strength test.
    X=[144]
    for a,b in zip(v[::2],v[1::2]): X.append(X[-1]+2*(a+b))
    wheels=[(i//2+i%2,i//2,2*z+4) for i,z in enumerate(v)]
    for i,k,r in wheels:
        if X[i]-r<8 or X[i]+r>992 or 248-r<8 or 248+r>492:return False
        if any(i!=j and abs(X[i]-x)<r+14 for j,x in enumerate(X)):return False
        if any(l!=k and k%2==l%2 and abs(X[i]-X[j])<r+s+2 for j,l,s in wheels):return False
    return True

def _orders(numbers):
    return factorial(len(numbers))//prod(factorial(n) for n in Counter(numbers).values())

def _pairs(a,b):
    # Unique permutations of multiset halves, then interleave.
    for A,B in product(sorted(set(permutations(a))),sorted(set(permutations(b)))):
        yield tuple(chain.from_iterable(zip(A,B)))

def validate(pack):
    """Check all stored answers using rational arithmetic and stock counts."""
    if pack.get("format")!=FORMAT or not pack.get("tasks"):raise ValueError("Empty or unsupported pack")
    stock=_stock(pack["sets"])
    L=pack["max_pairs"]
    if type(L)!=int or not 1<=L<=min(len(s)//2 for s in pack["sets"].values()):raise ValueError("Invalid max_pairs")
    seen=set()
    for i,t in enumerate(pack["tasks"],1):
        g=F(t["goal"])
        if str(g)!=t["goal"] or g<=0 or g in seen:raise ValueError(f"Goal at #{i} must be unique, positive and reduced")
        seen.add(g)
        for key,bins in stock.items():
            seq=t.get('stats',{}).get(key,{}).get('seq',[t[key]])
            if not seq or seq[0]!=t[key]:raise ValueError(f"Missing primary solution #{i}")
            for v in seq:
                if not 2<=len(v)<=2*L or len(v)%2 or len(v)!=len(t['full']) or any(type(z)!=int for z in v):
                    raise ValueError(f"Invalid stages #{i}")
                if Counter(v)-bins or speed(v)!=g:raise ValueError(f"Invalid solution #{i} in {key}")
    return pack

def save(pack,path):
    validate(pack)
    path=Path(path)
    path.write_text(json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    return path

def load(path):
    return validate(json.loads(Path(path).read_text(encoding="utf-8-sig")))

def exact(counts, *, sets=None, rpm=(4,36), max_denominator=None, seed=42, unique=False,
          physical=False, levels=None, base=None, title="Gear Lab", verbose=False):
    """Exhaustive. Counts are NEW goals by minimum number of pairs.
    base preserves previous IDs. unique requires a unique shortest ordered train.
    Cost grows combinatorially, use prime_pack for deep levels.
    """
    top=_request(counts)
    if base:validate(base)
    sets=sets if sets is not None else (base["sets"] if base else STANDARD)
    cap=_stock(sets)
    if base and sets!=base['sets']:raise ValueError("Keep the same inventories when extending a pack.")
    L=levels if levels is not None else max(top,base['max_pairs'] if base else 0)
    if type(L)!=int or not top<=L<=min(len(s)//2 for s in sets.values()):raise ValueError("Check levels and inventory size.")
    prior=base['tasks'] if base else []
    required={F(t['goal']):t for t in prior}
    lower,upper=map(F,rpm)
    rng=random.Random(seed)
    hist={key:defaultdict(lambda:[0]*L) for key in sets}
    reps={key:defaultdict(list) for key in sets}
    for key,bins in cap.items():
        low={}
        for k in range(1,L+1):
            halves=[(ns,prod(ns),Counter(ns),_orders(ns)) for ns in combinations_with_replacement(sorted(bins),k) if not Counter(ns)-bins]
            for (a,A,ca,na),(b,B,cb,nb) in product(halves,repeat=2):
                if any(ca[z]+m>bins[z] for z,m in cb.items()):continue
                g=F(12*A,B)
                if g not in required and (g==12 or not lower<=g<=upper or (max_denominator and g.denominator>max_denominator)):continue
                hist[key][g][k-1]+=na*nb
                if low.setdefault(g,k)==k:reps[key][g].append((a,b))
    pools=defaultdict(list)
    for g in sorted(set.intersection(*(set(h) for h in hist.values()))):
        if g in required:continue
        sizes={next(j+1 for j,n in enumerate(h[g]) if n) for h in hist.values()}
        if len(sizes)!=1:continue
        k=sizes.pop()
        if unique and any(h[g][k-1]!=1 for h in hist.values()):continue
        if physical and not all(any(_physical(v) for a,b in r[g] for v in _pairs(a,b)) for r in reps.values()):continue
        pools[k].append(g)
    goals=list(required)
    for k,n in sorted(counts.items()):
        bucket=pools[k]
        if verbose:print(f"{k} pair(s) | available: {len(bucket)} | requested: {n}")
        if n>len(bucket):
            raise ValueError(f"{k} pair(s): requested {n}, available {len(bucket)} new goals. Change counts, rpm, sets or filters.")
        chosen=rng.sample(bucket,n)
        goals.extend(sorted(chosen,key=lambda g:(g.denominator,g)))
    tasks=[]
    for g in goals:
        row={'goal':str(g),'stats':{}}
        for key in sets:
            seq=[v for a,b in reps[key][g] for v in _pairs(a,b)]
            if not seq:raise ValueError(f"Goal {g} cannot be reached")
            valid={v for v in seq if _physical(v)}
            old=tuple(required[g][key]) if g in required else ()
            seq.sort(key=lambda v:(v not in valid,v!=old,v))
            if old and old!=seq[0]:raise ValueError(f"Base #{g} has a different shortest answer")
            unordered=len({tuple(sorted(zip(v[::2],v[1::2]))) for v in seq})
            row[key]=list(seq[0])
            row['stats'][key]=dict(seq=list(map(list,seq)),unordered=unordered,tested=len(valid),each=hist[key][g])
        tasks.append(row)
    return validate(dict(format=FORMAT,title=title,sets=sets,max_pairs=L,tasks=tasks))

def prime_pack(counts, *, teeth=PRIMES, seed=42, rpm=(4,36), max_denominator=None,
               title="Gear Lab +", base=None, attempts=None):
    """Construct goals with a proof of minimum length, without an exhaustive search.
    Distinct primes, no factor shared across the two sides. One witness per goal.
    """
    L=_request(counts)
    teeth=sorted(set(teeth))
    if len(teeth)<2 or any(type(z)!=int or not 12<=z<=120 or any(z%d==0 for d in range(2,isqrt(z)+1)) for z in teeth):
        raise ValueError("Choose at least two distinct primes in [12,120].")
    prior=[]
    if base:
        validate(base)
        if set(base['sets'])!={'full'} or set(base['sets']['full'])!=set(teeth) or base.get('construction')!='prime':
            raise ValueError("Use a prime pack with matching teeth.")
        L=max(L,base["max_pairs"]);prior=base['tasks']
    lower,upper=map(F,rpm)
    rng=random.Random(seed)
    tasks=list(prior)
    seen={F(t['goal']) for t in tasks}
    for k,n in sorted(counts.items()):
        if not n:continue
        found=[]
        # Draw from disjoint prime alphabets. Exact minimum length follows
        # from unique factorisation of output / input, even for long trains.
        limit=attempts if attempts is not None else max(5000,100*n)
        for _ in range(limit):
            if k==1:
                a,b=rng.sample(teeth,2);A=[a];B=[b]
            else:
                p=teeth.copy();rng.shuffle(p);cut=len(p)//2
                A=rng.choices(p[:cut],k=k);B=rng.choices(p[cut:],k=k)
            g=F(12*prod(A),prod(B))
            if g in seen or not lower<=g<=upper or (max_denominator and g.denominator>max_denominator):continue
            seen.add(g)
            # Balance the speed along the train by alternating high and low ratios.
            pairs=sorted(zip(A,B),key=lambda p:F(*p))
            v=[];r=F(1)
            while pairs:
                a,b=pairs.pop(0 if r>1 else -1)
                v.extend((a,b));r*=F(a,b)
            found.append(dict(goal=str(g),full=v))
            if len(found)==n:break
        if len(found)!=n:raise ValueError(f"Found {len(found)}/{n} for {k} pairs in {limit} attempts. Change the range, primes or attempts.")
        tasks.extend(sorted(found,key=lambda t:(F(t['goal']).denominator,F(t['goal']))))
    return validate(dict(format=FORMAT,title=title,construction="prime",sets={"full":teeth*L},max_pairs=L,tasks=tasks))
