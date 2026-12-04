export const map=[
'###############',
'#.....#.......#',
'#.###.#.#####.#',
'#...#...#.....#',
'###.###.#.###.#',
'#.....#...#...#',
'#.###.###.#.#.#',
'#...#.....#.#.#',
'#.#.#####.#.#.#',
'#.#.......#...#',
'#.#####.#####.#',
'#.............#',
'#.#############',
'###############'];
export const S=3.45;
export const open=(i,j)=>map[j]?.[i]==='.';
export const id=(i,j)=>j*15+i;
export const node=(p)=>id(Math.round(p.x/S),Math.round(p.z/S));
export const point=n=>({x:(n%15)*S,z:Math.floor(n/15)*S});
export const cells=map.flatMap((row,j)=>[...row].flatMap((v,i)=>v==='.'?[id(i,j)]:[]));
export const near=n=>[n-15,n+1,n+15,n-1].filter(m=>open(m%15,Math.floor(m/15)));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const edge=(a,b)=>Math.min(a,b)*256+Math.max(a,b);
export const doors=new Map();
export function route(a,b,acoustic=false){
 if(a===b)return [a];const q=[a],cost=new Map([[a,0]]),prev=new Map();
 while(q.length){q.sort((x,y)=>cost.get(y)-cost.get(x));const n=q.pop();if(n===b)break;
 for(const m of near(n)){const door=doors.get(edge(n,m)),v=cost.get(n)+1+(door&&door.angle<.85?(acoustic?2.3:.45):0);
 if(!cost.has(m)||v<cost.get(m)){cost.set(m,v);prev.set(m,n);if(!q.includes(m))q.push(m)}}}
 if(!prev.has(b))return [];const r=[b];while(r[0]!==a)r.unshift(prev.get(r[0]));return r
}
export const zone=n=>{const x=n%15,z=Math.floor(n/15);return z>=10?'Garden passage':x>=10?'Filter gallery':x<=5?'Shower block':'Boiler room'};
export function clear(a,b){
 const len=distance(a,b),steps=Math.ceil(len/.28);let last=node(a);
 for(let i=1;i<=steps;i++){const t=i/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,n=node({x,z});const door=doors.get(edge(last,n));if(!open(Math.round(x/S),Math.round(z/S))||(door&&(door.angle<1||Math.abs(door.across?x-door.x:z-door.z)>.83)))return false;last=n}return true}
export function acoustics(src,ear){
 const direct=distance(src,ear);
 if(clear(ear,src))return {d:direct,loss:0,from:src};
 const path=route(node(ear),node(src),true);if(path.length<2)return {d:direct+12,loss:2,from:src};
 let loss=.35;for(let i=1;i<path.length;i++)if((doors.get(edge(path[i-1],path[i]))?.angle??2)<1)loss+=1.2;
 const first=point(path[1]),last=point(path.at(-2));
 return {d:Math.max(direct,path.length===2?direct:distance(ear,first)+(path.length-3)*S+distance(last,src))+loss*2.5,loss,from:first}
}
export function sharedWall(a,b){
 const n=node(a),m=node(b),dx=m%15-n%15,dz=Math.floor(m/15)-Math.floor(n/15);
 if(!cells.includes(n)||!cells.includes(m)||!(Math.abs(dx)===2&&dz===0||Math.abs(dz)===2&&dx===0))return false;
 return !cells.includes((n+m)/2)
}
