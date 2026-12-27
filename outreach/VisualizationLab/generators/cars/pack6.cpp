// Sliding cars | Convert the 6x6 census to deterministic catalogue files.
// Build with g++ -std=c++17 -O3 -march=native pack6.cpp -o pack6
// Run ./pack6 WORK_DIRECTORY DATA_DIRECTORY MINIMUM   (default minimum 3)
// WORK_DIRECTORY contains raw and stats from census6 and receives parts.tsv.
// Record order is by maximum distance, then by the global rank of the seed.
// The app enumerates each requested layer from that seed in local BFS order.
// See CAR_GENERATOR.md for byte encodings and checks before publication.
#include <algorithm>
#include <array>
#include <cassert>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
#include <cstdio>
using namespace std;
using U=uint64_t;
using I=uint32_t;
namespace fs=std::filesystem;
constexpr U bit(int i){return U(1)<<i;}
struct Entry{U terminal,skip[4];};
struct Cell{I forbidden,rays[4];};
Cell cells[5][36];
// c denotes the target column. i is the next cell in row-major order.
// After consuming one cell, a vertical length-three vehicle can reserve
// cells at offsets at most 11 from the next cell. Thus occ needs 12 bits.
// The red car is handled separately by the fixed forbidden mask.
Entry tab[5][36][4096];
U beginRank[5];
U countReachableMasks(int c,int i,I occ){
 if(i==36)return 1;
 Entry &a=tab[c][i][occ];if(a.terminal)return a.terminal;
 auto z=cells[c][i];
 // Count every legal completion, including unsolvable ones. The first
 // branch places no new vehicle here. The next four are H2, V2, H3, V3.
 // skip[j] holds the number of layouts preceding the j-th branch.
 U sum=countReachableMasks(c,i+1,occ>>1);
 for(int j=0;j<4;j++){
  I x=z.rays[j];if(x==0||(x&(occ|z.forbidden)))continue;
  a.skip[j]=sum;sum+=countReachableMasks(c,i+1,(occ|x)>>1);
 }
 return a.terminal=sum;
}
void setup(){
 U accumulated=0;
 for(int c=0;c<5;c++){
  for(int i=0;i<36;i++){
   auto &z=cells[c][i];
   z.forbidden=(3u<<(12+c))>>min(i,31);
   for(int j=0;j<4;j++){
    int v=j%2,len=2+j/2,stride=v?6:1;
    if(v?i/6+len>6:i%6+len>(i/6==2?c:6))continue;
    for(int q=0;q<len;q++)z.rays[j]|=1u<<(stride*q);
   }
  }
  beginRank[c]=1+accumulated;accumulated+=countReachableMasks(c,0,0);
 }
 if(accumulated!=40148868698ull||beginRank[4]!=29873484758ull)throw runtime_error("Wrong ranking scheme");
}
// Map a non-goal seed to the same 1-based global rank as Positions.rank
// in the browser. starts and longs together identify the full layout.
// Adding skipped subtree sizes avoids a scan through 40 billion layouts.
U rankBoard(U starts,U longs){
 int row=(starts>>10)&31;if(!row)throw runtime_error("Red car missing");
 int c=31-__builtin_clz(unsigned(row));
 U red=bit(10+c);
 if((longs&red)||c>3||(longs&~starts))throw runtime_error("Invalid representative");
 starts^=red;
 U r=beginRank[c];I occ=0;
 for(int i=0;i<36;i++){
  int x=i%6;
  U hb=x<5?bit(5*(i/6)+x):0, vb=i<30?bit(30+i):0;
  U u=starts&(hb|vb);
  if(u){
   int j=(u==vb)+2*bool(longs&u);
   U delta=tab[c][i][occ].skip[j];
   if(!delta||(u&(u-1)))throw runtime_error("Inconsistent representative");
   r+=delta;occ|=cells[c][i].rays[j];starts^=u;
  }
  occ>>=1;
 }
 if(starts||occ||r>=beginRank[c+1])throw runtime_error("Rank out of range");
 return r;
}
// Unsigned LEB128 writes seven payload bits per byte, low group first.
// A set high bit signals that the integer continues in the next byte.
void put(vector<uint8_t>& s,U x){
 while(x>=128){s.push_back(128|(x&127));x>>=7;}
 s.push_back(x);
}
struct Row{U key;I offset;bool operator<(const Row& x)const{return key<x.key;}};
vector<Row> records[64];vector<I> nums;
int main(int argc,char**argv){
 if(argc<3)throw runtime_error("Usage: pack6 working_directory data_directory [minimum=3] [partial=0]");
 int minD=argc>3?stoi(argv[3]):3;
 // A partial job range is useful for tests. Never publish that output as
 // a complete catalogue. The default checks known totals from all jobs.
 bool partial=argc>4&&stoi(argv[4])==1;
 if(minD<3||minD>51)throw runtime_error("Minimum out of range");
 fs::path src=argv[1],out=argv[2];fs::create_directories(out);
 setup();
 ifstream stats(src/"stats"); U cand,visits,largest,total=0;
 if(!(stats>>cand>>visits>>largest))throw runtime_error("Stats missing");
 U hist[64]{},sizes[64]{},cc[64]{};
 int d;
 while(stats>>d){ if(d<0||d>51)throw runtime_error("Distance out of range");
  stats>>cc[d]>>hist[d]>>sizes[d];total+=hist[d];
  records[d].reserve(cc[d]);
 }
 if(!partial&&(cand!=265416998||total!=31501652578ull||hist[0]!=10275383941ull||hist[51]!=3||largest>700000))throw runtime_error("Incomplete census or unknown counts");
 ifstream input(src/"raw",ios::binary);
 if(!input)throw runtime_error("Raw census missing");
 I a[4];nums.reserve(110000000);
 while(input.read((char*)a,16)){
  // Each native record contains two 60-bit masks, an 8-bit maximum split
  // across their top nibbles, then M-2 unsigned 32-bit counts.
  int m=(a[1]>>28)|((a[3]>>28)<<4);
  if(m<3||m>51)throw runtime_error("Bad maximum");
  U starts=a[0]|(U(a[1]&0xfffffff)<<32),longs=a[2]|(U(a[3]&0xfffffff)<<32);
  I offset=nums.size();
  nums.resize(offset+m-2);input.read((char*)&nums[offset],(m-2)*4);
  if(!input)throw runtime_error("Bad histogram");
  records[m].push_back({rankBoard(starts,longs),offset});
 }
 if(!input.eof()||input.gcount())throw runtime_error("Truncated census");
 ofstream report(src/"parts.tsv");report.exceptions(ios::badbit|ios::failbit);
 U observed[64]{};
 for(int m=3;m<=51;m++){
  auto &batch=records[m];if(batch.size()!=cc[m])throw runtime_error("Wrong component count");
  sort(batch.begin(),batch.end());
  U prev=0;int part=0;I nr=0;
  vector<uint8_t> data;
  U sums[64]{};
  auto begin=[&](){
   // CAR6, maximum, first stored distance, version, reserved byte,
   // record count (uint32 LE). finish() fills in the count at byte 8.
   data={'C','A','R','6',uint8_t(m),3,1,0,0,0,0,0};
   nr=0;prev=0;fill(sums,sums+64,0);
  };
  auto finish=[&](){
   if(!nr||m<minD)return;
   for(int i=0;i<4;i++)data[8+i]=uint8_t(nr>>(8*i));
   char name[64];snprintf(name,sizeof(name),"cars-6-%02d-%03d.bin",m,++part);
   ofstream file;file.exceptions(ios::failbit|ios::badbit);file.open(out/name,ios::binary);
   file.write((char*)data.data(),data.size());file.close();
   report<<name<<'\t'<<m<<'\t'<<nr;
   for(int i=3;i<=m;i++)report<<'\t'<<sums[i];
   report<<'\n';
  };
  begin(); U last=0;
  for(auto &x:batch){
   if(x.key<=last)throw runtime_error("Duplicate representative");
   last=x.key;
   // Finish a file between records. The next part restarts deltas at
   // zero, so a client can decode one part without the preceding ones.
   if(data.size()>=256*1024){finish();begin();}
   put(data,x.key-prev);prev=x.key;nr++;
   // Every shortest path from a farthest position meets every layer.
   // Counts are positive, so each value can be stored as count minus 1.
   for(int i=3;i<=m;i++){
    I v=nums[x.offset+i-3];
    if(!v||v>largest)throw runtime_error("Empty layer");
    sums[i]+=v;observed[i]+=v;put(data,v-1);
   }
  }
  finish();
  cerr<<"M="<<m<<" components="<<batch.size()<<" parts="<<part<<"\n";
 }
 for(int j=3;j<=51;j++)if(hist[j]!=observed[j])throw runtime_error("Invalid layer total");
}
