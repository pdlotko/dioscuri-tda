"""Build per-distance indexes and optional complete graphs for Sliding cars.

Run python3 build_index.py DATA_DIRECTORY WORK_DIRECTORY 3 40 after the C++
generators finish. DATA_DIRECTORY contains binary parts. WORK_DIRECTORY
contains parts.tsv and stats when the 6x6 census is included. Python 3.9+
uses only standard-library modules. Keep assertions enabled for this build.
"""
from collections import Counter, deque
from functools import lru_cache
from pathlib import Path
import struct
import json
import re
import sys
import zlib

def checksum(b):
    """Return the eight hexadecimal digits used by the browser's CRC32 check."""
    return '%08x' % zlib.crc32(b)

def getvar(data, off):
    """Read one unsigned LEB128 integer and return (value, next byte offset)."""
    a=shift=0
    while shift<=35:
        x=data[off];off+=1
        a|=(x&127)<<shift
        if x<128:return a,off
        shift+=7
    raise ValueError('Bad integer')

def putvar(buf,x):
    """Append a nonnegative integer as unsigned LEB128 to a bytearray."""
    while x>=128:
        buf.append(128+(x&127));x>>=7
    buf.append(x)

def read_six(data):
    """Yield (global rank, counts for distances 3..M) from one CAR6 part.

    The preceding rank starts at zero in each file. A stored count of zero
    represents one board. Reading the iterator to exhaustion checks the
    final byte offset against the file length.
    """
    magic,maximum,minimum,version,_,size=struct.unpack_from('<4sBBBBI',data)
    assert (magic,minimum,version)==(b'CAR6',3,1) and 3<=maximum<=51
    rank=0
    at=12
    for _ in range(size):
        delta,at=getvar(data,at)
        assert delta>0
        rank+=delta
        hist=[]
        for _ in range(3,maximum+1):
            t,at=getvar(data,at)
            hist.append(t+1)
        yield rank,hist
    assert at==len(data)

# Browser feature indices are grouped H2, H3, V2, V3, target. For rank
# traversal options[i] is sorted separately into H2, V2, H3, V3 order.
features=[]
options=[[] for _ in range(36)]
masks=[]
rays=[]
for vertical in (0,1):
    for length in (2,3):
        for i in range(36):
            x=i//6 if vertical else i%6
            if x+length>6:continue
            k=len(features)
            options[i].append((length*2+vertical,k))
            features.append((i,vertical,length))
red=len(features)
for c in range(5):features.append((12+c,0,2))
for a in options:a.sort()
for k,(i,v,l) in enumerate(features):
    x=i//6 if v else i%6
    step=6 if v else 1
    masks.append(sum(1<<(i+t*step) for t in range(l)))
    rays.append((range(k-step,k-(x+1)*step,-step),range(k+step,k+(7-l-x)*step,step)))

def available(i,mask,col):
    """Yield placements beginning at cell i given reserved cells and target column."""
    for _,k in options[i]:
        p,v,l=features[k]
        if i//6==2 and not v and i%6+l>col:continue
        bits=masks[k]>>i
        if not (bits&mask):yield k,bits

@lru_cache(None)
def possibilities(i,mask,col):
    """Count every legal suffix in scan order, including unsolvable layouts."""
    if i==36:return 1
    return possibilities(i+1,mask>>1,col)+sum(possibilities(i+1,(mask|bits)>>1,col) for k,bits in available(i,mask,col))

def unrank6(rank):
    """Invert pack6.rankBoard for a 1-based position ID and return placement indices.

    The caller supplies a global board rank. A number within a distance
    level must first be mapped to its component and ordinal in that layer.
    """
    assert rank>0
    for col in range(5):
        mask=masks[red+col]
        block=possibilities(0,mask,col)
        if rank<=block:break
        rank-=block
    else:raise ValueError('Unknown position')
    s=[red+col]
    for i in range(36):
        skip=possibilities(i+1,mask>>1,col)
        if rank>skip:
            rank-=skip
            for k,bits in available(i,mask,col):
                skip=possibilities(i+1,(mask|bits)>>1,col)
                if rank<=skip:
                    s.append(k);mask|=bits;break
                rank-=skip
            else:raise ValueError('Bad index')
        mask>>=1
    assert rank==1
    return tuple(sorted(s))

def graph6(rank):
    """Return (states, adjacency lists, distances to the nearest goal).

    The first traversal appends boards in the same order as the browser.
    Changing the vehicle or destination order would change public ordinals.
    A second traversal starts at every goal to compute exact distances.
    The Python graph representation is intended for offline generation.
    """
    seed=unrank6(rank)
    states=[seed];index={seed:0};adj=[]
    for state in states:
        busy=sum(masks[i] for i in state)
        row=[]
        for a,k in enumerate(state):
            others=busy^masks[k]
            for ray in rays[k]:
                for j in ray:
                    if masks[j]&others:break
                    dest=tuple(sorted(state[:a]+(j,)+state[a+1:]))
                    t=index.get(dest)
                    if t is None:
                        t=index[dest]=len(states)
                        states.append(dest)
                    row.append(t)
        adj.append(row)
    q=deque(i for i,s in enumerate(states) if s[-1]==red+4)
    d=[-1]*len(states)
    for i in q:d[i]=0
    while q:
        i=q.popleft()
        for j in adj[i]:
            if d[j]<0:d[j]=d[i]+1;q.append(j)
    assert min(d)==0
    return states,adj,d

