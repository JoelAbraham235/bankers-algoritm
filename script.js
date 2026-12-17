const $=s=>document.querySelector(s),L=j=>String.fromCharCode(65+j);
const EX1={A:[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]],M:[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]],V:[3,3,2]};
const EX2={A:[[1,0],[0,1],[1,1]],M:[[2,2],[2,2],[2,2]],V:[0,0]};
let n,m,A,M,V,sim=null,tm=null;
const need=i=>M[i].map((x,j)=>x-A[i][j]);
const fmt=v=>"("+v.join(", ")+")";
const le=(a,b)=>a.every((x,j)=>x<=b[j]);
const z=()=>Array(m).fill(0);

function lg(t,c){const li=document.createElement("li");li.className=c||"";li.textContent=t;const u=$("#log");u.prepend(li);while(u.children.length>60)u.lastChild.remove()}
function load(e,name){n=e.A.length;m=e.A[0].length;A=e.A.map(r=>[...r]);M=e.M.map(r=>[...r]);V=[...e.V];lg("Loaded "+name+".");render()}

function render(){
  stop();sim=null;$("#np").value=n;$("#nr").value=m;
  const hd=k=>Array.from({length:m},(_,j)=>`<th class="${j==0&&k?"g":""}">${L(j)}</th>`).join("");
  let h=`<table><thead><tr><th rowspan="2">Process</th><th colspan="${m}" class="g">Allocation</th><th colspan="${m}" class="g">Max</th><th colspan="${m}" class="g">Need</th><th rowspan="2" class="g">Status</th></tr><tr>${hd(1)}${hd(1)}${hd(1)}</tr></thead><tbody>`;
  for(let i=0;i<n;i++){
    h+=`<tr id="r${i}"><td class="id">P${i}</td>`;
    for(const k of["A","M"])for(let j=0;j<m;j++)h+=`<td class="${j==0?"g":""}"><input type="number" min="0" aria-label="${k=="A"?"Allocation":"Max"} P${i} ${L(j)}" data-k="${k}" data-i="${i}" data-j="${j}" value="${(k=="A"?A:M)[i][j]}"></td>`;
    for(let j=0;j<m;j++)h+=`<td class="${j==0?"g":""}" id="n${i}_${j}"></td>`;
    h+=`<td class="st g" id="s${i}">—</td></tr>`;
  }
  $("#tbl").innerHTML=h+"</tbody></table>";
  let a=`<b>Available</b>`;
  for(let j=0;j<m;j++)a+=`<label for="av${j}">${L(j)}</label><input id="av${j}" type="number" min="0" data-v="${j}" value="${V[j]}">`;
  a+=`<span class="mut" id="tot"></span>`;$("#avail").innerHTML=a;
  let r=`<label for="rp">Process</label><select id="rp">${Array.from({length:n},(_,i)=>`<option value="${i}">P${i}</option>`).join("")}</select>`;
  for(let j=0;j<m;j++)r+=`<label for="q${j}">${L(j)}</label><input class="rq" id="q${j}" type="number" min="0" value="0">`;
  r+=`<button id="go" class="pri">Send request</button>`;$("#req").innerHTML=r;
  $("#go").onclick=request;$("#rres").innerHTML="";
  refresh();
}

