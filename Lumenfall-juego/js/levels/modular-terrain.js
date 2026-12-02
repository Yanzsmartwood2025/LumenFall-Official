// Door I: reusable 2.5D terrain, collision and visual construction.
// Coordinates are world units; y represents the existing character foot pivot.
export const FOOT_OFFSET=.8;
export const DOOR_I_FRONT_DEPTH=.72;
export const JOZIEL_WALL_RADIUS=1.12;
export const DOOR_I_GATE_X=-20.5;
export const DOOR_I_GATE_DEPTH=-3.7;
const EPS=.0001,MAX_STEP=.55;
export const DOOR_I=Object.freeze({
  "entryX": -24,
  "minX": -28,
  "maxX": 28,
  "ground": [
    {
      "id": "entry",
      "x0": -30,
      "x1": -18,
      "y0": 4,
      "y1": 4
    },
    {
      "id": "descent",
      "x0": -18,
      "x1": -6,
      "y0": 4,
      "y1": 0.8,
      "steps": 6
    },
    {
      "id": "arena",
      "x0": -6,
      "x1": 16,
      "y0": 0.8,
      "y1": 0.8
    },
    {
      "id": "ascent",
      "x0": 16,
      "x1": 26,
      "y0": 0.8,
      "y1": 4,
      "steps": 6
    },
    {
      "id": "end",
      "x0": 26,
      "x1": 30,
      "y0": 4,
      "y1": 4
    }
  ],
  "upper": [
    {
      "id": "ledge-a",
      "x0": 6,
      "x1": 12,
      "y0": 4.2,
      "y1": 4.2
    },
    {
      "id": "ledge-b",
      "x0": 15,
      "x1": 21,
      "y0": 6.1,
      "y1": 6.1
    },
    {
      "id": "upper-stairs",
      "x0": 21,
      "x1": 26,
      "y0": 6.1,
      "y1": 8.5,
      "steps": 6
    },
    {
      "id": "upper-landing",
      "x0": 26,
      "x1": 30,
      "y0": 8.5,
      "y1": 8.5
    }
  ]
});
export function heightOn(s,x){const t=Math.max(0,Math.min(1,(x-s.x0)/(s.x1-s.x0)));return s.y0+(s.y1-s.y0)*t;}
export function solidColumns(layout=DOOR_I){
 const treads=[...layout.ground,...layout.upper].flatMap(s=>Array.from({length:s.steps||1},(_,i)=>{const n=s.steps||1,a=s.x0+(s.x1-s.x0)*i/n,b=s.x0+(s.x1-s.x0)*(i+1)/n;return {x0:a,x1:b,y:heightOn(s,(a+b)/2),id:s.id};}));
 const edges=[...new Set(treads.flatMap(s=>[s.x0,s.x1]))].sort((a,b)=>a-b);
 return edges.slice(0,-1).map((a,i)=>{const b=edges[i+1],x=(a+b)/2;const hits=treads.filter(t=>x>=t.x0&&x<t.x1).sort((a,b)=>b.y-a.y);return hits.length?{x0:a,x1:b,y:hits[0].y,id:hits[0].id}:null;}).filter(Boolean);
}
const COLUMNS=solidColumns();
function columnAt(x,layout=DOOR_I){const cs=layout===DOOR_I?COLUMNS:solidColumns(layout);return cs.find((s,i)=>x>=s.x0&&(x<s.x1||i===cs.length-1&&x<=s.x1))||null;}
export function groundAt(x,layout=DOOR_I){return columnAt(x,layout)?.y??null;}
export function resolveFeet({oldX,oldY,x,y,grounded,velocityY,radius=.65},layout=DOOR_I){
 const cols=layout===DOOR_I?COLUMNS:solidColumns(layout);
 x=Math.max(layout.minX+radius,Math.min(layout.maxX-radius,x));
 const prev=groundAt(oldX,layout);
 const direction=Math.sign(x-oldX);let blocked=false;
 // Solid columns extend down to the common foundation. A step can only be
 // climbed from an adjacent surface; high faces require a real jump.
 if(direction){
  const ordered=direction>0?cols:[...cols].reverse();
  for(const col of ordered){
   const face=direction>0?col.x0:col.x1;
   const boundary=face-direction*radius;
   const crossed=direction>0?oldX<face&&x>boundary:oldX>face&&x<boundary;
   if(!crossed)continue;
   const adjacent=groundAt(face-direction*.001,layout);
   const riser=col.y-(adjacent??prev??col.y);
   const walkable=grounded&&riser<=MAX_STEP&&Math.abs(oldY-(adjacent??oldY))<=MAX_STEP+EPS;
   if(!walkable&&riser>MAX_STEP&&y<col.y-EPS){x=boundary;blocked=true;break;}
  }
 }
 let h=groundAt(x,layout);
 if(h===null)return {x,y,landed:false,blocked};
 if(grounded&&velocityY<=0&&prev!==null&&Math.abs(h-prev)<=MAX_STEP+EPS)return {x,y:h,landed:true,blocked};
 if(velocityY<=0&&oldY>=h-EPS&&y<=h+EPS)return {x,y:h,landed:true,blocked};
 // Guard against penetration caused by a frame spike or an invalid spawn.
 if(y<h-EPS&&oldY<h-EPS){
  if(prev!==null&&oldY>=prev-EPS){x=oldX;h=prev;blocked=true;return {x,y:Math.max(y,h),landed:y<=h,blocked};}
  return {x,y:h,landed:true,blocked};
 }
 return {x,y,landed:false,blocked};
}
export function buildTerrain(THREE, scene, {topMap,sideMap, laneZ=2, layout=DOOR_I, sheen=true}={}) {
  const group=new THREE.Group(); group.name='door-i-modular-terrain';
  const owned=[];
  const top=new THREE.MeshStandardMaterial({map:topMap||null,color:0xb2b9bd,roughness:.76,metalness:.04});
  const side=new THREE.MeshStandardMaterial({map:sideMap||null,color:0xa2a6ac,roughness:.86,metalness:0});
  // No environment capture, transmission, mirrors or real-time reflection pass.
  // A thin specular overlay approximates damp stone under the existing lights.
  const coat=new THREE.MeshPhongMaterial({color:0x85939e,specular:0xffffff,shininess:45,
    transparent:true,opacity:.055,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  owned.push(top,side,coat);
  const batches=[{p:[],n:[],uv:[]},{p:[],n:[],uv:[]},{p:[],n:[],uv:[]}];
  function quad(batch,a,b,c,d,normal,u=1,v=1) {
    const vertices=[a,b,c,a,c,d], uv=[[0,0],[u,0],[u,v],[0,0],[u,v],[0,v]];
    for(let i=0;i<6;i++){batch.p.push(...vertices[i]);batch.n.push(...normal);batch.uv.push(...uv[i]);}
  }
  const z0=laneZ-4,z1=laneZ+DOOR_I_FRONT_DEPTH-.16;
  function block(x0,x1,y,depth,zBack=z0,zFront=z1,coatTop=true) {
    const bottom=y-depth,w=x1-x0,d=zFront-zBack;
    quad(batches[0],[x0,y,zFront],[x1,y,zFront],[x1,y,zBack],[x0,y,zBack],[0,1,0],w/3,d/3);
    if(sheen&&coatTop) quad(batches[2],[x0,y+.018,zFront],[x1,y+.018,zFront],[x1,y+.018,zBack],[x0,y+.018,zBack],[0,1,0]);
    quad(batches[1],[x0,bottom,zFront],[x1,bottom,zFront],[x1,y,zFront],[x0,y,zFront],[0,0,1],w/3,depth/3);
    quad(batches[1],[x1,bottom,zBack],[x0,bottom,zBack],[x0,y,zBack],[x1,y,zBack],[0,0,-1],w/3,depth/3);
    quad(batches[1],[x0,bottom,zBack],[x0,bottom,zFront],[x0,y,zFront],[x0,y,zBack],[-1,0,0],d/3,depth/3);
    quad(batches[1],[x1,bottom,zFront],[x1,bottom,zBack],[x1,y,zBack],[x1,y,zFront],[1,0,0],d/3,depth/3);
    quad(batches[1],[x0,bottom,zBack],[x1,bottom,zBack],[x1,bottom,zFront],[x0,bottom,zFront],[0,-1,0],w/3,d/3);
  }
  // Same columns feed collision and render. Every tread and raised platform
  // has a continuous solid masonry body down to the foundation.
  const foundation=-3.2;
  solidColumns(layout).forEach(c=>{
    const topY=c.y-FOOT_OFFSET;
    block(c.x0,c.x1,topY,topY-foundation);
  });
  // The only extra visible passes are these two opaque batches and one coat.
  [top,side,coat].forEach((mat,i)=>{
    const a=batches[i]; if(!a.p.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(a.uv,2));
    g.computeBoundingSphere(); owned.push(g);
    const mesh=new THREE.Mesh(g,mat);mesh.name=['stone-tops','stone-sides','wet-coat'][i];
    mesh.receiveShadow=i!==2; mesh.castShadow=false;
    group.add(mesh);
  });
  scene.add(group);
  return {group,dispose(){scene.remove(group);owned.forEach(r=>r.dispose());}};
}
