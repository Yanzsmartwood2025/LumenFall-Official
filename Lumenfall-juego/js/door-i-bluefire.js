// World-space effects for Door I only. Character atlases and collision are not used as effect textures.
export const impactBudget = compact => compact ? 6 : 12;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
export function surfaceOrigin(contact, actor, side, halfWidth, height) {
    if (!actor) return {x:contact.x,y:contact.y,z:contact.z+.10};
    return {
        x:actor.x - Math.sign(side || 1) * halfWidth,
        y:clamp(contact.y, actor.y + .45, actor.y + height),
        z:actor.z + .17
    };
}
export const recoilTilt = (remaining, direction) => -direction * .092 * clamp(remaining / .17,0,1) ** 2;

const vert = `
varying vec2 coord;
void main(){coord=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const frag = `
varying vec2 coord;
uniform float time;
uniform float age;
uniform float power;
uniform float kind;
float n(vec2 p) {
    return sin(p.x*2.03 + cos(p.y*2.3))*.54 + sin(p.x*4.7-p.y*3.2)*.25 + cos(p.x*7.1+p.y*5.3)*.14;
}
void main(){
    vec2 uv=coord;
    vec2 p=(uv-.5)*2.0;
    float body, halo, core;
    if(kind < .5) {
        float curl=n(vec2(p.x*1.8,uv.y*4.5-time*4.6));
        float tongue=max(0.0,1.0-abs(p.x+curl*uv.y*.50)/(max(.045,.61*(1.0-uv.y))));
        float vertical=smoothstep(0.0,.10,uv.y)*(1.0-smoothstep(.34+curl*.20,.97,uv.y));
        body=pow(tongue,1.35)*vertical;
        core=pow(body,3.6)*(1.0-smoothstep(.16,.53,uv.y));
        halo=.27*exp(-4.5*dot(p,p))*vertical;
    } else {
        float burst=length(p*vec2(.84,1.22));
        float angle=atan(p.y,p.x);
        float broken=.025*sin(angle*8.0+time*6.0)+.035*sin(angle*5.0-time*8.0);
        float edge=(1.0-smoothstep(.09,.18,abs(burst-.22-age*.47+broken)))*(1.0-age);
        halo=.39*exp(-4.3*burst*burst)*(1.0-age);
        body=edge*.69+exp(-11.0*burst*burst)*pow(1.0-age,2.4);
        core=exp(-38.0*burst*burst)*pow(1.0-age,4.0);
    }
    float rim=smoothstep(0.0,.10,uv.x)*smoothstep(0.0,.10,1.0-uv.x)
             *smoothstep(0.0,.09,uv.y)*smoothstep(0.0,.12,1.0-uv.y);
    vec3 blue=mix(vec3(.08,.36,1.0),vec3(.65,.96,1.0),clamp(core*1.2,0.0,1.0));
    gl_FragColor=vec4(blue,(body*.76+halo+core*.22)*rim*power);
}
`;

export function createDoorIBlueFire(THREE, scene, {compact=false,reduced=false}={}) {
    const group=new THREE.Group();
    group.name='door-i-bluefire';
    const geometry=new THREE.PlaneGeometry(1,1);
    const plane=(name,kind)=>{
        const uniforms={time:{value:0},age:{value:0},power:{value:0},kind:{value:kind}};
        const material=new THREE.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,
            transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
        const mesh=new THREE.Mesh(geometry,material);
        mesh.name=name;mesh.renderOrder=26;mesh.visible=false;
        group.add(mesh);
        return {mesh,uniforms,elapsed:0,duration:0};
    };
    const flame=plane('bluefire-charge',0);
    const launches=[plane('bluefire-palm',0),plane('bluefire-palm',0)];
    const contacts=[plane('bluefire-contact',1),plane('bluefire-contact',1),plane('bluefire-contact',1)];
    const transients=[...launches,...contacts];
    const capacity=impactBudget(compact)*contacts.length;
    const position=new Float32Array(capacity*3);
    const alpha=new Float32Array(capacity);
    const sparksGeo=new THREE.BufferGeometry();
    sparksGeo.setAttribute('position',new THREE.BufferAttribute(position,3).setUsage(THREE.DynamicDrawUsage));
    sparksGeo.setAttribute('opacity',new THREE.BufferAttribute(alpha,1).setUsage(THREE.DynamicDrawUsage));
    const sparks=new THREE.Points(sparksGeo,new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        vertexShader:`attribute float opacity;varying float glow;
          void main(){glow=opacity;vec4 p=modelViewMatrix*vec4(position,1.);
            gl_Position=projectionMatrix*p;gl_PointSize=clamp(94.0/(-p.z),1.4,5.0);}`,
        fragmentShader:`varying float glow;void main(){float r=length(gl_PointCoord-.5);
          gl_FragColor=vec4(mix(vec3(.18,.55,1.),vec3(.86,.99,1.),1.-smoothstep(.03,.34,r)),
                           glow*(1.-smoothstep(.05,.5,r)));}`
    }));
    sparks.visible=false;sparks.frustumCulled=false;sparks.renderOrder=28;sparks.name='bluefire-sparks';
    group.add(sparks);
    const particles=Array.from({length:capacity},()=>({age:1}));
    let sparkIndex=0, contactIndex=0, launchIndex=0, time=0;
    const attach=()=>{if(group.parent!==scene) scene.add(group);};
    const start=(effect,point,duration)=>{
        attach();
        effect.elapsed=0;effect.duration=duration;
        effect.mesh.position.set(point.x,point.y,point.z);
        effect.mesh.visible=true;
    };
    return {
        charge(position,strength) {
            flame.mesh.visible=strength>.035;
            if (!flame.mesh.visible) return;
            attach();
            flame.mesh.position.set(position.x,position.y+.65,position.z-.18);
            flame.mesh.renderOrder=8;
            flame.mesh.scale.set(2.75,2.40,1);
            flame.uniforms.power.value=strength*1.07;
        },
        cast(point,angle) {
            const plume=launches[launchIndex++%launches.length];
            const forwardX=Math.cos(angle)*.29,forwardY=Math.sin(angle)*.29;
            start(plume,{x:point.x+forwardX,y:point.y+forwardY,z:point.z+.12},.19);
            plume.mesh.rotation.z=angle-Math.PI*.5;
        },
        impact(point,angle,wall=false) {
            const hit=contacts[contactIndex++%contacts.length];
            start(hit,point,wall?.20:.27);
            if(reduced) return;
            for (let i=0,n=impactBudget(compact);i<n;i++){
                const ember=particles[sparkIndex++%capacity];
                const a=angle+Math.PI+(i/(n-1)-.5)*(wall?1.84:3.35);
                const speed=1.22+((i*7)%11)*.24;
                Object.assign(ember,{x:point.x,y:point.y,z:point.z+.02,age:0,
                    life:.14+(i%5)*.038,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed+.56});
            }
        },
        update(dt) {
            time+=dt;
            flame.uniforms.time.value=reduced?0:time;
            for(const f of transients){
                if(!f.mesh.visible) continue;
                f.elapsed+=dt;
                const t=f.elapsed/f.duration;
                f.mesh.visible=t<1;
                if(!f.mesh.visible) continue;
                const burst=f.uniforms.kind.value===1;
                f.mesh.scale.set(burst?1.06+t*2.48:.84+t*1.01,burst?.94+t*2.05:1.35+t*.45,1);
                f.uniforms.time.value=reduced?0:time;
                f.uniforms.age.value=t;
                f.uniforms.power.value=burst?(reduced?.54:.85)*(1-t*.52):(1-t)*.88;
            }
            let count=0;
            for(const ember of particles){
                if(ember.age>=ember.life || !ember.life) continue;
                ember.age+=dt;
                if(ember.age>=ember.life) continue;
                const t=ember.age;
                position[count*3]=ember.x+ember.vx*t;
                position[count*3+1]=ember.y+ember.vy*t-3.5*t*t;
                position[count*3+2]=ember.z;
                alpha[count++]=.88*(1-t/ember.life);
            }
            sparks.visible=count>0;
            sparksGeo.setDrawRange(0,count);
            if(count>0){
                sparksGeo.attributes.position.needsUpdate=true;
                sparksGeo.attributes.opacity.needsUpdate=true;
            }
        },
        reset(){
            for(const f of [flame,...launches,...contacts])f.mesh.visible=false;
            for(const ember of particles)ember.age=1;
            sparks.visible=false;
            group.removeFromParent();
        }
    };
}