function refresh(){
  let bad="";
  for(let i=0;i<n;i++){const nd=need(i);
    for(let j=0;j<m;j++){$("#n"+i+"_"+j).textContent=nd[j];if(nd[j]<0&&!bad)bad=`Allocation exceeds Max for P${i} on resource ${L(j)}. Fix this before simulating.`}}
  $("#warn").textContent=bad;
  const t=Array.from({length:m},(_,j)=>V[j]+A.reduce((s,r)=>s+r[j],0));
  $("#tot").textContent="Total instances: "+t.map((x,j)=>L(j)+"="+x).join(", ");
  rows();showSim();
}
function rows(){
  for(let i=0;i<n;i++){const r=$("#r"+i),s=$("#s"+i);
    r.className=sim&&sim.cur===i?(sim.curOk?"cur":"cfail"):sim&&sim.fin[i]?"done":sim&&sim.over?"stuck":"";
    s.textContent=!sim?"—":sim.fin[i]?"Finished":sim.over?"Stuck":"Waiting"}
}
function showSim(){
  const s=sim,e=$("#sim");
  if(!s){e.innerHTML=`<p class="mut">Press Step to run one iteration, or Auto-run to animate the whole check.</p>`;return}
  e.innerHTML=`<div class="vec"><b>Work</b>${s.work.map((x,j)=>`<span class="chip">${L(j)}=${x}</span>`).join("")}</div>
  <div class="vec"><b>Finish</b>${s.fin.map((f,i)=>`<span class="chip ${f?"ok":""}">P${i}: ${f?"true":"false"}</span>`).join("")}</div>
  <div class="vec"><b>Safe sequence</b><span>${s.seq.length?s.seq.map(i=>"P"+i).join(" → "):"none yet"}</span></div>
  <div class="msg ${s.over?(s.safe?"good":"bad"):""}">${s.msg}</div>`;
}
function ok(){if($("#warn").textContent){return false}return true}
function newSim(){return{work:[...V],fin:Array(n).fill(false),seq:[],cur:-1,curOk:false,ptr:0,fails:0,over:false,safe:false,msg:"Work starts as Available "+fmt(V)+". All Finish flags are false. Each Step checks the next unfinished process."}}
function step(){
  if(!ok())return;
  if(!sim||sim.over){sim=newSim();lg("Safety check started with Work = "+fmt(V)+".")}
  const s=sim;let i=s.ptr;
  while(s.fin[i])i=(i+1)%n;
  const nd=need(i);s.cur=i;s.ptr=(i+1)%n;
  if(le(nd,s.work)){
    const before=[...s.work];s.work=s.work.map((w,j)=>w+A[i][j]);s.fin[i]=true;s.seq.push(i);s.curOk=true;s.fails=0;
    s.msg=`Checking P${i}: Need ${fmt(nd)} ≤ Work ${fmt(before)}, so P${i} can finish. It releases Allocation ${fmt(A[i])} and Work becomes ${fmt(s.work)}.`;
    lg(`P${i} can run: Need ${fmt(nd)} ≤ Work ${fmt(before)}. Work = ${fmt(s.work)}.`,"good");
    if(s.fin.every(Boolean)){s.over=true;s.safe=true;s.cur=-1;s.msg+=` Every process finished. The state is <b>safe</b> with sequence ${s.seq.map(x=>"P"+x).join(" → ")}.`;lg("Safe state. Sequence: "+s.seq.map(x=>"P"+x).join(" → "),"good")}
  }else{
    s.curOk=false;s.fails++;
    const why=nd.map((x,j)=>x>s.work[j]?`${L(j)} needs ${x} but Work has ${s.work[j]}`:null).filter(Boolean).join("; ");
    s.msg=`Checking P${i}: Need ${fmt(nd)} is not ≤ Work ${fmt(s.work)} (${why}). P${i} cannot finish yet, so it is skipped for now.`;
    lg(`P${i} cannot run: Need ${fmt(nd)} > Work ${fmt(s.work)}.`,"wait");
    const left=s.fin.filter(f=>!f).length;
    if(s.fails>=left){
      s.over=true;s.safe=false;s.cur=-1;
      const st=s.fin.map((f,k)=>f?null:"P"+k).filter(Boolean).join(", ");
      s.msg+=` Every unfinished process (${st}) has now been checked against Work ${fmt(s.work)} and none can finish. The state is <b>unsafe</b> and may deadlock.`;
      lg("Unsafe state. Stuck: "+st,"bad");
    }
  }
  rows();showSim();
}
function stop(){clearInterval(tm);tm=null;const b=$("#au");if(b)b.textContent="Auto-run"}

