// Sliding cars | Exhaustive enumeration of the 3x3, 4x4 and 5x5 boards.
// Build with g++ -std=c++17 -O3 catalogue_small.cpp -o catalogue_small
// Run ./catalogue_small DATA_DIRECTORY MINIMUM   (default minimum 3)
// Each cars-N-DD.bin lists every board whose shortest solution takes DD
// slides. Each record is a 1-based position rank (uint32, little-endian).
// Rank counts all layouts in the model, including losses and solved boards.
// See CAR_GENERATOR.md for the two numbering schemes and validation checks.
// Peak RAM is about 200 MiB. Only the standard library is needed.
#include <algorithm>
#include <array>
#include <cassert>
#include <cstdint>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;
namespace fs = std::filesystem;
using Key = uint64_t;
// occ is a row-major bit mask. cars[0] always holds the red car.
// Other array entries are internal placement indices, not public ranks.
struct Board {int occ, len; unsigned char cars[14]; Key key;};
struct Placement {int cells; bool horizontal; Key code; vector<int> rays[2];};
int n,m,goal,red;
vector<Placement> pl;
vector<int> byFirst[25];

// Base-5 digits 1..4 mark ordinary starting cells H2, V2, H3, V3.
// The additional most significant digit is the target column plus one.
// This injective working key is only used for the search, not on disk.
void setup(int N){
    assert(N>=3 && N<=5);
    n=N; m=n*n; pl.clear();
    for(auto &x:byFirst)x.clear();
    Key p[26];p[0]=1;for(int i=1;i<=m;i++)p[i]=5*p[i-1];
    // This order defines the rank traversal, H2, V2, H3, V3, then red.
    // The browser uses a different order for the bits of a feature vector.
    for(int t=1;t<=5;t++) {
        int length=t==5?2:(t<=2?2:3),vert=t==2||t==4,step=vert?n:1;
        if(t==5)red=pl.size();
        for(int i=0;i<m;i++) {
            if(t==5 && i/n!=2)continue;
            int x=vert?i/n:i%n;
            if(x+length>n)continue;
            int cells=0;
            for(int j=0;j<length;j++)cells|=1<<(i+j*step);
            int k=pl.size();
            if(t!=5)byFirst[i].push_back(k); else goal=k;
            // rays list successive destinations along an axis. The first
            // collision invalidates all later destinations on that ray.
            Placement a{cells,!vert,t==5?(i%n+1)*p[m]:t*p[i],{}};
            for(int j=1;j<=x;j++)a.rays[0].push_back(k-j*step);
            for(int j=1;x+length+j<=n;j++)a.rays[1].push_back(k+j*step);
            pl.push_back(a);
        }
    }
}

// Hash by complete key, never by a fingerprint. Board count < 2^24.
int bits;
vector<Key> table;
vector<int> id;
int findSlot(Key k) {
    unsigned h=(k*11400714819323198485ull)>>(64-bits);
    while(table[h] && table[h]!=k) h=(h+1)&((1<<bits)-1);
    return h;
}
vector<Board> states;
vector<int> offsets,links,q,d;
int total,comps,goals,largest;
array<int,100> hist,written;

