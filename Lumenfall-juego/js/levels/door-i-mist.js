// Narrow world-space bands: no full-screen fog pass or video texture.
export function doorIMistVisibility(layer, view) {
    return Math.abs(layer.x - view.x) <= layer.width * .5 + view.halfWidth(layer.z) + .5;
}

const vertexShader = `
    varying vec2 vUvMist;
    void main() {
        vUvMist = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
    }`;
const fragmentShader = `
    uniform float mistTime;
    uniform float strength;
    uniform float seed;
    uniform float flash;
    uniform vec3 tint;
    varying vec2 vUvMist;
    float hash(vec2 v) {
        vec3 p = fract(vec3(v.xyx) * .1031);
        p += dot(p,p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
    }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
    }
    void main() {
        vec2 uv = vUvMist;
        vec2 p = vec2(uv.x * 10.0 - mistTime + seed, uv.y * 3.1 + seed);
        float eddy = noise(p * .65 + vec2(0.0, mistTime*.22));
        float curl = noise(vec2(p.x * 1.52, p.y + eddy * 1.4)) * .7 + eddy * .3;
        float y = uv.y - .30 - eddy * .28 - curl * .18;
        float ribbon = 1.0 - smoothstep(.02,.21 + eddy*.29,abs(y));
        float edge = smoothstep(0.0,.24,uv.x) * (1.0 - smoothstep(.77,1.0,uv.x));
        float edgeY = smoothstep(0.0,.16,uv.y) * (1.0 - smoothstep(.69,1.0,uv.y));
        float a = strength * ribbon * edge * edgeY * smoothstep(.31,.85,curl) * (.30 + .70 * smoothstep(.26,.72,eddy));
        gl_FragColor = vec4(mix(tint,vec3(.45,.58,.76),flash*.38),a * (1.0 + flash*.20));
    }`;

export function buildDoorIMist(THREE, group, own, layers, { compact = false, reduced = false } = {}) {
    const plane = own(new THREE.PlaneGeometry(1,1));
    const objects = layers.filter(layer => !compact || !layer.desktopOnly).map((layer,i) => {
        const uniforms = {
            mistTime:{value:0},strength:{value:layer.strength},seed:{value:i*8.13+2},
            flash:{value:0},tint:{value:new THREE.Color(layer.tint ?? 0x8a9db4)}
        };
        const material = own(new THREE.ShaderMaterial({
            transparent:true, depthWrite:false, uniforms, vertexShader, fragmentShader
        }));
        const mesh = new THREE.Mesh(plane,material);
        mesh.name = 'door-i-mist-' + layer.name;
        mesh.position.set(layer.x,layer.y,layer.z);
        mesh.scale.set(layer.width,layer.height,1);
        mesh.visible = false;
        group.add(mesh);
        return {layer,mesh,uniforms};
    });
    return {update(time, view, flash = 0) {
        for (const {layer,mesh,uniforms} of objects) {
            mesh.visible = doorIMistVisibility(layer,view);
            if (!mesh.visible) continue;
            uniforms.mistTime.value = reduced ? 0 : (layer.speed ?? .28) * time;
            uniforms.flash.value = reduced ? 0 : flash;
        }
    }};
}