/* pure safety check used by the request algorithm */
function safety(work,al,nd){
  work=[...work];const f=Array(n).fill(false),seq=[];
  for(let c=0;c<n;c++){const i=f.findIndex((x,k)=>!x&&le(nd[k],work));if(i<0)break;f[i]=true;seq.push(i);work=work.map((w,j)=>w+al[i][j])}
  return{safe:seq.length==n,seq}
}
function request(){
  stop();if(!ok()){return}
  const i=+$("#rp").value,R=Array.from({length:m},(_,j)=>Math.max(0,Math.floor(+$("#q"+j).value||0))),nd=need(i);
  let c,t;const out=$("#rres");
  if(R.every(x=>x==0)){c="wait";t="Enter at least one requested instance."}
  else if(!le(R,nd)){c="bad";t=`Denied: P${i} asked for ${fmt(R)} but its remaining Need is only ${fmt(nd)}. It exceeded its declared maximum claim.`;lg(`P${i} request ${fmt(R)} denied (exceeds Need).`,"bad")}
  else if(!le(R,V)){c="wait";t=`P${i} must wait: Request ${fmt(R)} is more than Available ${fmt(V)}.`;lg(`P${i} request ${fmt(R)} waits (not enough Available).`,"wait")}
  else{
    const V2=V.map((v,j)=>v-R[j]),A2=A.map((r,k)=>k==i?r.map((x,j)=>x+R[j]):[...r]),N2=M.map((r,k)=>r.map((x,j)=>x-A2[k][j])),res=safety(V2,A2,N2);
    if(res.safe){V=V2;A=A2;c="good";t=`Granted: after allocating ${fmt(R)} to P${i} the state is still safe (sequence ${res.seq.map(x=>"P"+x).join(" → ")}). Available is now ${fmt(V)}.`;lg(`P${i} request ${fmt(R)} granted.`,"good");render();$("#rres").innerHTML=`<div class="msg ${c}">${t}</div>`;$("#rp").value=i;return}
    c="bad";t=`Not granted: resources are available, but allocating ${fmt(R)} to P${i} would leave an unsafe state. P${i} must wait and the request is rolled back.`;lg(`P${i} request ${fmt(R)} rolled back (unsafe).`,"bad")
  }
  out.innerHTML=`<div class="msg ${c}">${t}</div>`;
}
function random(){
  m=Math.min(5,Math.max(1,+$("#nr").value||3));n=Math.min(8,Math.max(1,+$("#np").value||5));
  const T=Array.from({length:m},()=>5+Math.floor(Math.random()*6)),left=[...T];
  M=[];A=[];
  for(let i=0;i<n;i++){
    const mx=T.map(t=>Math.floor(Math.random()*(t+1))),al=mx.map((x,j)=>{const a=Math.min(left[j],Math.floor(Math.random()*(x+1)*.7));left[j]-=a;return a});
    M.push(mx);A.push(al)}
  V=left;lg("Generated a random state.");render();
}
function resize(){
  const nn=Math.min(8,Math.max(1,+$("#np").value||n)),mm=Math.min(5,Math.max(1,+$("#nr").value||m));
  const fit=(X)=>Array.from({length:nn},(_,i)=>Array.from({length:mm},(_,j)=>(X[i]&&X[i][j])||0));
  A=fit(A);M=fit(M);V=Array.from({length:mm},(_,j)=>V[j]||0);n=nn;m=mm;lg(`Resized to ${n} processes and ${m} resource types.`);render();
}

$("#tbl").addEventListener("input",e=>{const t=e.target;if(!t.dataset.k)return;
  (t.dataset.k=="A"?A:M)[t.dataset.i][t.dataset.j]=Math.max(0,Math.floor(+t.value||0));stop();sim=null;refresh()});
$("#avail").addEventListener("input",e=>{const t=e.target;if(t.dataset.v==null)return;V[t.dataset.v]=Math.max(0,Math.floor(+t.value||0));stop();sim=null;refresh()});
$("#st").onclick=()=>{stop();step()};
$("#au").onclick=()=>{
  if(tm){stop();return}
  if(!ok())return;
  if(!sim||sim.over){sim=null;step()}
  if(sim&&sim.over)return;
  $("#au").textContent="Pause";
  tm=setInterval(()=>{step();if(sim.over)stop()},900);
};
$("#rst").onclick=()=>{stop();sim=null;refresh();lg("Safety check reset.")};
$("#rs").onclick=resize;$("#rnd").onclick=random;
$("#ex1").onclick=()=>load(EX1,"the textbook example (5 processes, 3 resources)");
$("#ex2").onclick=()=>load(EX2,"an unsafe example (no process can finish)");
load(EX1,"the textbook example (5 processes, 3 resources)");
