import { buildWalkingRats } from './door-i-rats.js';
import { buildDoorIRavine } from './door-i-ravine.js';
import { buildDoorIMist } from './door-i-mist.js';
import { buildDoorIForeground } from './door-i-foreground.js';
import { buildDoorIStorm } from './door-i-storm.js';
import { buildDoorITorches } from './door-i-torches.js';
import { createDoorIWaterMaterial } from './door-i-water.js';
import { DOOR_I, DOOR_I_FRONT_DEPTH, DOOR_I_GATE_X, DOOR_I_GATE_DEPTH, FOOT_OFFSET, groundAt, solidColumns } from './modular-terrain.js';

const ART = 'assets/textures/door-i/';
const FREE_TORCHES = [-8, 3, 13, 22, 33, 57.8, 68.8, 78.8, 87.3];

export function buildDoorIAtmosphere(THREE, scene, { laneZ, fireUrl, loader, compactEffects, fixtures, onBatPass, onDrip, onThunder }) {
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
    const masonry = texture(ART + 'weathered-wall.webp', true);
    const tread = texture(ART + 'fractured-floor.webp', true);
    const floorNormal = texture(ART + 'fractured-floor-normal.webp', true);
    floorNormal.encoding = THREE.LinearEncoding;
    const stone = own(new THREE.MeshStandardMaterial({ map: masonry, color: 0xb1b7bc, roughness: .78 }));
    const plane = (width, height, material, x, y, z) => {
        const mesh = new THREE.Mesh(own(new THREE.PlaneGeometry(width, height)), material);
        mesh.position.set(x, y, z);
        group.add(mesh);
        return mesh;
    };
    const rearZ = laneZ - 13;
    const rearSites = [
        { x: -23.5, y: 6.9, z: rearZ + .16 },
        { x: -9, y: 7.6, z: rearZ + .16 },
        { x: 8, y: 7.2, z: rearZ + .16 },
        { x: 23.5, y: 8.1, z: rearZ + .16 }
    ];
    const stormLight = { value: 0 };
    const rearGlow = { value: rearSites.map(({x,y}) => new THREE.Vector3(x,y,1)) };
    const scenery = own(new THREE.MeshBasicMaterial({ map: texture(ART + 'arches.webp'), color: 0xe0e3ec }));
    scenery.onBeforeCompile = shader => {
        shader.uniforms.rearGlow = rearGlow;
        shader.uniforms.stormLight = stormLight;
        shader.vertexShader = 'varying vec2 stonePosition;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nstonePosition = (modelMatrix * vec4(position, 1.0)).xy;'
        );
        shader.fragmentShader = 'varying vec2 stonePosition;\nuniform vec3 rearGlow[4];\nuniform float stormLight;\n' + shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            vec3 torchLight = vec3(0.0);
            for (int i = 0; i < 4; ++i) {
                vec2 delta = (stonePosition - rearGlow[i].xy) * vec2(.15,.14);
                torchLight += vec3(.25,.66,1.19) * exp(-dot(delta,delta)) * rearGlow[i].z;
            }
            float mistLight = stormLight * (.28 + .34 * smoothstep(4.0, 19.0, stonePosition.y));
            diffuseColor.rgb = diffuseColor.rgb * (vec3(1.21) + torchLight + mistLight)
                             + torchLight * .04 + vec3(.07,.12,.20) * mistLight;`
        );
    };
    const backdrop = plane(86, 48.375, scenery, 0, 14.5, rearZ);
    const rearProps = new THREE.Group();
    rearProps.name = 'door-i-rear-fixtures';
    group.add(rearProps);
    const chainMap = texture(ART + 'chain.webp');
    const iron = own(new THREE.MeshStandardMaterial({
        map: chainMap, alphaTest: .48, side: THREE.DoubleSide,
        roughness: .58, emissive: 0x1e1914, emissiveIntensity: .56
    }));
    const anchorMetal = own(new THREE.MeshStandardMaterial({
        color: 0x5c4d3d, roughness: .7, metalness: .42, emissive: 0x1c1711
    }));
    const beam = own(new THREE.BoxGeometry(2.65,.72,1.45));
    const pin = own(new THREE.TorusGeometry(.20,.057,5,10));
    const chains = [-13.2, -3.5, 5.4, 18.05].map((x, i) => {
        const y = 14.9 + i % 2 * 1.25;
        const bracket = new THREE.Mesh(beam, stone);
        bracket.position.set(x, y + .48, rearZ + .57);
        rearProps.add(bracket);
        const ring = new THREE.Mesh(pin, anchorMetal);
        ring.position.set(x, y + .14, rearZ + 1.17);
        rearProps.add(ring);
        const pivot = new THREE.Group();
        pivot.position.set(x, y - .018, rearZ + 1.18);
        rearProps.add(pivot);
        const chain = plane(1.58, 5.58, iron, 0, -2.79, 0);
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
    const wallPiece = pieceMaterial('wall-antigua');
    const skulls = own(new THREE.MeshStandardMaterial({ map: texture(ART + 'skull-pile.webp'), alphaTest: .42, side: THREE.DoubleSide, roughness: .91 }));
    const frontZ = laneZ + DOOR_I_FRONT_DEPTH;
    const facadeZ = frontZ - .235;
    const columns = solidColumns();

    // The cutouts are facade pieces in world space. The treads behind them
    // still use the terrain profile so footsteps and jumps have solid support.
    const drawnStairs = new Set();
    const sections = [...DOOR_I.ground, ...DOOR_I.upper];
    for (const { id, x0, x1, y } of columns) {
        const section = sections.find(section => section.id === id);
        if (id === 'wooden-bridge') continue;
        if (section.steps) {
            if (drawnStairs.has(id)) continue;
            drawnStairs.add(id);
            const low = Math.min(section.y0, section.y1) - FOOT_OFFSET;
            const high = Math.max(section.y0, section.y1) - FOOT_OFFSET;
            const height = high - low + 1.1;
            const stairs = plane(section.x1 - section.x0, height, stairPiece,
                (section.x0 + section.x1) / 2, high - height / 2 - .14, facadeZ);
            if (section.y1 < section.y0) stairs.scale.x = -1;
            continue;
        }
        const raised = DOOR_I.upper.includes(section);
        const count = Math.ceil((x1 - x0) / (raised ? 6 : 4.5));
        const width = (x1 - x0) / count;
        const height = raised ? 1.55 : 1.12;
        for (let i = 0; i < count; i++) {
            plane(width + .04, height, raised ? ledgePiece : floorPiece,
                x0 + (i + .5) * width, y - FOOT_OFFSET - height / 2 - .18, facadeZ);
        }
    }

    const stones = [];
    let seed = 917;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (const column of columns) {
        if (column.id === 'wooden-bridge') continue;
        const width = column.x1 - column.x0;
        const count = Math.max(1, Math.round(width / 1.15));
        const pitch = width / count;
        const y = column.y - FOOT_OFFSET;
        for (let i = 0; i < count; i++) {
            const x = column.x0 + (i + .5) * pitch;
            for (let j = 0; j < 2; j++) {
                const taper = .15 + random() * .20;
                stones.push([x + (random() - .5) * pitch * .76, y - (.21 + random() * .25),
                    frontZ - .18 - random() * .2, taper, .082 + random() * .085, .11 + random() * .09]);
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
    const portalHeight = 25.5 - gateY;
    const portal = new THREE.Shape();
    portal.moveTo(-7.35, -7.2);
    portal.lineTo(-3.47, -7.2);
    portal.lineTo(-3.47, 4.35);
    portal.quadraticCurveTo(-3.47, 7.72, 0, 7.72);
    portal.quadraticCurveTo(3.47, 7.72, 3.47, 4.35);
    portal.lineTo(3.47, -7.2);
    portal.lineTo(7.35, -7.2);
    portal.lineTo(7.35, portalHeight);
    portal.lineTo(-7.35, portalHeight);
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
    wall(14.7, 7.15, 1.1, DOOR_I_GATE_X, gateY - 3.65, gateZ - .15);
    const recess = own(new THREE.MeshStandardMaterial({ color: 0x161b20, roughness: 1 }));
    plane(7.3, 7.9, recess, DOOR_I_GATE_X, gateY + 3.95, gateZ - .69);
    for (const side of [-1, 1]) {
        for (const row of [-1, 0, 1]) {
            plane(3.8, 2.12, wallPiece, DOOR_I_GATE_X + side * 5.21, gateY + 2.9 + row * 2.04, gateZ + .51);
        }
    }
    for (const band of [10.12, 14.62, 19.12]) {
        plane(14.7, 4.7, wallPiece, DOOR_I_GATE_X, gateY + band, gateZ + .51);
    }

    // The end walls extend from the front edge all the way behind the backdrop.
    // Opaque masonry beyond them covers the view when the camera is near an end.
    for (const x of [DOOR_I.minX, DOOR_I.maxX]) {
        const side = Math.sign(x);
        wall(1.8, 31, 16, x + side * .9, 10, laneZ - 7.3);
        wall(32, 31, 1.2, x + side * 16, 10, laneZ - .05);
        for (let row = 0; row < 3; row++) {
            plane(9.6, 4.8, wallPiece, x + side * 4.8, -2.1 + row * 4.4, laneZ + .59 + row * .01);
        }
        for (let row = 0; row < 15; row++) {
            for (let depth = 0; depth < 8; depth++) {
                stones.push([x + side * (.87 + random() * .35), -2.5 + row * 1.24,
                    laneZ - 10 + depth * 1.42, .69 + random() * .14, .62 + random() * .09, .78]);
            }
        }
    }
    FREE_TORCHES.forEach(x => {
        const floorY = groundAt(x) - FOOT_OFFSET;
        wall(1, 3, .65, x, floorY + 1.5, laneZ - 3.25);
    });
    const torchSites = [
        ...FREE_TORCHES.map(x => ({ x, y: groundAt(x) - FOOT_OFFSET + 2.75, z: laneZ - 2.925 })),
        ...[-1, 1].map(side => ({ x: DOOR_I_GATE_X + side * 4.84, y: gateY + 5.85, z: gateZ + .52 })),
        ...[DOOR_I.minX, DOOR_I.maxX].map(limit => ({
            x: limit + Math.sign(limit) * 7.20,
            y: groundAt(limit) - FOOT_OFFSET + 5.08,
            z: laneZ + .61
        }))
    ];
    [-27, -13.4, 10.3, 27.0].forEach((x, i) => {
        const width = i % 2 ? 1.72 : 2.1;
        const height = width * .605;
        plane(width, height, skulls, x, groundAt(x) - FOOT_OFFSET + height / 2,
            laneZ - .57 + i % 2 * .45);
    });
    const skeletonMaterial = own(new THREE.MeshStandardMaterial({
        map: texture(ART + 'seated-skeleton.webp'),
        alphaTest: .42, side: THREE.DoubleSide, roughness: .90,
        emissive: 0x252325, emissiveIntensity: .44
    }));
    for (const [x, width, facing] of [[-26.05, 3.4, 1], [-9.2, 3.75, -1], [25.1, 4.05, 1]]) {
        const height = width * .68;
        const bones = plane(width, height, skeletonMaterial, x,
            groundAt(x) - FOOT_OFFSET + height / 2 - .02, laneZ - .67);
        bones.scale.x = facing;
    }
    const instanceWindows = [];
    const dummy = new THREE.Object3D();
    const instances = (geometry, material, entries, rotation) => {
        const mesh = new THREE.InstancedMesh(own(geometry), material, entries.length);
        const sorted = entries.map(([x, y, z, sx, sy, sz]) => {
            dummy.position.set(x, y, z);
            dummy.scale.set(sx, sy, sz);
            dummy.rotation.set(0, rotation * (random() - .5), rotation * (random() - .5));
            dummy.updateMatrix();
            const shade = .72 + random() * .28;
            return { x, matrix: dummy.matrix.clone(), color: new THREE.Color(shade, shade, shade) };
        }).sort((a, b) => a.x - b.x);
        // Three r128 only has bounds for the source geometry. Repack the nearby
        // instances when the window crosses an instance rather than drawing all.
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        instanceWindows.push({ mesh, entries: sorted, start: -1, end: -1 });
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
    const ravine = buildDoorIRavine(THREE, group, own, {
        laneZ, forestMap: texture(ART + 'ravine-forest.webp'), stone, fixtures,
        woodMap: texture(ART + 'wet-bridge-timber.webp'),
        ironDoorMap: texture(ART + 'iron-passage-door.webp')
    });
    const waterLevel = -2.10;
    const waterCenterZ = laneZ + 2.99;
    const storm = buildDoorIStorm(THREE, group, own, { laneZ, waterLevel, compactEffects, onDrip, onThunder });
    const rootsMap = texture(ART + 'hanging-roots.webp');
    const foreground = buildDoorIForeground(THREE, group, own, { laneZ, chainMap, rootsMap });
    const ravineFrame = buildDoorIForeground(THREE,group,own,{
        laneZ,chainMap,rootsMap,pieces:[
            {type:'roots',x:36.9,top:15.4,width:10.5,height:5.9,depth:2.3},
            {type:'roots',x:54.4,top:15.8,width:10.2,height:5.8,depth:2.2,face:-1}
        ]
    });
    const mist = buildDoorIMist(THREE,group,own,[
        {name:'dungeon-rear',x:2,y:6.3,z:laneZ-8.8,width:64,height:4,strength:.36,speed:.22},
        {name:'dungeon-canal',x:-1.5,y:-.65,z:laneZ+2.8,width:44,height:2.8,strength:.24,speed:-.29,desktopOnly:true},
        {name:'ravine-trees',x:49,y:9.8,z:laneZ-9.2,width:48,height:6.8,strength:.49,speed:.35},
        {name:'ravine-under-deck',x:49,y:groundAt(49)-FOOT_OFFSET-1.42,z:laneZ+1.78,width:32,height:2.65,strength:.34,speed:-.49},
        {name:'ravine-distant',x:73,y:7.45,z:laneZ-6.3,width:32,height:5.2,strength:.24,speed:.27,desktopOnly:true}
    ], {compact:compactEffects,reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches});
    const water = own(createDoorIWaterMaterial(THREE, scenery.map));
    const channel = plane(DOOR_I.maxX - DOOR_I.minX, 4.85, water, (DOOR_I.maxX + DOOR_I.minX) / 2, waterLevel, waterCenterZ);
    channel.rotation.x = -Math.PI / 2;
    const floatingMaterial = name => own(new THREE.MeshStandardMaterial({
        map: texture(ART + 'canal-' + name + '.webp'), alphaTest: .45, side: THREE.DoubleSide,
        roughness: .89, emissive: 0x1c2226, emissiveIntensity: .54
    }));
    const floatingSkull = plane(1.19, 1.01, floatingMaterial('skull'), -1.5, waterLevel - .10, waterCenterZ + .58);
    const boneMaterial = floatingMaterial('bone');
    const floatingBones = [-2.8, .15].map((x, index) => ({
        x, z: waterCenterZ + .32 + index * .43,
        mesh: plane(.96 - index * .12, .22, boneMaterial, x, waterLevel + .015, waterCenterZ)
    }));

    // Occasional low-contrast motes give the moving air some depth.
    const moteGeometry = own(new THREE.BufferGeometry());
    const motePositions = Array.from({ length: compactEffects ? 16 : 30 }, () => [(random() - .5) * 56, 3 + random() * 7, laneZ - 5 - random() * 3]).flat();
    moteGeometry.setAttribute('position', new THREE.Float32BufferAttribute(motePositions, 3));
    const moteMaterial = own(new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 } },
        transparent: true,
        depthWrite: false,
        vertexShader: `
            uniform float time;
            varying float strength;
            void main() {
                vec3 p = position;
                float gust = sin(time * .78 + p.y * .28);
                p.x = mod(p.x + 28.0 + time * .73 + gust * .92, 56.0) - 28.0;
                p.y += sin(time * .31 + p.x * .35) * .38;
                strength = smoothstep(-.6, .7, gust) * smoothstep(0.0, 4.0, 28.0 - abs(p.x));
                vec4 view = modelViewMatrix * vec4(p, 1.0);
                gl_Position = projectionMatrix * view;
                gl_PointSize = clamp(42.0 / -view.z, 1.0, 3.4);
            }`,
        fragmentShader: `
            varying float strength;
            void main() {
                float glow = 1.0 - smoothstep(.10, .50, length(gl_PointCoord - .5));
                gl_FragColor = vec4(.65, .71, .72, glow * strength * .26);
            }`
    }));
    const motes = new THREE.Points(moteGeometry, moteMaterial);
    motes.frustumCulled = false;
    group.add(motes);

    const frames = Array.from({ length: 6 }, (_, i) => texture(ART + 'bat-profile-' + i + '.webp'));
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
    let batDirection = 1;

    const fireMap = texture(fireUrl);
    fireMap.repeat.set(1 / 8, .5);
    const flameMaterial = own(new THREE.SpriteMaterial({
        map: fireMap, color: 0x459cff, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    const torches = buildDoorITorches(THREE, group, torchSites, flameMaterial, own);
    const rearTorches = buildDoorITorches(THREE, rearProps, rearSites, flameMaterial, own);
    const flames = torches.flames;
    const rearFlames = rearTorches.flames;
    // Two lights are reused for the nearest flames. They illuminate the real
    // terrain and chain materials without rebuilding shadow maps each frame.
    const lights = [0, 1].map(() => {
        const light = new THREE.PointLight(0x5caaff, 0, 12, 2);
        group.add(light);
        return light;
    });
    const flameStates = new Float32Array(flames.length);
    const rats = buildWalkingRats(THREE, group, own, loader, {
        laneZ, routes: [[-26.1,-21.9],[-14.5,-8.9],[1.6,5.1],[24.1,29.1]]
    });
    let time = 0;
    scene.add(group);

    return {
        actionAt: ravine.actionAt,
        maps: { topMap: tread, topNormalMap: floorNormal, sideMap: masonry },
        update(dt, view) {
            time += dt;
            const cameraX = view.x;
            const mainRange = view.halfWidth(laneZ);
            const rearRange = view.halfWidth(rearZ);
            const visible = (x, radius, range = mainRange) => Math.abs(x - cameraX) <= range + radius;
            stormLight.value = storm.update(dt, view);
            foreground.update(time, view);
            ravineFrame.update(time, view);
            mist.update(time, view, stormLight.value);
            rats.update(time, view);
            ravine.update(dt, view, stormLight.value);
            const rockRange = view.halfWidth(laneZ - 4) + 2;
            for (const batch of instanceWindows) {
                const { mesh, entries } = batch;
                let start = 0;
                let end = entries.length;
                while (start < end && entries[start].x < cameraX - rockRange) start++;
                while (end > start && entries[end - 1].x > cameraX + rockRange) end--;
                if (start === batch.start && end === batch.end) continue;
                batch.start = start;
                batch.end = end;
                mesh.count = end - start;
                for (let i = start; i < end; i++) {
                    mesh.setMatrixAt(i - start, entries[i].matrix);
                    mesh.setColorAt(i - start, entries[i].color);
                }
                mesh.instanceMatrix.needsUpdate = true;
                if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            }
            moteMaterial.uniforms.time.value = time;
            backdrop.position.x = Math.min(cameraX, 30) * .24;
            rearProps.position.x = Math.min(cameraX, 30) * .24;
            torches.updateHardware(view);
            rearTorches.updateHardware(view);
            rearFlames.forEach((flame, index) => {
                const worldX = rearProps.position.x + rearSites[index].x;
                flame.visible = visible(worldX, 1.5, rearRange);
                if (!visible(worldX, 10, rearRange)) {
                    rearGlow.value[index].z = 0;
                    return;
                }
                const intensity = .88 + .13 * Math.sin(time * 12.75 + index * 2) + .085 * Math.sin(time * 24 + index);
                flame.scale.set(1.65 * intensity, 2.05 * intensity, 1);
                rearGlow.value[index].set(worldX,
                    rearSites[index].y + .4, intensity);
            });
            chains.forEach((chain, i) => {
                chain.visible = visible(chain.position.x + rearProps.position.x, 1.5, rearRange);
                if (chain.visible) chain.rotation.z = Math.sin(time * .77 + i) * (.034 + Math.sin(time * .44) * .016);
            });
            const passInterval = 14;
            const pass = Math.floor(time / passInterval);
            const passTime = time % passInterval;
            const direction = pass % 2 ? -1 : 1;
            if (direction !== batDirection) {
                frames.forEach(map => {
                    map.repeat.x = direction;
                    map.offset.x = direction < 0 ? 1 : 0;
                });
                batDirection = direction;
            }
            bats.forEach((bat, i) => {
                const progress = (passTime - i * .68) / 8.7;
                bat.visible = progress >= 0 && progress <= 1 && (i === 0 || pass % 3 === 1 || (i === 1 && pass % 3 === 2));
                if (!bat.visible) return;
                const flight = Math.sin(progress * Math.PI);
                const foreground = i === 0 && pass % 2 === 1;
                const x = direction * (progress * 66 - 33);
                const z = foreground ? laneZ + 2.35 + flight * 1.3 : laneZ - 7.4 + flight * 3.1;
                bat.visible = visible(x, 2.5, view.halfWidth(z));
                if (!bat.visible) return;
                const y = foreground ? 5.85 + Math.sin(time * 2.3) * .66
                    : 7.8 + i * 1.03 + Math.sin(time * 2.6 + i) * .65;
                bat.position.set(x, y, z);
                const size = foreground ? 1.65 + flight * .82 : 1.62 + flight * .68 - i * .17;
                bat.scale.set(size * 1.36, size * 1.09, 1);
                bat.renderOrder = foreground ? 12 : 0;
                bat.material.map = frames[(Math.floor(time * (12 + i)) + i * 3) % frames.length];
                if (lastChirp !== pass && Math.abs(bat.position.x - cameraX) < 8 && passTime > .55) {
                    lastChirp = pass;
                    onBatPass?.(bat.position.x - cameraX);
                }
            });

            const frame = Math.floor(time * 20) % 16;
            fireMap.offset.set((frame % 8) / 8, frame < 8 ? .5 : 0);
            flames.forEach((flame, i) => {
                flame.visible = visible(flame.position.x, 2, view.halfWidth(flame.position.z));
                if (!flame.visible) {
                    flameStates[i] = 0;
                    return;
                }
                const cycle = (time + i * 3.13) % 19;
                const ignition = .75 + .25 * Math.max(0, Math.min(1, cycle, 17.5 - cycle));
                const power = ignition * (1.95 + .32 * Math.sin(time * 17 + i) + .23 * Math.sin(time * 31));
                flameStates[i] = power;
                flame.scale.set(1.55 * ignition, (1.5 + power * .25) * ignition, 1);
            });
            let first = -1, second = -1;
            torchSites.forEach(({ x }, i) => {
                if (first < 0 || Math.abs(x - cameraX) < Math.abs(torchSites[first].x - cameraX)) {
                    second = first;
                    first = i;
                } else if (second < 0 || Math.abs(x - cameraX) < Math.abs(torchSites[second].x - cameraX)) {
                    second = i;
                }
            });
            const nearest = [first, second];
            lights.forEach((light, i) => {
                const index = nearest[i];
                light.position.copy(flames[index].position);
                light.position.y -= .18;
                light.intensity = flameStates[index] * 1.65;
                water.uniforms.lightCenters.value[i].set(light.position.x, flameStates[index] * .69);
            });
            const skullShift = Math.sin(time * .36) * .48;
            floatingSkull.visible = visible(-1.5, 1.5);
            if (floatingSkull.visible) {
                floatingSkull.position.set(-1.5 + skullShift, waterLevel - .085 + Math.sin(time * 1.22) * .065,
                    waterCenterZ + .55 + Math.sin(time * .48) * .15);
                floatingSkull.rotation.set(-.33 + Math.cos(time * .85) * .11, 0, Math.sin(time * .53) * .16);
            }
            floatingBones.forEach(({ x, z, mesh }, index) => {
                mesh.visible = visible(x, 1.5);
                if (!mesh.visible) return;
                const phase = time * .96 + index * 2.2;
                mesh.position.set(x + skullShift + Math.sin(phase * .47) * .16,
                    waterLevel + .027 + Math.sin(phase) * .023, z + Math.cos(phase * .52) * .13);
                mesh.rotation.set(-Math.PI / 2, Math.sin(phase * .73) * .10, .41 - index * .62);
            });
            water.uniforms.time.value = time;
        },
        dispose() {
            scene.remove(group);
            resources.forEach(resource => resource.dispose());
        }
    };
}
