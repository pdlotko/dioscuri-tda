// Sliding cars | Complete reversible 6x6 graph, one component at a time.
// Build with g++ -std=c++17 -O3 -march=native -fopenmp census6.cpp -o census6
// Run OMP_NUM_THREADS=4 ./census6 0 999999 EXISTING_EMPTY_DIRECTORY
// Job IDs are in [begin, end). The end index is capped at the job count.
// Writes raw, jobs and stats for pack6. See CAR_GENERATOR.md for their layout.
// A slide covers any positive number of free cells along one vehicle's axis.
#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <memory>
#include <random>
#include <string>
#include <utility>
#include <vector>
#include <omp.h>
#ifdef __BMI2__
#include <immintrin.h>
#endif
using namespace std;
using U=uint64_t;
using I=uint32_t;
constexpr U cell(int i){return U(1)<<i;}
constexpr U all=cell(36)-1, hcols=all/63*31, cols=all/63;
// Horizontal starts occupy bits 0..29 (five per row), vertical starts
// bits 30..59 (six per row). The red car is the rightmost horizontal
// vehicle of row 2. At the exit its starting bit is 2*5+4.
constexpr U goal=cell(14);
// Drop the last column of each row. A horizontal car needs at least two
// cells, so its left end can only occupy one of the first five columns.
inline U compressH(U x){
#ifdef __BMI2__
 return _pext_u64(x,hcols);
#else
 U a=0; for(int i=0;i<6;i++)a|=((x>>(6*i))&31)<<(5*i);return a;
#endif
}
// key is injective within one component: the order and lengths of cars
// in each lane are invariant. longs identifies all length-three vehicles.
// Comparing keys across different components would be invalid.
struct Board { U key,longs,occ; };
// XOR delta with the start mask and flip with the occupied-cell mask.
// extra contains only the newly occupied cells and must be free. Destinations
// are checked in increasing order of travel, so a car cannot jump a blocker.
struct Slide { U delta, flip, extra; };
Slide rays[4][60][5];
U leftMask,rightMask,truckMask;
struct P { U bit,mask;bool lng;int prev; };
vector<P> starts[36];
void init(){
 for(int v:{0,1})for(int l:{2,3})for(int i=0;i<36;i++){
  int x=v?i/6:i%6, s=v?6:1, k=v?30+i:i/6*5+i%6;
  if(x+l>6)continue;
  U mask=0; for(int a=0;a<l;a++)mask|=cell(i+s*a);
  starts[i].push_back({cell(k),mask,l==3,x?i-s:-1});
  if(l==3&&x+3<6)truckMask|=cell(k);
  if(x)leftMask|=cell(k);
  if(l==2&&x+2<6)rightMask|=cell(k);
  for(int dir:{-1,1}){
   auto line=rays[2*(l-2)+(dir>0)][k];
   for(int a=1; x+dir*a>=0&&x+l+dir*a<=6;a++){
    U next=dir==1?mask<<(s*a):mask>>(s*a);
    line[a-1]={cell(k)^cell(k+s*dir*a),mask^next,next&~mask};
   }
  }
 }
}
// Reuse a thread's hash table between searches. A slot counts as filled
// only in the current search (stamp == time). Collisions compare full keys.
struct Slot{U key;I stamp,idx;};
struct Result{int d; Board b; I size;};
static constexpr int limit=1<<20;
struct Solver {
 unique_ptr<Slot[]> slots;
 unique_ptr<Board[]> nodes;
 unique_ptr<I[]> edges,offset,dist,q;
 I time=0;
 uint64_t visits=0;
 Solver():slots(new Slot[2*limit]()),nodes(new Board[limit]),edges(new I[limit*32]),offset(new I[limit+1]),dist(new I[limit]),q(new I[limit]){}
 template<int B> inline I addr(U key) {return (key*11400714819323198485ull)>>(64-B);}
 // Return the maximum distance, one farthest board and the component size.
 // d == -1 rejects a non-minimal goal. d == -2 requests a larger table.
 // A successful call also leaves all per-vertex distances available in dist.
 template<int B> Result solve(Board root){
  constexpr I M=1<<B;
  I count=1,E=0,Q=0;
  ++time; nodes[0]=root;
  slots[addr<B>(root.key)]={root.key,time,0};
  for(I i=0;i<count;i++){
   if(E>limit*32u-100)abort();
   visits++; Board b=nodes[i];
   // Masks l, r and r3 identify vehicles able to move at least one cell
   // left/up, right/down by a short car, or right/down by a long car.
   U free=all^b.occ;
   U l=((compressH(free<<1)|(free<<36))&leftMask)&b.key;
   // Vertical candidates must not bleed into the horizontal part.
   U r=(((compressH(free>>2))|((free>>12)<<30))&rightMask)&(b.key&~b.longs);
   U r3=(((compressH(free>>3))|((free>>18)<<30))&truckMask)&b.longs;
   bool win=b.key&goal;
   offset[i]=E;
   // Keep all goal vertices and continue exploring beyond them. Stopping
   // here would omit valid edges in the reversible move graph.
   if(win){dist[i]=0;q[Q++]=i;}else dist[i]=~0u;
   for(int dir=0;dir<=1;dir++){
    U movable=dir?r|r3:l;
    while(movable){
     int k=__builtin_ctzll(movable);
     movable&=movable-1;
     bool lng=b.longs&cell(k);
     Slide* it=rays[dir+2*lng][k];
     do{
      U key=b.key^it->delta;
      // Exactly one winning board has the smallest key in this component.
      // Abort other seeds as soon as any smaller winning key is reachable.
      if((key&goal)&&key<root.key)return {-1,{},0};
      I h=addr<B>(key);
      while(slots[h].stamp==time&&slots[h].key!=key)h=(h+1)&(M-1);
      if(slots[h].stamp!=time){
       if(count>=min(M*3/4,I(limit)))return {-2,{},0};
       slots[h]={key,time,count};
       nodes[count++]={key,b.longs^(lng?it->delta:0),b.occ^it->flip};
      }
      edges[E++]=slots[h].idx;
      ++it;
     }while(it->extra&&!(it->extra&b.occ));
    }
   }
  }
  offset[count]=E;
  if(E>=limit*32u)abort();
  // Multi-source BFS from every goal, not just the first one reached.
  for(I k=0;k<Q;k++){
   I i=q[k];for(I t=offset[i];t<offset[i+1];t++){
    I j=edges[t]; if(dist[j]==~0u){dist[j]=dist[i]+1;q[Q++]=j;}
   }
  }
  if(Q!=count)abort();
  // BFS pops vertices by nondecreasing distance. A tied maximum is safe
  // because the output also records the full size of each distance layer.
  I last=q[Q-1];
  return {int(dist[last]),nodes[last],count};
 }
 // Cache-friendly tables for small components. A failed capacity check
 // restarts with a larger table, never truncating a completed component.
 Result run(Board b){
  auto r=solve<11>(b);
  if(r.d==-2)r=solve<15>(b);
  if(r.d==-2)r=solve<18>(b);
  if(r.d==-2)r=solve<21>(b);
  if(r.d==-2)abort();return r;
 }
};
vector<pair<int,Board>> jobs;
// Scan cells in row order. A smallest winning key cannot admit a slide
// left or up by a non-red vehicle. The cell just before each candidate
// start was already considered, so that constraint can be checked now.
template<class F> void visit(int i,Board b,F& emit,int end=36){
 while(i<end&&(b.occ&cell(i)))i++;
 if(i==end){emit(i,b);return;}
 visit(i+1,b,emit,end);
 for(auto &p:starts[i]){
  if((b.occ&p.mask)||(p.prev>=0&&!(b.occ&cell(p.prev))))continue;
  visit(i+1,{b.key|p.bit,b.longs|(p.lng?p.bit:0),b.occ|p.mask},emit,end);
 }
}
// For each d, track three different statistics. components counts graphs
// with maximum d, states counts individual vertices at distance d, and
// sizes counts all vertices of components whose maximum equals d.
struct Stats{
 U components[64]{},states[64]{},sizes[64]{},candidates=0,visits=0,maxSize=0;
 void add(Stats const &s){candidates+=s.candidates;visits+=s.visits;maxSize=max(maxSize,s.maxSize);
 for(int i=0;i<64;i++){components[i]+=s.components[i];states[i]+=s.states[i];sizes[i]+=s.sizes[i];}}
 void save(string name){
 ofstream out(name);
 out<<candidates<<" "<<visits<<" "<<maxSize<<"\n";
 for(int i=0;i<64;i++)if(components[i]||states[i])out<<i<<" "<<components[i]<<" "<<states[i]<<" "<<sizes[i]<<"\n";
 }
};
int main(int argc,char**argv){
 init();
 double start=omp_get_wtime();
 auto add=[](int i,Board b){jobs.push_back({i,b});};
 // The red car covers row-major cells 16 and 17. Prefixes through the first
 // three rows partition the search into independent jobs for OpenMP.
 visit(0,{goal,0,3ul<<16},add,18);
 mt19937 gen(888);
 shuffle(jobs.begin(),jobs.end(),gen);
 int N=jobs.size(),a=argc>1?atoi(argv[1]):0,z=argc>2?min(N,atoi(argv[2])):N;
 cerr<<"total jobs "<<N<<" begin "<<a<<" end "<<z<<endl;
 string folder=argc>3?argv[3]:".";
 Stats allstats;
 int done=0;
 #pragma omp parallel
 {
 Solver solver;
 vector<I> outbuf;
 #pragma omp for schedule(dynamic,1)
 for(int idx=a;idx<z;idx++){
  auto [i,b]=jobs[idx]; Stats st;outbuf.clear();
  auto go=[&](int,Board x){
    st.candidates++;
    Result r=solver.run(x);if(r.d<0)return;
    if(r.d>=64)abort();
    st.components[r.d]++;st.sizes[r.d]+=r.size;
    st.maxSize=max(st.maxSize,U(r.size));
    // Store one record per qualifying component. The low 60 bits of each
    // word are masks. The high nibbles hold the low and high halves of M.
    // Append M-2 counts for distances 3..M as native 32-bit words. Job
    // offsets are measured in these words. Keep intermediate files local.
    if(r.d>=3){
     U u=r.b.key|(U(r.d&15)<<60),v=r.b.longs|(U(r.d>>4)<<60);
     outbuf.push_back(I(u));outbuf.push_back(I(u>>32));
     outbuf.push_back(I(v));outbuf.push_back(I(v>>32));
     size_t o=outbuf.size();
     outbuf.resize(o+r.d-2);
     for(I j=0;j<r.size;j++){
      I d=solver.dist[j];st.states[d]++;
      if(d>=3)outbuf[o+d-3]++;
     }
    }else for(I j=0;j<r.size;j++)st.states[solver.dist[j]]++;
  };
  visit(i,b,go);
  st.visits=solver.visits;solver.visits=0;
  // The disk order of jobs need not be stable. pack6 sorts by injective
  // global rank, giving deterministic public ordinals across thread counts.
  #pragma omp critical
  {
   static ofstream of(folder+"/raw",ios::binary);
   // jobs and raw use the same completion order. An empty job still has
   // a row in jobs. stats records all distances, including 0, 1 and 2.
   static ofstream finished(folder+"/jobs");finished<<idx<<" "<<outbuf.size()<<"\n";
   of.write((char*)outbuf.data(),outbuf.size()*4);
   allstats.add(st);
   ++done;
   if(done%100==0||done==z-a){
    double t=omp_get_wtime()-start;
    cerr<<done<<"/"<<(z-a)<<" candidates "<<allstats.candidates<<" visits "<<allstats.visits<<" max "<<allstats.maxSize<<" time "<<t<<" projected "<<t*(z-a)/done<<"s"<<endl;
    of.flush(); finished.flush(); if(!of||!finished)abort(); allstats.save(folder+"/stats");
   }
  }
 }
 }
}
