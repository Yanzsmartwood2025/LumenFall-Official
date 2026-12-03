import { DOOR_I_ROUTE } from './door-i-map.js';

// Door I: reusable 2.5D terrain, collision and visual construction.
// Coordinates are world units; y represents the existing character foot pivot.
export const FOOT_OFFSET=.8;
export const DOOR_I_FRONT_DEPTH=.72;
export const JOZIEL_WALL_RADIUS=1.12;
export const DOOR_I_GATE_X=-20.5;
export const DOOR_I_GATE_DEPTH=-3.7;
const EPS=.0001,MAX_STEP=.55;
const FOUNDATION_Y = -3.2;
export const DOOR_I=Object.freeze({
  "entryX": -24,
  "minX": -28,
  "maxX": DOOR_I_ROUTE.end,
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
    },
    { id: 'ravine-stairs', x0: 30, x1: DOOR_I_ROUTE.bridgeStart, y0: 8.5, y1: 4.5, steps: 8 },
    { id: 'wooden-bridge', x0: DOOR_I_ROUTE.bridgeStart, x1: DOOR_I_ROUTE.bridgeEnd, y0: 4.5, y1: 4.5 },
    { id: 'ravine-bottom', x0: DOOR_I_ROUTE.bridgeEnd, x1: DOOR_I_ROUTE.terraceStart, y0: 2.4, y1: 2.4 },
    { id: 'forest-ledge', x0: DOOR_I_ROUTE.terraceStart, x1: 63, y0: 4.9, y1: 4.9 },
    { id: 'forest-stairs', x0: 63, x1: 70, y0: 4.9, y1: 7.4, steps: 5 },
    { id: 'forest-overlook', x0: 70, x1: 74.5, y0: 7.4, y1: 7.4 },
    { id: 'lower-iron-landing', x0: 74.5, x1: 77, y0: 6.4, y1: 6.4 },
    { id: 'lever-platform', x0: 77, x1: 80.3, y0: 8.4, y1: 8.4 },
    { id: 'lower-stone-passage', x0: 80.3, x1: 83.1, y0: 6.5, y1: 6.5 },
    { id: 'wood-door-landing', x0: 83.1, x1: DOOR_I_ROUTE.end + 2, y0: 9.4, y1: 9.4 }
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
 const treads=[...layout.ground,...layout.upper].flatMap(s=>Array.from({length:s.steps||1},(_,i)=>{const n=s.steps||1,a=s.x0+(s.x1-s.x0)*i/n,b=s.x0+(s.x1-s.x0)*(i+1)/n;return {x0:a,x1:b,y:heightOn(s,(a+b)/2),id:s.id,baseY:s.baseY};}));
 const edges=[...new Set(treads.flatMap(s=>[s.x0,s.x1]))].sort((a,b)=>a-b);
 return edges.slice(0,-1).map((a,i)=>{const b=edges[i+1],x=(a+b)/2;const hits=treads.filter(t=>x>=t.x0&&x<t.x1).sort((a,b)=>b.y-a.y);return hits.length?{x0:a,x1:b,y:hits[0].y,id:hits[0].id,baseY:hits[0].baseY}:null;}).filter(Boolean);
}
const columnsByLayout = new WeakMap();
function columnsFor(layout) {
  if (!columnsByLayout.has(layout)) columnsByLayout.set(layout, solidColumns(layout));
  return columnsByLayout.get(layout);
}
function columnAt(x,layout=DOOR_I){const cs=columnsFor(layout);return cs.find((s,i)=>x>=s.x0&&(x<s.x1||i===cs.length-1&&x<=s.x1))||null;}
export function groundAt(x,layout=DOOR_I){return columnAt(x,layout)?.y??null;}
// Ceiling y is expressed in the same world coordinates as the foot pivot.
export function hasHeadroom(layout, x, feetY, height, radius, previousX = x) {
  const left = Math.min(x, previousX) - radius;
  const right = Math.max(x, previousX) + radius;
  return !layout?.ceilings?.some(ceiling => right > ceiling.x0 && left < ceiling.x1
    && feetY < ceiling.y && feetY + height > ceiling.y);
}
export function resolveFeet({oldX,oldY,x,y,grounded,velocityY,radius=.65},layout=DOOR_I){
 const cols=columnsFor(layout);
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
// Trace against the same solid profile that supports the character. The
// returned fraction is also used to place the impact sprite at first contact.
export function traceDoorITerrain(x, y, endX, endY, radius = 0, layout = DOOR_I) {
  const dx = endX - x;
  const dy = endY - y;
  const left = layout.minX + radius;
  const right = layout.maxX - radius;
  let first = Infinity;
  if (x < left || x > right) return 0;
  if (dx < 0 && endX <= left) first = (left - x) / dx;
  if (dx > 0 && endX >= right) first = (right - x) / dx;

  for (const column of columnsFor(layout)) {
    const minX = column.x0 - radius;
    const maxX = column.x1 + radius;
    const minY = (['wooden-bridge', 'lift-deck'].includes(column.id) ? column.y - FOOT_OFFSET - .35 : column.baseY ?? FOUNDATION_Y) - radius;
    const maxY = column.y - FOOT_OFFSET + radius;
    if (Math.min(x, endX) > maxX || Math.max(x, endX) < minX
      || Math.min(y, endY) > maxY || Math.max(y, endY) < minY) continue;
    const enterX = dx ? ((dx > 0 ? minX : maxX) - x) / dx : -Infinity;
    const exitX = dx ? ((dx > 0 ? maxX : minX) - x) / dx : Infinity;
    const enterY = dy ? ((dy > 0 ? minY : maxY) - y) / dy : -Infinity;
    const exitY = dy ? ((dy > 0 ? maxY : minY) - y) / dy : Infinity;
    const entry = Math.max(0, enterX, enterY);
    if (entry <= Math.min(1, exitX, exitY)) first = Math.min(first, entry);
  }
  return first === Infinity ? null : first;
}

export function buildTerrain(THREE, scene, {topMap,topNormalMap,sideMap, laneZ=2, layout=DOOR_I, sheen=true}={}) {
  const group=new THREE.Group(); group.name='door-i-modular-terrain';
  const owned=[];
  const top=new THREE.MeshStandardMaterial({map:topMap||null,normalMap:topNormalMap||null,normalScale:new THREE.Vector2(.58,.58),color:0xe4ded5,roughness:.75,metalness:.04});
  const side=new THREE.MeshStandardMaterial({map:sideMap||null,color:0xa2a6ac,roughness:.86,metalness:0});
  // No environment capture, transmission, mirrors or real-time reflection pass.
  // A thin specular overlay approximates damp stone under the existing lights.
  const coat=new THREE.MeshPhongMaterial({color:0x85939e,specular:0xffffff,shininess:45,
    transparent:true,opacity:.022,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  owned.push(top,side,coat);
  const batches=[{p:[],n:[],uv:[]},{p:[],n:[],uv:[]},{p:[],n:[],uv:[]}];
  const front=laneZ+DOOR_I_FRONT_DEPTH;
  const back=laneZ-4;
  const foundation=FOUNDATION_Y;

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

  function rockColumn(x0,x1,topY,raised,index,baseY=foundation){
    const width=x1-x0;
    const lip=front-.02+Math.sin(index*2.4)*.14;
    const zInset=raised?.53:.34;
    const grain=(n)=>Math.sin(index*7.43+n*3.71);
    const profile=[
      [x0,topY-.11,lip-.64],
      ...Array.from({length:8},(_,i)=>{
        const ratio=(i+1)/9;
        const corner=Math.pow(Math.abs(ratio*2-1),4)*.43;
        return [x0+width*ratio,topY-.035-Math.abs(grain(i+1))*.12,
          lip-corner+grain(i+2)*.135];
      }),
      [x1,topY-.09,lip-.54],
      [x1-width*.056,topY-.13,lip*.71+back*.29],
      [x1,topY,lip*.56+back*.44],
      [x1-width*.066,topY-.095,lip*.31+back*.69],
      [x1-width*.036,topY-.15,back+.42],
      [x1-width*.18,topY-.04,back+.11+grain(11)*.10],
      [x0+width*.48,topY-.08,back+grain(13)*.12],
      [x0+width*.13,topY-.05,back+.13+grain(14)*.12],
      [x0+width*.06,topY-.125,back+.36],
      [x0,topY-.06,lip*.31+back*.69],
      [x0,topY,lip*.52+back*.48],
      [x0+width*.065,topY-.14,lip*.72+back*.28]
    ];
    // Recessed stone is visible inside the chipped seams between slabs.
    const insetY=topY-.215;
    surface(batches[1],[
      [x0,insetY,lip-.44], [x1,insetY,lip-.44],
      [x1,insetY,back+.32], [x0,insetY,back+.32]
    ],0,2);
    const crown=[(x0+x1)/2,topY,(lip+back)/2];
    for(let i=0;i<profile.length;i++){
      const cap=[crown,profile[i],profile[(i+1)%profile.length]];
      surface(batches[0],cap,0,2);
      if(sheen) surface(batches[2],cap.map(([x,y,z])=>[x,y+.018,z]),0,2);
    }
    const bevel=profile.map(([x,y,z],i)=>[
      x+(width/2+x0-x)*(.035+.026*grain(i+12)),
      y-.17-Math.abs(grain(i+8))*.19,
      z+(i<=9 ? -.12-.077*grain(i+19) : .035*grain(i+19))
    ]);
    const core=profile.map(([x,y,z],i)=>[
      x+(width/2+x0-x)*(raised?.19:.07),
      baseY,
      z+(i<=9 ? -zInset-(i%3)*.09 : .08)
    ]);
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length;
      const axis=(i>=9&&i<=12)||i>=15 ? 2 : 0;
      surface(batches[1],[bevel[i],bevel[j],profile[j],profile[i]],axis,1);
      surface(batches[1],[core[i],core[j],bevel[j],bevel[i]],axis,1);
    }
  }

  const spans=[];
  const upperIds=new Set(layout.upper.map(section=>section.id));
  solidColumns(layout).forEach((column,index)=>{
    if (column.id === 'wooden-bridge' || column.id === 'lift-deck') return;
    const starts=batches.map(batch=>batch.p.length/3);
    const width=column.x1-column.x0;
    const count=Math.ceil(width/4.7);
    for(let slice=0;slice<count;slice++){
      const x0=column.x0+width*slice/count;
      const x1=column.x0+width*(slice+1)/count;
      rockColumn(x0,x1,column.y-FOOT_OFFSET,upperIds.has(column.id),index+slice,column.baseY);
    }
    spans.push({x0:column.x0,x1:column.x1,starts,ends:batches.map(batch=>batch.p.length/3)});
  });
  // The only extra visible passes are these two opaque batches and one coat.
  const meshes=[];
  [top,side,coat].forEach((mat,i)=>{
    const a=batches[i]; if(!a.p.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(a.uv,2));
    g.computeBoundingSphere(); owned.push(g);
    const mesh=new THREE.Mesh(g,mat);mesh.name=['stone-tops','stone-sides','wet-coat'][i];
    mesh.receiveShadow=i!==2; mesh.castShadow=false;
    meshes.push({mesh,index:i});
    group.add(mesh);
  });
  scene.add(group);
  return {
    group,
    update(left, right) {
      const first=spans.find(span=>span.x1>=left);
      let last;
      for(let i=spans.length-1;i>=0;i--){
        if(spans[i].x0<=right){last=spans[i];break;}
      }
      for(const {mesh,index} of meshes){
        const count=first&&last ? last.ends[index]-first.starts[index] : 0;
        mesh.visible=count>0;
        if(count>0) mesh.geometry.setDrawRange(first.starts[index],count);
      }
    },
    dispose(){scene.remove(group);owned.forEach(r=>r.dispose());}
  };
}
