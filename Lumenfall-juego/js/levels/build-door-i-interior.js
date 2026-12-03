import { createDoorIWaterMaterial } from './door-i-water.js';
import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

const artRoot = 'assets/textures/door-i/';

export function buildDoorIInterior(THREE, scene, { id, layout, laneZ, loader, fireUrl }) {
    const resources = new Set();
    const own = resource => (resources.add(resource), resource);
    const root = new THREE.Group();
    root.name = id;
    const fixtures = [];
    function texture(name, repeat = false) {
        const map = own(loader.load(name));
        map.encoding = THREE.sRGBEncoding;
        if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
        return map;
    }
    const floorY = x => groundAt(x, layout.terrain) - FOOT_OFFSET;
    const rear = laneZ - 5.8;
    const stoneMap = texture(artRoot + 'weathered-wall.webp', true);
    const slabMap = texture(artRoot + 'fractured-floor.webp', true);
    const stone = own(new THREE.MeshStandardMaterial({ map: stoneMap, color: 0xb6bac0, roughness: .9 }));
    const wood = own(new THREE.MeshStandardMaterial({ map: texture(artRoot + 'wet-bridge-timber.webp'), color: 0xa08d7e, roughness: .89 }));
    function mesh(geometry, material, x, y, z, parent = root) {
        const object = new THREE.Mesh(own(geometry), material);
        object.position.set(x,y,z);
        parent.add(object);
        return object;
    }
    function box(x,y,z,width,height,depth,material,parent) {
        return mesh(new THREE.BoxGeometry(width,height,depth),material,x,y,z,parent);
    }
    const backdrop = own(new THREE.MeshBasicMaterial({
        map: texture(artRoot + 'interior-' + layout.art + '.webp'),
        color: 0xd6dde8
    }));
    backdrop.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(.83));');
    };
    const span = layout.terrain.maxX - layout.terrain.minX;
    mesh(new THREE.PlaneGeometry(span + 33, layout.lift ? 33 : 25),backdrop,0,layout.lift ? 10 : 6.7,rear - 1.9);
    for (const x of [layout.terrain.minX, layout.terrain.maxX]) {
        const side = Math.sign(x);
        box(x + side*.45,6,rear + 2.9,.85,20,6.2,stone);
        const cap = box(x + side*9.1,5.5,laneZ - 2.6,18,20,1.2,stone);
        const uv = cap.geometry.attributes.uv;
        for (let i=0; i<uv.count; i++) uv.setXY(i, uv.getX(i)*6, uv.getY(i)*6);
    }

    const doorMaterials = new Map();
    for (const door of layout.doors) {
        const y = floorY(door.x);
        const rootZ = laneZ - 1.45;
        if (!doorMaterials.has(door.material)) {
            const filename = door.material === 'oak' ? 'oak-passage-door.webp' : 'iron-passage-door.webp';
            doorMaterials.set(door.material, own(new THREE.MeshStandardMaterial({
                map: texture(artRoot + filename), color: 0xafb0b1, roughness: .84, emissive: 0x161719
            })));
        }
        box(door.x,y + 2.02,rootZ,2.7,4.04,.36,doorMaterials.get(door.material));
        for (const sign of [-1,1]) box(door.x+sign*1.58,y+2.14,rootZ-.03,.43,4.3,.75,stone);
        box(door.x,y+4.36,rootZ-.06,3.57,.48,.75,stone);
        fixtures.push({ ...door, type: 'door', y: y + FOOT_OFFSET });
    }

    const flameMap = texture(fireUrl);
    flameMap.repeat.set(1/8,.5);
    const blue = own(new THREE.SpriteMaterial({ map: flameMap, color: 0x54a8ff,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    const iron = own(new THREE.MeshStandardMaterial({ color: 0x5e6972, roughness: .88, metalness: .33, emissive: 0x141a26 }));
    const flames = layout.torches.map(x => {
        const y = floorY(x) + 2.9;
        box(x,y-.49,rear+1.2,.24,1.02,.34,iron);
        mesh(new THREE.CylinderGeometry(.24,.12,.27,7),iron,x,y-.20,rear+1.34);
        const sprite = new THREE.Sprite(blue);
        sprite.position.set(x,y+.16,rear+1.35);
        root.add(sprite);
        return sprite;
    });
    const torch = new THREE.PointLight(0x568dff,0,9,2);
    root.add(torch);

    let liftPlatform;
    if (layout.lift) {
        const { x, width } = layout.lift;
        liftPlatform = new THREE.Group();
        liftPlatform.name = 'door-i-lift-platform';
        liftPlatform.position.set(x,floorY(x),laneZ - .92);
        root.add(liftPlatform);
        box(0,-.15,0,width,.3,3.38,wood,liftPlatform);
        for (const sign of [-1, 1]) {
            box(sign*2.1,.55,-1.2,.2,1.1,.24,iron,liftPlatform);
            box(x+sign*2.18,5.8,laneZ-2.2,.10,24,.12,iron);
        }
        box(0,.63,-1.23,4.22,.11,.15,iron,liftPlatform);
        fixtures.push({ ...layout.lift, type: 'lift', y: floorY(x) + FOOT_OFFSET });
    }
    if (layout.art === 'laboratory') {
        for (const x of [-4,4.5]) {
            const y=floorY(x);
            box(x,y+.9,laneZ-3.3,3.5,.18,1.35,wood);
            for (const side of [-1,1]) box(x+side*1.57,y+.39,laneZ-3.26,.22,.8,1.12,wood);
        }
    }
    let water;
    let cisternDeck;
    if (layout.art === 'cistern') {
        water = own(createDoorIWaterMaterial(THREE, backdrop.map));
        const plane = mesh(new THREE.PlaneGeometry(span + 2,6.8),water,0,-.35,laneZ+1.6);
        plane.rotation.x = -Math.PI/2;
        cisternDeck = new THREE.InstancedMesh(own(new THREE.BoxGeometry(.48,.24,3.6)), wood, 16);
        cisternDeck.frustumCulled = false;
        const transform = new THREE.Matrix4();
        for (let i=0; i<cisternDeck.count; i++) {
            const x = -6.75 + i*.5;
            cisternDeck.setMatrixAt(i,transform.makeTranslation(x,floorY(x)-.12,laneZ-.95));
        }
        root.add(cisternDeck);
    }

    let time = 0;
    let elapsed = 0;
    let ride = null;
    scene.add(root);
    return {
        maps: { topMap: slabMap, sideMap: stoneMap },
        get riding() { return ride !== null; },
        actionAt(position) {
            return fixtures.find(f => Math.abs(f.x-position.x) < (f.type === 'lift' ? 2.3 : 2.05)
                && Math.abs(f.y-position.y) < 1.45);
        },
        rideLift(player, onArrival) {
            if (!liftPlatform || ride) return;
            elapsed = 0;
            ride = { player, onArrival, platformY: liftPlatform.position.y, playerY: player.mesh.position.y };
            player.velocity.set(0,0,0);
            player.pendingShot = null;
            player.currentState = 'idle';
            player.mesh.position.x = layout.lift.x;
        },
        update(dt, view) {
            time += dt;
            let nearest = null;
            for (const flame of flames) {
                const distance = Math.abs(flame.position.x-view.x);
                flame.visible = distance <= view.halfWidth(flame.position.z)+.8;
                if (flame.visible) {
                    const scale = .82 + Math.sin(time * 15 + flame.position.x) * .085;
                    flame.scale.set(.82,1.32*scale,1);
                    if (!nearest || distance < nearest.distance) nearest = { flame,distance };
                }
            }
            const frame = Math.floor(time * 18) % 16;
            flameMap.offset.set(frame%8/8,frame<8?.5:0);
            torch.intensity = nearest ? .94 + Math.sin(time*12)*.13 : 0;
            if (nearest) {
                torch.position.copy(nearest.flame.position);
                torch.position.z += 1.8;
            }
            if (water) {
                const range = view.halfWidth(laneZ);
                cisternDeck.visible = view.x-range <= 1 && view.x+range >= -7;
                water.uniforms.time.value = time;
                const light = water.uniforms.lightCenters.value[0];
                light.set(nearest?.flame.position.x ?? 0, nearest ? .85 : 0);
            }
            if (ride) {
                elapsed += dt;
                const t = Math.min(1, elapsed / 1.45);
                const drop = layout.lift.drop * t*t*(3-2*t);
                liftPlatform.position.y = ride.platformY-drop;
                ride.player.mesh.position.y = ride.playerY-drop;
                if (t === 1) {
                    const { onArrival } = ride;
                    ride = null;
                    onArrival();
                }
            }
        },
        dispose() {
            scene.remove(root);
            resources.forEach(resource => resource.dispose());
        }
    };
}