// Traverse a complete component of the undirected slide graph. No edges are
// discarded at goals. During traversal, id stores local vertex indices.
// Since components are disjoint, we can later reuse id to store distances.
void flood(Board seed){
    ++goals;
    // Several goals can belong to one component. The first goal explores it.
    int slot=findSlot(seed.key); if(table[slot])return;
    states.clear();offsets.clear();links.clear();q.clear();
    states.push_back(seed);table[slot]=seed.key;id[slot]=0;
    for(int i=0;i<int(states.size());i++) {
        Board b=states[i];
        if(b.cars[0]==goal)q.push_back(i);
        offsets.push_back(links.size());
        for(int j=0;j<b.len;j++){
            int old=b.cars[j]; auto &p=pl[old];
            // Remove this car from the test mask. Short moves can overlap
            // part of the car's original footprint.
            int occ=b.occ^p.cells;
            for(auto &ray:p.rays)for(int z:ray){
                auto &next=pl[z];
                if(occ&next.cells)break;
                Key k=b.key-p.code+next.code;
                int at=findSlot(k);
                if(!table[at]) {
                    table[at]=k; id[at]=states.size();
                    Board c=b;c.cars[j]=z;c.key=k;c.occ=occ|next.cells;
                    states.push_back(c);
                }
                links.push_back(id[at]);
            }
        }
    }
    int size=states.size();
    // CSR adjacency for i occupies links[offsets[i] .. offsets[i+1]).
    offsets.push_back(links.size()); d.assign(size,-1);
    // Multi-source BFS gives minimum slide count to any goal in this component.
    for(int i:q)d[i]=0;
    for(int h=0;h<int(q.size());h++) {
        int i=q[h];
        for(int p=offsets[i];p<offsets[i+1];p++){
            int j=links[p]; if(d[j]>=0)continue;
            d[j]=d[i]+1;q.push_back(j);
        }
    }
    assert(q.size()==states.size());
    ++comps;total+=size;largest=max(largest,size);
    for(int i:q) {
        hist.at(d[i])++;
        id[findSlot(states[i].key)]=d[i];
    }
}

array<ofstream,100> out;
uint32_t rankNumber;
int minMoves;

// First enumerate every goal and start a search from each new component.
// Then visit non-winning boards exactly in position order, including all
// unsolvable ones for correct numbering. Write ranks of qualifying boards.
void enumerate(int i,Board b){
    if(i==m){
        if(b.cars[0]==goal){flood(b);return;}
        // Increment before filtering so rank still inverts Positions.unrank.
        ++rankNumber;
        int slot=findSlot(b.key);
        if(!table[slot])return; // unsolvable
        int moves=id[slot];
        if(moves<minMoves)return;
        for(int shift=0;shift<32;shift+=8)out[moves].put(char((rankNumber>>shift)&255));
        written[moves]++;
        return;
    }
    enumerate(i+1,b); // empty cell or already occupied
    if(b.occ&(1<<i))return;
    for(int j:byFirst[i]){
        if(b.occ&pl[j].cells)continue;
        // A horizontal vehicle to the right of red could never be passed.
        if(i/n==2 && pl[j].horizontal && i%n>b.cars[0]-red)continue;
        Board c=b;c.cars[c.len++]=j;c.occ|=pl[j].cells;c.key+=pl[j].code;
        enumerate(i+1,c);
    }
}
Board start(int p){return {pl[p].cells,1,{(unsigned char)p},pl[p].code};}

int main(int argc,char**argv){
    fs::path directory=argc>1?argv[1]:"data";
    minMoves=argc>2?stoi(argv[2]):3;
    if(minMoves<1||minMoves>99)throw invalid_argument("Minimum moves must be 1..99");
    fs::create_directories(directory);
    for(int N:{3,4,5}) {
        setup(N);
        bits=N==5?24:N==4?15:8;
        table.assign(1<<bits,0); id.assign(1<<bits,0);
        hist.fill(0);written.fill(0);
        total=comps=goals=largest=0;
        // Goal column is the last block of global ranks. Traversing it
        // first finds all winning components without changing any start ID.
        enumerate(0,start(goal));
        assert(hist[0]==goals);
        for(int j=minMoves;j<100;j++)if(hist[j]){
            char name[32];snprintf(name,sizeof(name),"cars-%d-%02d.bin",n,j);
            out[j].exceptions(ios::failbit|ios::badbit);
            out[j].open(directory/name,ios::binary|ios::trunc);
        }
        rankNumber=0;
        for(int p=red;p<goal;p++)enumerate(0,start(p));
        cout<<n<<"x"<<n<<"  legal="<<(rankNumber+goals)<<"  solvable="<<total<<"  components="<<comps<<"  goals="<<goals<<"  largest="<<largest<<'\n';
        for(int j=0;j<100;j++)if(hist[j]){
            if(j>=minMoves){
                out[j].close();
                if(written[j]!=hist[j])throw runtime_error("Wrong output count");
            }
            cout<<"  "<<j<<" moves  "<<hist[j]<<" boards\n";
        }
    }
}
