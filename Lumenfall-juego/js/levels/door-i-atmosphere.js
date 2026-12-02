import { DOOR_I, DOOR_I_FRONT_DEPTH, DOOR_I_GATE_X, DOOR_I_GATE_DEPTH, FOOT_OFFSET, groundAt, solidColumns } from './modular-terrain.js';

const ART = 'assets/textures/door-i/';
const TORCHES = [-25, -16, -8, 3, 13, 23];

export function buildDoorIAtmosphere(THREE, scene, { laneZ, fireUrl, loader, onBatPass }) {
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
    const tread = texture(ART + 'paving.webp', true);
    const stone = own(new THREE.MeshStandardMaterial({ map: masonry, color: 0xb1b7bc, roughness: .78 }));
    const plane = (width, height, material, x, y, z) => {
        const mesh = new THREE.Mesh(own(new THREE.PlaneGeometry(width, height)), material);
        mesh.position.set(x, y, z);
        group.add(mesh);
        return mesh;
    };
    const scenery = own(new THREE.MeshBasicMaterial({ map: texture(ART + 'arches.webp'), color: 0xd5d9df }));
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

    const pieceMaterial = name => own(new THREE.MeshStandardMaterial({
        map: texture(ART + name + '-piece.webp'), alphaTest: .45,
        side: THREE.DoubleSide, roughness: .83
    }));
    const floorPiece = pieceMaterial('floor');
    const stairPiece = pieceMaterial('stair');
    const ledgePiece = pieceMaterial('ledge');
    const wallPiece = pieceMaterial('wall');
    const frontZ = laneZ + DOOR_I_FRONT_DEPTH;
    const facadeZ = frontZ + .17;
    const columns = solidColumns();

    // The cutouts are facade pieces in world space. The treads behind them
    // still use the terrain profile so footsteps and jumps have solid support.
    const drawnStairs = new Set();
    const sections = [...DOOR_I.ground, ...DOOR_I.upper];
    for (const { id, x0, x1, y } of columns) {
        const section = sections.find(section => section.id === id);
        if (section.steps) {
            if (drawnStairs.has(id)) continue;
            drawnStairs.add(id);
            const low = Math.min(section.y0, section.y1) - FOOT_OFFSET;
            const high = Math.max(section.y0, section.y1) - FOOT_OFFSET;
            const height = high - low + 1.1;
            const stairs = plane(section.x1 - section.x0, height, stairPiece,
                (section.x0 + section.x1) / 2, high - height / 2 + .055, facadeZ);
            if (section.y1 < section.y0) stairs.scale.x = -1;
            continue;
        }
        const raised = DOOR_I.upper.includes(section);
        const count = Math.ceil((x1 - x0) / (raised ? 6 : 4.5));
        const width = (x1 - x0) / count;
        const height = raised ? 1.55 : 1.12;
        for (let i = 0; i < count; i++) {
            plane(width + .04, height, raised ? ledgePiece : floorPiece,
                x0 + (i + .5) * width, y - FOOT_OFFSET - height / 2 + .07, facadeZ);
        }
    }

    const stones = [];
    const grass = [];
    let seed = 917;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (const column of columns) {
        const width = column.x1 - column.x0;
        const count = Math.max(1, Math.round(width / 1.15));
        const pitch = width / count;
        const y = column.y - FOOT_OFFSET;
        for (let i = 0; i < count; i++) {
            const x = column.x0 + (i + .5) * pitch;
            const edge = i === 0 || i === count - 1;
            if (edge || random() < .24) {
                for (let j = 0; j < 8; j++) {
                    grass.push([x + (random() - .5) * .65, y + .025,
                        frontZ - .59 + random() * .22, .09 + random() * .075, .25 + random() * .38, 1]);
                }
            }
        }
    }
    const wall = (width, height, depth, x, y, z) => {
        const mesh = new THREE.Mesh(own(new THREE.BoxGeometry(width, height, depth)), stone);
        const uv = mesh.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
            const face = Math.floor(i / 4);
            uv.setXY(i, uv.getX(i) * (face < 2 ? depth : width) / 2.8,
                uv.getY(i) * (face === 2 || face === 3 ? depth : height) / 2.8);
        }
        mesh.position.set(x, y, z);
        group.add(mesh);
    };
    const gateY = groundAt(DOOR_I_GATE_X) - FOOT_OFFSET;
    const gateZ = laneZ + DOOR_I_GATE_DEPTH;
    const portal = new THREE.Shape();
    portal.moveTo(-7.35, 0);
    portal.lineTo(-3.47, 0);
    portal.lineTo(-3.47, 4.35);
    portal.quadraticCurveTo(-3.47, 7.72, 0, 7.72);
    portal.quadraticCurveTo(3.47, 7.72, 3.47, 4.35);
    portal.lineTo(3.47, 0);
    portal.lineTo(7.35, 0);
    portal.lineTo(7.35, 12.5);
    portal.lineTo(-7.35, 12.5);
    portal.closePath();
    const surround = new THREE.Mesh(own(new THREE.ExtrudeGeometry(portal, {
        depth: .65, bevelEnabled: false, curveSegments: 12
    })), stone);
    surround.position.set(DOOR_I_GATE_X, gateY, gateZ - .17);
    const portalUv = surround.geometry.attributes.uv;
    for (let i = 0; i < portalUv.count; i++) {
        portalUv.setXY(i, portalUv.getX(i) / 3.2, portalUv.getY(i) / 3.2);
    }
    group.add(surround);
    const recess = own(new THREE.MeshStandardMaterial({ color: 0x161b20, roughness: 1 }));
    plane(7.3, 7.9, recess, DOOR_I_GATE_X, gateY + 3.95, gateZ - .69);
    for (const side of [-1, 1]) {
        plane(3.65, 8.5, wallPiece, DOOR_I_GATE_X + side * 5.28, gateY + 4.3, gateZ + .51);
    }
    plane(8.1, 4.3, wallPiece, DOOR_I_GATE_X, gateY + 10.05, gateZ + .51);

    // The end walls extend from the front edge all the way behind the backdrop.
    // Opaque masonry beyond them covers the view when the camera is near an end.
    for (const x of [DOOR_I.minX, DOOR_I.maxX]) {
        const side = Math.sign(x);
        wall(1.8, 31, 16, x + side * .9, 10, laneZ - 7.3);
        wall(32, 31, 1.2, x + side * 16, 10, laneZ - .05);
        for (let row = 0; row < 3; row++) {
            plane(6.4, 5.9, wallPiece, x + side * 3.2, -1.4 + row * 5.3, laneZ + .59 + row * .01);
        }
        for (let row = 0; row < 15; row++) {
            for (let depth = 0; depth < 8; depth++) {
                stones.push([x + side * (.87 + random() * .35), -2.5 + row * 1.24,
                    laneZ - 10 + depth * 1.42, .69 + random() * .14, .62 + random() * .09, .78]);
            }
        }
    }
    TORCHES.forEach(x => {
        const floorY = groundAt(x) - FOOT_OFFSET;
        wall(1, 3, .65, x, floorY + 1.5, laneZ - 3.25);
    });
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
    blade.setAttribute('position', new THREE.Float32BufferAttribute([
        -.48,0,0, .46,0,0, .43,.46,.08,
        -.48,0,0, .43,.46,.08, -.25,.46,.08,
        -.25,.46,.08, .43,.46,.08, .45,.78,.22,
        -.25,.46,.08, .45,.78,.22, .02,.78,.22,
         .02,.78,.22, .45,.78,.22, .57,1,.40
    ], 3));
    blade.computeVertexNormals();
    const grassTime = { value: 0 };
    const grassMaterial = own(new THREE.MeshStandardMaterial({
        color: 0x657a3e, emissive: 0x253312, roughness: 1, side: THREE.DoubleSide
    }));
    grassMaterial.onBeforeCompile = shader => {
        shader.uniforms.grassTime = grassTime;
        shader.vertexShader = 'uniform float grassTime;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float sway = sin(grassTime * 2.4 + instanceMatrix[3].x * .68);
            float gust = .32 + .24 * sin(grassTime * .78);
            transformed.x += position.y * position.y * (sway * gust + .2);`
        );
    };
    instances(blade, grassMaterial, grass, .8);

    const water = own(new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 }, fire: { value: 0 }, lightX: { value: .5 } },
        vertexShader: `
            varying vec2 waterUv;
            void main() {
                waterUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            uniform float time;
            uniform float fire;
            uniform float lightX;
            varying vec2 waterUv;
            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }
            float noise(vec2 p) {
                vec2 i = floor(p), f = fract(p);
                vec2 blend = f * f * (3.0 - 2.0 * f);
                return mix(mix(hash(i), hash(i + vec2(1,0)), blend.x),
                    mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), blend.x), blend.y);
            }
            void main() {
                vec2 uv = waterUv;
                vec2 p = uv * vec2(125.0, 7.0);
                float swell = noise(p * .34 + vec2(-time * .25, time * .31));
                float ripples = noise(p * 1.45 + vec2(swell * 1.75 - time * .44, time * .21));
                float surface = ripples * .7 + swell * .3;
                vec3 color = mix(vec3(.014,.032,.044), vec3(.075,.153,.174), surface);
                float reflected = pow(max(0.0, 1.0 - abs(uv.x - lightX) * 11.0), 2.0);
                color += vec3(.13,.29,.42) * fire * reflected * smoothstep(.48,.85,surface);
                color += vec3(.08,.12,.13) * smoothstep(.55,.9,surface) * (.3 + uv.y);
                vec2 cells = uv * vec2(46.0, 3.0);
                vec2 id = floor(cells);
                float shift = hash(id);
                float phase = fract(time * (.3 + shift * .34) + shift * 6.0);
                vec2 bubble = (fract(cells) - vec2(.24 + shift * .52, .25 + phase * .44)) * vec2(1.4, .62);
                float rim = 1.0 - smoothstep(.009,.025, abs(length(bubble) - (.03 + shift * .045) * phase));
                color += vec3(.18,.30,.35) * rim * sin(phase * 3.14159) * step(.91,shift);
                color *= .53 + .47 * smoothstep(0.0,.17,uv.y) * smoothstep(0.0,.1,1.0-uv.y);
                gl_FragColor = vec4(color, 1.0);
            }`
    }));
    const channel = plane(56, 2.65, water, 0, -2.36, laneZ + 2.7);
    channel.rotation.x = -1.03;

    const frames = Array.from({ length: 8 }, (_, i) => texture(ART + 'bat-' + i + '.webp'));
    // A pool of three bats alternates between solo passes and brief groups.
    const bats = Array.from({ length: 3 }, () => {
        const material = own(new THREE.SpriteMaterial({
            map: frames[0], color: 0xe9e3e0, alphaTest: .34, depthWrite: false
        }));
        const sprite = new THREE.Sprite(material);
        sprite.visible = false;
        group.add(sprite);
        return sprite;
    });
    let lastChirp = -1;

    const fireMap = texture(fireUrl);
    fireMap.repeat.set(1 / 8, .5);
    const flameMaterial = own(new THREE.SpriteMaterial({
        map: fireMap, color: 0x459cff, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    const bracket = own(new THREE.MeshStandardMaterial({ color: 0x3e3832, metalness: .55, roughness: .64 }));
    const mount = own(new THREE.CylinderGeometry(.16, .07, .58, 8));
    const flames = TORCHES.map(x => {
        const sprite = new THREE.Sprite(flameMaterial);
        const y = groundAt(x) - FOOT_OFFSET + 2.75;
        const holder = new THREE.Mesh(mount, bracket);
        holder.position.set(x, y - .37, laneZ - 2.76);
        holder.rotation.x = .37;
        group.add(holder);
        sprite.position.set(x, y + .08, laneZ - 2.53);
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
            grassTime.value = time;
            backdrop.position.x = cameraX * .24;
            chains.forEach((chain, i) => { chain.rotation.z = Math.sin(time * .77 + i) * .035; });
            const passInterval = 16;
            const pass = Math.floor(time / passInterval);
            const passTime = time % passInterval;
            const direction = pass % 2 ? -1 : 1;
            bats.forEach((bat, i) => {
                const progress = (passTime - i * .68) / 8.7;
                bat.visible = progress >= 0 && progress <= 1 && (i === 0 || pass % 3 === 1 || (i === 1 && pass % 3 === 2));
                if (!bat.visible) return;
                const flight = Math.sin(progress * Math.PI);
                bat.position.set(direction * (progress * 66 - 33),
                    7.8 + i * 1.03 + Math.sin(time * 2.6 + i) * .65,
                    laneZ - 7.4 + flight * (i === 0 ? 4.0 : 2.1));
                const size = 1.8 + flight * .68 - i * .17;
                bat.scale.set(size * 1.15, size, 1);
                bat.material.map = frames[(Math.floor(time * (12 + i)) + i * 3) % frames.length];
                if (lastChirp !== pass && Math.abs(bat.position.x - cameraX) < 8 && passTime > .55) {
                    lastChirp = pass;
                    onBatPass?.(bat.position.x - cameraX);
                }
            });

            const frame = Math.floor(time * 20) % 16;
            fireMap.offset.set((frame % 8) / 8, frame < 8 ? .5 : 0);
            flames.forEach((flame, i) => {
                const cycle = (time + i * 3.13) % 19;
                const ignition = .75 + .25 * Math.max(0, Math.min(1, cycle, 17.5 - cycle));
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
            water.uniforms.fire.value = flameStates[first] * .42;
            water.uniforms.lightX.value = .5 + TORCHES[first] / 56;
        },
        dispose() {
            scene.remove(group);
            resources.forEach(resource => resource.dispose());
        }
    };
}
