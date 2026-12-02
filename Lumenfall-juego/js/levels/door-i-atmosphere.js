import { DOOR_I, FOOT_OFFSET, solidColumns } from './modular-terrain.js';

const ART = 'assets/textures/door-i/';
const TORCHES = [-23, -11, 1, 13, 24];

export function buildDoorIAtmosphere(THREE, scene, { laneZ, fireUrl, loader }) {
    const group = new THREE.Group();
    group.name = 'door-i-atmosphere';
    const resources = new Set();
    const own = resource => (resources.add(resource), resource);
    const texture = (url, repeat = false) => {
        const map = own(loader.load(url));
        map.encoding = THREE.sRGBEncoding;
        if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
        return map;
    };
    const masonry = texture(ART + 'masonry.webp', true);
    const tread = texture(ART + 'tread.webp', true);
    const stone = own(new THREE.MeshStandardMaterial({ map: masonry, color: 0x858990, roughness: .78 }));
    const plane = (width, height, material, x, y, z) => {
        const mesh = new THREE.Mesh(own(new THREE.PlaneGeometry(width, height)), material);
        mesh.position.set(x, y, z);
        group.add(mesh);
        return mesh;
    };
    const scenery = own(new THREE.MeshBasicMaterial({ map: texture(ART + 'arches.webp'), color: 0x89929e }));
    const backdrop = plane(86, 48.375, scenery, 0, 14.5, laneZ - 13);
    const iron = own(new THREE.MeshStandardMaterial({
        map: texture(ART + 'chain.webp'), alphaTest: .48, side: THREE.DoubleSide, roughness: .58
    }));
    const chains = [-20, -8, 9, 20].map((x, i) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, 12 + i % 2, laneZ - 3);
        group.add(pivot);
        const chain = plane(1.5, 5.3, iron, 0, -2.65, 0);
        pivot.add(chain);
        return pivot;
    });

    // Decorative bevelled stones overlap the front of the physics mesh.
    // Their crests stay below the corresponding walkable surface.
    const stones = [];
    const grass = [];
    let seed = 917;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (const column of solidColumns()) {
        const width = column.x1 - column.x0;
        const count = Math.max(1, Math.round(width / 1.15));
        const pitch = width / count;
        const y = column.y - FOOT_OFFSET;
        for (let i = 0; i < count; i++) {
            const x = column.x0 + (i + .5) * pitch;
            stones.push([x, y - .25 - random() * .13, laneZ + 1.81, pitch * (.47 + random() * .08), .22, .16 + random() * .1]);
            if (random() < .26) {
                for (let j = 0; j < 4; j++) {
                    grass.push([x + (random() - .5) * .32, y + .02, laneZ + 1.65 + random() * .15, .06, .13 + random() * .19, 1]);
                }
            }
        }
    }
    // Limit walls line the same bounds used by movement.
    for (const x of [DOOR_I.minX, DOOR_I.maxX]) {
        for (let row = 0; row < 11; row++) {
            for (let depth = 0; depth < 5; depth++) {
                stones.push([
                    x + Math.sign(x) * (.3 + random() * .45), -2.5 + row * 1.24,
                    laneZ - 5 + depth * 1.42, .72 + random() * .36, .62 + random() * .09, .78
                ]);
            }
        }
    }
    const dummy = new THREE.Object3D();
    const instances = (geometry, material, entries, rotation) => {
        const mesh = new THREE.InstancedMesh(own(geometry), material, entries.length);
        entries.forEach(([x, y, z, sx, sy, sz], i) => {
            dummy.position.set(x, y, z);
            dummy.scale.set(sx, sy, sz);
            dummy.rotation.set(0, rotation * (random() - .5), rotation * (random() - .5));
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            const shade = .72 + random() * .28;
            mesh.setColorAt(i, new THREE.Color(shade, shade, shade));
        });
        // r128 computes bounds from the source geometry rather than the instances.
        mesh.frustumCulled = false;
        group.add(mesh);
    };
    const outline = new THREE.Shape();
    outline.moveTo(-.84, -1); outline.lineTo(.74, -1); outline.lineTo(1, -.55);
    outline.lineTo(.93, .56); outline.lineTo(.68, .94); outline.lineTo(-.72, .82);
    outline.lineTo(-1, .41); outline.lineTo(-.98, -.62); outline.closePath();
    const rockGeometry = new THREE.ExtrudeGeometry(outline, {
        depth: 1.55, bevelEnabled: true, bevelThickness: .17, bevelSize: .15, bevelSegments: 1, steps: 1
    });
    rockGeometry.translate(0, 0, -.78);
    instances(rockGeometry, stone, stones, .28);
    const blade = new THREE.BufferGeometry();
    blade.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .47, 1, .16], 3));
    blade.computeVertexNormals();
    instances(blade, own(new THREE.MeshStandardMaterial({
        color: 0x53633d, roughness: 1, side: THREE.DoubleSide
    })), grass, .9);

    const water = own(new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 }, fire: { value: 0 } },
        vertexShader: `
            varying vec2 waterUv;
            void main() {
                waterUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            uniform float time;
            uniform float fire;
            varying vec2 waterUv;
            void main() {
                vec2 uv = waterUv;
                float wave = sin(uv.x * 119.0 + uv.y * 24.0 - time * 2.1);
                wave += sin(uv.x * 217.0 - uv.y * 35.0 + time * 1.4);
                vec3 color = mix(vec3(.022,.049,.052), vec3(.087,.19,.20), .22 + .13 * wave);
                vec2 cell = vec2(uv.x * 62.0, uv.y);
                float id = floor(cell.x);
                float phase = fract(time * (.27 + .07 * mod(id, 4.0)) + sin(id * 7.1));
                float radius = .065 + .02 * sin(id);
                float ring = 1.0 - smoothstep(.018, .04, abs(length(vec2((fract(cell.x) - .5) * 1.8, uv.y - phase)) - radius));
                color += vec3(.18,.31,.33) * ring * (1.0 - phase) * step(.74, fract(sin(id * 13.7) * 431.4));
                color += vec3(.10,.25,.29) * fire * pow(.5 + .5 * sin(uv.x * 124.0 + time), 8.0);
                gl_FragColor = vec4(color, 1.0);
            }`
    }));
    const channel = plane(61, 2.1, water, 0, -2.36, laneZ + 3.2);
    channel.rotation.x = -0.73;

    const frames = Array.from({ length: 8 }, (_, i) => texture(ART + 'bat-' + i + '.webp'));
    const batMaterial = own(new THREE.SpriteMaterial({
        map: frames[0], color: 0xa9adb5, alphaTest: .38, depthWrite: false
    }));
    const bat = new THREE.Sprite(batMaterial);
    group.add(bat);

    const fireMap = texture(fireUrl);
    fireMap.repeat.set(1 / 8, .5);
    const flameMaterial = own(new THREE.SpriteMaterial({
        map: fireMap, color: 0x459cff, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    const flames = TORCHES.map((x, i) => {
        const sprite = new THREE.Sprite(flameMaterial);
        const y = [5.3, 3.7, 2.4, 3, 6.2][i];
        sprite.position.set(x, y, laneZ - 1.8);
        sprite.scale.setScalar(2.15);
        group.add(sprite);
        return sprite;
    });
    // Two lights are reused for the nearest flames. They illuminate the real
    // terrain and chain materials without rebuilding shadow maps each frame.
    const lights = [0, 1].map(() => {
        const light = new THREE.PointLight(0x5caaff, 0, 12, 2);
        group.add(light);
        return light;
    });
    const flameStates = new Float32Array(flames.length);
    let time = 0;
    scene.add(group);

    return {
        maps: { topMap: tread, sideMap: masonry },
        update(dt, cameraX) {
            time += dt;
            backdrop.position.x = cameraX * .24;
            chains.forEach((chain, i) => { chain.rotation.z = Math.sin(time * .77 + i) * .035; });
            const phase = time * .26;
            const near = .5 + .5 * Math.sin(phase * .41);
            bat.position.set(Math.sin(phase) * 32, 7.3 + Math.sin(time * 2) * .55, laneZ - 8 + near * 4.2);
            bat.scale.setScalar(1.1 + near * .7);
            batMaterial.map = frames[Math.floor(time * 12) % frames.length];

            const frame = Math.floor(time * 20) % 16;
            fireMap.offset.set((frame % 8) / 8, frame < 8 ? .5 : 0);
            flames.forEach((flame, i) => {
                const cycle = (time + i * 3.13) % 19;
                const ignition = Math.max(0, Math.min(1, cycle, 17.5 - cycle));
                const power = ignition * (1.95 + .32 * Math.sin(time * 17 + i) + .23 * Math.sin(time * 31));
                flameStates[i] = power;
                flame.visible = power > .01;
                flame.scale.set(2.05 * ignition, (1.75 + power * .24) * ignition, 1);
            });
            let first = -1, second = -1;
            TORCHES.forEach((x, i) => {
                if (first < 0 || Math.abs(x - cameraX) < Math.abs(TORCHES[first] - cameraX)) {
                    second = first;
                    first = i;
                } else if (second < 0 || Math.abs(x - cameraX) < Math.abs(TORCHES[second] - cameraX)) {
                    second = i;
                }
            });
            const nearest = [first, second];
            lights.forEach((light, i) => {
                const index = nearest[i];
                light.position.copy(flames[index].position);
                light.position.y -= .18;
                light.intensity = flameStates[index] * 1.65;
            });
            water.uniforms.time.value = time;
            water.uniforms.fire.value = flameStates[first] * .44;
        },
        dispose() {
            scene.remove(group);
            resources.forEach(resource => resource.dispose());
        }
    };
}