def graph_bytes(rank,hist):
    """Check the stored histogram and encode a complete GRF1 graph.

    Return the buffer, vertex count and undirected edge count. The state
    order is fixed by graph6. Adjacency lists may be sorted for encoding.
    """
    states,adj,d=graph6(rank)
    counts=Counter(d)
    assert d[0]==max(d)==len(hist)+2 and all(counts[i]==v for i,v in enumerate(hist,3))
    n_edges=sum(map(len,adj))//2
    buf=bytearray(struct.pack('<4sIIB',b'GRF1',len(states),n_edges,len(states[0])))
    # Each edge is written once, at its endpoint of lower ordinal.
    for i,(s,row,dist) in enumerate(zip(states,adj,d)):
        buf.extend(s)
        high=sorted(v for v in row if v>i)
        buf.extend((dist,len(high)))
        prev=i
        for j in high:
            putvar(buf,j-prev);prev=j
    return buf,len(states),n_edges

def make_manifest(folder,work,minimum=3,precompute=40,partial=False):
    """Write manifest.json, one index per exact distance and optional graphs.

    folder is a fresh directory populated by the binary generators. This
    function replaces large 3x3–5x5 flat files with numbered parts.
    work contains the 6x6 packing report when that size was requested.
    minimum controls visible layers. precompute controls the lowest
    component maximum eligible for an explicit graph. Use partial=True
    only to inspect a test subset. Return the manifest as a dictionary.
    """
    folder,work=Path(folder),Path(work)
    parts=[];graphs={}
    # Keep each mobile download small even for the short 5x5 levels.
    for file in sorted(folder.glob('cars-[345]-??.bin')):
        if file.stat().st_size<=262144: continue
        data=file.read_bytes()
        for i,k in enumerate(range(0,len(data),262144),1):
            (folder/f'{file.stem}-{i:03d}.bin').write_bytes(data[k:k+262144])
        file.unlink()
    for file in sorted(folder.glob('cars-[345]-??*.bin')):
        n,d=map(int,file.stem.split('-')[1:3])
        if d<minimum:continue
        b=file.read_bytes()
        assert len(b)>0 and len(b)%4==0
        parts.append(dict(n=n,m=d,file=file.name,bytes=len(b),crc=checksum(b),counts=[len(b)//4],reps=len(b)//4))
    if (work/'parts.tsv').exists():
        for line in (work/'parts.tsv').read_text().splitlines():
            file,*rest=line.split()
            m,reps,*counts=map(int,rest)
            if m<minimum:continue
            raw=(folder/file).read_bytes()
            assert len(counts)==m-2 and struct.unpack_from('<I',raw,8)[0]==reps
            parts.append(dict(n=6,m=m,file=file,bytes=len(raw),crc=checksum(raw),counts=counts,reps=reps))
            if m>=precompute:
                for rank,hist in read_six(raw):
                    buf,nv,ne=graph_bytes(rank,hist)
                    name=f'g6-{rank}.graph'
                    (folder/name).write_bytes(buf)
                    graphs[str(rank)]=dict(file=name,bytes=len(buf),crc=checksum(buf),vertices=nv,edges=ne)
    totals={}
    for p in parts:
        n=p['n']
        for d,c in enumerate(p['counts'],3 if n==6 else p['m']):
            if d>=minimum:
                t=totals.setdefault(str(n),{})
                t[str(d)]=t.get(str(d),0)+c
    if not partial and '6' in totals:
        stats=(work/'stats').read_text().splitlines()[1:]
        actual={str(d):v for d,_,v,_ in [map(int,s.split()) for s in stats] if d>=minimum}
        assert actual==totals['6'] and totals['6']['51']==3
    meta={'format':'vislab.atlas/1','minimum':minimum,'complete':not partial,'parts':parts,'graphs':graphs,'totals':totals}
    # One small, readable index per *exact* distance. Different distances
    # refer to the same packed components instead of copying their graphs.
    levels={}
    for n,h in totals.items():
        for d,number in h.items():
            first=1
            blocks=[]
            for p in parts:
                if p['n']!=int(n) or p['m']<int(d):continue
                if int(n)<6 and p['m']!=int(d):continue
                count=p['counts'][int(d)-3 if int(n)==6 else 0]
                # Inclusive, 1-based interval. Its length is the number of
                # boards in this layer, including all ties within a component.
                blocks.append([first,first+count-1,p['file']])
                first+=count
            assert first==number+1
            obj=dict(format='vislab.layer/1', n=int(n), moves=int(d), total=number, blocks=blocks)
            name=f'poziom-{n}-{int(d):02d}.json'
            data=(json.dumps(obj,ensure_ascii=True,separators=(',',':'))+'\n').encode()
            (folder/name).write_bytes(data)
            levels[f'{n}-{d}']=dict(file=name,bytes=len(data),crc=checksum(data))
    meta['levels']=levels
    (folder/'manifest.json').write_text(json.dumps(meta,ensure_ascii=True,separators=(',',':'))+'\n',encoding='utf-8')
    print('Parts',len(parts),'Precomputed graphs',len(graphs),'Bytes',sum(p.stat().st_size for p in folder.iterdir() if p.is_file()))
    for n,t in totals.items():print(n+'x'+n, sum(t.values()),'boards. Max',max(map(int,t)))
    return meta

if __name__=='__main__':
    make_manifest(sys.argv[1], sys.argv[2], *map(int,sys.argv[3:]))
