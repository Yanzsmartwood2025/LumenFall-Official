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
export function buildTerrain(THREE, scene, {topMap,topNormalMap,sideMap, laneZ=2, layout=DOOR_I, sheen=true}={}) {
  const group=new THREE.Group(); group.name='door-i-modular-terrain';
  const owned=[];
  const top=new THREE.MeshStandardMaterial({map:topMap||null,normalMap:topNormalMap||null,normalScale:new THREE.Vector2(.58,.58),color:0xd7d4cc,roughness:.88,metalness:.04});
  const side=new THREE.MeshStandardMaterial({map:sideMap||null,color:0xa2a6ac,roughness:.86,metalness:0});
  // No environment capture, transmission, mirrors or real-time reflection pass.
  // A thin specular overlay approximates damp stone under the existing lights.
  const coat=new THREE.MeshPhongMaterial({color:0x85939e,specular:0xffffff,shininess:45,
    transparent:true,opacity:.022,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  owned.push(top,side,coat);
  const batches=[{p:[],n:[],uv:[]},{p:[],n:[],uv:[]},{p:[],n:[],uv:[]}];
  const front=laneZ+DOOR_I_FRONT_DEPTH;
  const back=laneZ-4;
  const foundation=-3.2;

  function surface(batch, points, across, down){
    const u=points.map(p=>p[across]/3);
    const v=points.map(p=>p[down]/3);
    const origin=new THREE.Vector3(...points[0]);
    const normal=new THREE.Vector3();
    for(let i=1;i+1<points.length;i++){
      const edgeA=new THREE.Vector3(...points[i]).sub(origin);
      const edgeB=new THREE.Vector3(...points[i+1]).sub(origin);
      normal.crossVectors(edgeA,edgeB).normalize();
      for(const index of [0,i,i+1]){
        batch.p.push(...points[index]);
        batch.n.push(normal.x,normal.y,normal.z);
        batch.uv.push(u[index],v[index]);
      }
    }
  }

  function rockColumn(x0,x1,topY,raised,index){
    const width=x1-x0;
    const chamfer=Math.min(.47,width*.23);
    const lip=front-.04+Math.sin(index*2.4)*.17;
    const zInset=raised?.53:.34;
    const profile=[
      [x0,topY,lip-.62],
      [x0+chamfer,topY,lip-.11],
      [x0+width*.51,topY,lip],
      [x1-chamfer,topY,lip-.14],
      [x1,topY,lip-.59],
      [x1,topY,back+.39],
      [x1-chamfer,topY,back],
      [x0+chamfer,topY,back-.07],
      [x0,topY,back+.32]
    ];
    surface(batches[0],profile,0,2);
    if(sheen) surface(batches[2],profile.map(([x,y,z])=>[x,y+.018,z]),0,2);

    const bevel=profile.map(([x,y,z],i)=>[
      x+(i<2||i>6 ? .05 : -.04), y-.21-(i%3)*.065, z+(i<=4 ? -.12 : .025)
    ]);
    const core=profile.map(([x,y,z],i)=>[
      x+(width/2+x0-x)*(raised?.19:.07),
      foundation,
      z+(i<=4 ? -zInset-(i%3)*.14 : .08)
    ]);
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length;
      const axis=i===4||i===8 ? 2 : 0;
      surface(batches[1],[bevel[i],bevel[j],profile[j],profile[i]],axis,1);
      surface(batches[1],[core[i],core[j],bevel[j],bevel[i]],axis,1);
    }
  }

  const upperIds=new Set(layout.upper.map(section=>section.id));
  solidColumns(layout).forEach((column,index)=>{
    const width=column.x1-column.x0;
    const count=Math.ceil(width/4.7);
    for(let slice=0;slice<count;slice++){
      const x0=column.x0+width*slice/count;
      const x1=column.x0+width*(slice+1)/count;
      rockColumn(x0,x1,column.y-FOOT_OFFSET,upperIds.has(column.id),index+slice);
    }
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
