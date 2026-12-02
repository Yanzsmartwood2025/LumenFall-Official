// Door I: reusable 2.5D terrain, collision and visual construction.
// Coordinates are world units; y represents the existing character foot pivot.
export const FOOT_OFFSET = 0.8;
export const DOOR_I = Object.freeze({
  entryX: -24, minX: -28, maxX: 28,
  ground: [
    {id:'entry',x0:-30,x1:-18,y0:4,y1:4},
    {id:'descent',x0:-18,x1:-6,y0:4,y1:.8,steps:8},
    {id:'arena',x0:-6,x1:16,y0:.8,y1:.8},
    {id:'ascent',x0:16,x1:26,y0:.8,y1:4,steps:8},
    {id:'end',x0:26,x1:30,y0:4,y1:4}
  ],
  upper: [
    {id:'ledge-a',x0:-3,x1:5,y0:4.2,y1:4.2},
    {id:'ledge-b',x0:8,x1:15,y0:6.1,y1:6.1},
    {id:'upper-stairs',x0:15,x1:23,y0:6.1,y1:8.5,steps:6},
    {id:'upper-landing',x0:23,x1:30,y0:8.5,y1:8.5}
  ]
});
const EPS = .0001;
export function heightOn(s,x) {
  const t=Math.max(0,Math.min(1,(x-s.x0)/(s.x1-s.x0)));
  return s.y0+(s.y1-s.y0)*t;
}
export function groundAt(x, layout=DOOR_I) {
  const s=layout.ground.find(v=>x>=v.x0-EPS && x<=v.x1+EPS);
  return s ? heightOn(s,x) : null;
}
export function resolveFeet({oldX,oldY,x,y,grounded,velocityY},layout=DOOR_I) {
  const all=[...layout.ground,...layout.upper];
  if(grounded && velocityY<=0) {
    // Stay attached to the same surface / adjoining slope. Never snap upward
    // onto an unrelated elevated platform.
    const previous=all.find(s=>oldX>=s.x0-EPS && oldX<=s.x1+EPS &&
      Math.abs(heightOn(s,oldX)-oldY)<.06);
    if(previous) {
      const next=all.filter(s=>x>=s.x0-EPS && x<=s.x1+EPS &&
        (s===previous || Math.abs(heightOn(s,x)-oldY)<.30))
        .sort((a,b)=>Math.abs(heightOn(a,x)-oldY)-Math.abs(heightOn(b,x)-oldY))[0];
      if(next) return {y:heightOn(next,x),landed:true};
    }
  }
  // One-way platforms: only catch descending feet crossing their surface.
  if(velocityY<=0) {
    const hits=all.filter(s=>x>=s.x0-EPS && x<=s.x1+EPS)
      .map(s=>heightOn(s,x)).filter(h=>oldY>=h-EPS && y<=h+EPS);
    if(hits.length) return {y:Math.max(...hits),landed:true};
  }
  return {y,landed:false};
}
export function buildTerrain(THREE, scene, {topMap,sideMap, laneZ=2, layout=DOOR_I, sheen=true}={}) {
  const group=new THREE.Group(); group.name='door-i-modular-terrain';
  const owned=[];
  const top=new THREE.MeshStandardMaterial({map:topMap||null,color:0x777b80,roughness:.63,metalness:.04});
  const side=new THREE.MeshStandardMaterial({map:sideMap||null,color:0x55585c,roughness:.88,metalness:0});
  // No environment capture, transmission, mirrors or real-time reflection pass.
  // A thin specular overlay approximates damp stone under the existing lights.
  const coat=new THREE.MeshPhongMaterial({color:0x85939e,specular:0xffffff,shininess:45,
    transparent:true,opacity:.12,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  owned.push(top,side,coat);
  const batches=[{p:[],n:[],uv:[]},{p:[],n:[],uv:[]},{p:[],n:[],uv:[]}];
  function quad(batch,a,b,c,d,normal,u=1,v=1) {
    const vertices=[a,b,c,a,c,d], uv=[[0,0],[u,0],[u,v],[0,0],[u,v],[0,v]];
    for(let i=0;i<6;i++){batch.p.push(...vertices[i]);batch.n.push(...normal);batch.uv.push(...uv[i]);}
  }
  const z0=laneZ-4,z1=laneZ+1.8;
  function block(x0,x1,y,depth,zBack=z0,zFront=z1,coatTop=true) {
    const bottom=y-depth,w=x1-x0,d=zFront-zBack;
    quad(batches[0],[x0,y,zFront],[x1,y,zFront],[x1,y,zBack],[x0,y,zBack],[0,1,0],w/4,d/4);
    if(sheen&&coatTop) quad(batches[2],[x0,y+.018,zFront],[x1,y+.018,zFront],[x1,y+.018,zBack],[x0,y+.018,zBack],[0,1,0]);
    quad(batches[1],[x0,bottom,zFront],[x1,bottom,zFront],[x1,y,zFront],[x0,y,zFront],[0,0,1],w/4,depth/4);
    quad(batches[1],[x1,bottom,zBack],[x0,bottom,zBack],[x0,y,zBack],[x1,y,zBack],[0,0,-1],w/4,depth/4);
    quad(batches[1],[x0,bottom,zBack],[x0,bottom,zFront],[x0,y,zFront],[x0,y,zBack],[-1,0,0],d/4,depth/4);
    quad(batches[1],[x1,bottom,zFront],[x1,bottom,zBack],[x1,y,zBack],[x1,y,zFront],[1,0,0],d/4,depth/4);
    quad(batches[1],[x0,bottom,zBack],[x1,bottom,zBack],[x1,bottom,zFront],[x0,bottom,zFront],[0,-1,0],w/4,d/4);
  }
  function surface(s,depth){
    const count=s.steps||1;
    for(let i=0;i<count;i++){
      const a=s.x0+(s.x1-s.x0)*i/count,b=s.x0+(s.x1-s.x0)*(i+1)/count;
      // Smooth walkable ramp and small visual treads share the same layout.
      const y=heightOn(s,(a+b)/2)-FOOT_OFFSET;
      block(a,b,y,depth);
    }
  }
  layout.ground.forEach(s=>surface(s,2.1));
  layout.upper.forEach(s=>surface(s,.9));
  // Supports are decoration behind the character lane, not extra colliders.
  block(-.4,1.1,3.4-FOOT_OFFSET,2.7,laneZ-4.5,laneZ-1.8,false);
  block(11,12.5,5.3-FOOT_OFFSET,4.5,laneZ-4.5,laneZ-1.8,false);
  block(26,27.5,7.7-FOOT_OFFSET,4.0,laneZ-4.5,laneZ-1.8,false);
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
