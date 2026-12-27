/* Principal components of sparse binary data. */
const PCA=(()=>{
  function diagonalize(A) {
    const d=A.length, V=Array.from({length:d},(_,i)=>{
      const r=new Float64Array(d); r[i]=1; return r;
    });
    let maximum=0;
    for (let i=0;i<d;i++) maximum=Math.max(maximum,A[i][i]);
    const threshold=maximum*8e-16;
    for (let sweep=0;sweep<70;sweep++) {
      let done=true;
      for (let a=0;a<d;a++) for (let b=a+1;b<d;b++) {
        const ab=A[a][b];
        if (Math.abs(ab)<=threshold) continue;
        done=false;
        const tau=(A[b][b]-A[a][a])/(2*ab);
        const t=(tau<0?-1:1)/(Math.abs(tau)+Math.sqrt(1+tau*tau));
        const c=1/Math.sqrt(1+t*t),s=c*t;
        A[a][a]-=t*ab; A[b][b]+=t*ab;
        A[a][b]=A[b][a]=0;
        for (let k=0;k<d;k++) {
          if (k!==a && k!==b) {
            const x=A[k][a],y=A[k][b];
            A[k][a]=A[a][k]=c*x-s*y;
            A[k][b]=A[b][k]=s*x+c*y;
          }
          const x=V[k][a],y=V[k][b];
          V[k][a]=c*x-s*y; V[k][b]=s*x+c*y;
        }
      }
      if (done) return V;
    }
    throw new Error('PCA_CONVERGENCE');
  }
  function pcaBinary(D,states) {
    const N=states.length;
    if (!N) throw new TypeError('MISSING_STATES');
    // For X in {0,1}^D, use integer co-occurrence counts, no N x D array.
    const C=Array.from({length:D},()=>new Float64Array(D));
    for (const s of states) {
      for (let k=0;k<s.length;k++) {
        const row=C[s[k]];
        for (let j=0;j<s.length;j++) row[s[j]]++;
      }
    }
    const mean=C.map((row,i)=>row[i]/N);
    const active=mean.flatMap((m,i)=>m>0&&m<1?[i]:[]);
    const total=mean.reduce((z,m)=>z+m*(1-m),0);
    const A=active.map(i=>Float64Array.from(active,j=>C[i][j]/N-mean[i]*mean[j]));
    const V=diagonalize(A), d=A.length;
    const order=A.map((row,i)=>i).sort((a,b)=>A[b][b]-A[a][a]);
    const variance=[0,0], axes=[new Array(D).fill(0),new Array(D).fill(0)];
    // Choose a deterministic orthonormal basis, including repeated eigenvalues.
    // Project the coordinate vector of largest projected norm into the eigenspace
    // and remove this direction before choosing the next one.
    if (d) {
      const tol=Math.max(1/N,A[order[0]][order[0]])*1e-11;
      for (let a=0;a<Math.min(d,2);) {
        const lambda=A[order[a]][order[a]];
        if (lambda<=tol) break;
        let b=a+1;
        while (b<d && Math.abs(A[order[b]][order[b]]-lambda)<tol) b++;
        const P=Array.from({length:d},()=>new Float64Array(d));
        for (let k=a;k<b;k++) {
          const j=order[k];
          for (let u=0;u<d;u++) for (let v=0;v<d;v++) P[u][v]+=V[u][j]*V[v][j];
        }
        for (let q=a;q<Math.min(2,b);q++) {
          let maximum=0;
          for (let i=0;i<d;i++) maximum=Math.max(maximum,P[i][i]);
          const pivot=P.findIndex((r,i)=>r[i]>maximum-1e-10);
          const norm=Math.sqrt(P.reduce((z,r)=>z+r[pivot]**2,0));
          const vector=P.map(row=>row[pivot]/norm);
          for (let i=0;i<d;i++) {
            axes[q][active[i]]=vector[i];
            for (let j=0;j<d;j++) P[i][j]-=vector[i]*vector[j];
          }
          variance[q]=Math.min(1,A[order[q]][order[q]]/total);
        }
        a=b;
      }
    }
    const [x0,y0]=axes.map(axis=>axis.reduce((z,t,j)=>z-t*mean[j],0));
    const xy=states.map(s=>{
      let x=x0,y=y0;
      for (let k=0;k<s.length;k++) { x+=axes[0][s[k]]; y+=axes[1][s[k]]; }
      return [x,y];
    });
    return {xy,variance,total,mean,axes};
  }
  return Object.freeze({pcaBinary});
})();
