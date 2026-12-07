import { buildDoorIForeground } from './door-i-foreground.js';
import { DOOR_I_BOOKS } from './door-i-checkpoints.js';
import { DOOR_I_CIPHER_FIXTURES } from './door-i-cipher.js';
import { buildWalkingRats } from './door-i-rats.js';
import { buildDoorMasonry } from './door-i-doorframe.js';
import { createDoorIWaterMaterial } from './door-i-water.js';
import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

const artRoot = 'assets/textures/door-i/';

export function buildDoorIInterior(THREE, scene, { id, layout, laneZ, loader, fireUrl, initialDock = 'upper' }) {
    const resources = new Set();
    const own = resource => (resources.add(resource), resource);
    const root = new THREE.Group();
    root.name = id;
    const fixtures = [];
    const dockDoors = [];
    let dock = initialDock;
    function texture(name, repeat = false) {
        const map = own(loader.load(name));
        map.encoding = THREE.sRGBEncoding;
        if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
        return map;
    }
    const terrainAt = position => position === 'lower' ? layout.lowerTerrain : layout.terrain;
    const floorY = (x, position = 'upper') => groundAt(x, terrainAt(position)) - FOOT_OFFSET;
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
    const rightWall = layout.lowerTerrain?.maxX ?? layout.terrain.maxX;
    const span = rightWall - layout.terrain.minX;
    const sceneArt = layout.art === 'gallery' || layout.art === 'arena';
    const distant = mesh(new THREE.PlaneGeometry(span + (sceneArt ? 44 : 33), layout.lift ? 33 : 25),
        backdrop,0,layout.lift ? 10 : 6.7,rear - 1.9);
    let haze;
    let foreground;
    if (sceneArt) {
        // Behind every door, actor and collision surface: no transparency cross-talk with sprites.
        haze = own(new THREE.ShaderMaterial({
            transparent:true, depthWrite:false,
            uniforms:{ phase:{ value:0 } },
            vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:'varying vec2 v; uniform float phase; void main(){float m=sin(v.x*18.+phase*.34)+sin(v.x*44.-phase*.22)*.35;float b=exp(-pow((v.y-.18-m*.055)*6.,2.));float e=smoothstep(0.,.12,v.x)*(1.-smoothstep(.88,1.,v.x));gl_FragColor=vec4(.30,.43,.61,b*e*.14);}'
        }));
        mesh(new THREE.PlaneGeometry(span + 36,10),haze,0,5.2,rear-.8);
        foreground = buildDoorIForeground(THREE,root,own,{
            laneZ, rootsMap:texture(artRoot+'hanging-roots.webp'), chainMap:texture(artRoot+'chain.webp'),
            // Top band only: nearest prop cannot cover the standing/jumping actor.
            pieces:[
                {type:'roots',x:layout.terrain.minX+2,top:15.7,width:8.8,height:4.8,depth:2.4},
                {type:'chain',x:-2.3,top:16.6,width:1.12,height:6.15,depth:2.1},
                {type:'roots',x:layout.terrain.maxX-2,top:17,width:8.5,height:6.2,depth:2.2,face:-1}
            ]
        });
    }
    for (const x of [layout.terrain.minX, rightWall]) {
        const side = Math.sign(x);
        box(x + side*.45,6,rear + 2.9,.85,20,6.2,stone);
        const cap = box(x + side*9.1,5.5,laneZ - 2.6,18,20,1.2,stone);
        const uv = cap.geometry.attributes.uv;
        for (let i=0; i<uv.count; i++) uv.setXY(i, uv.getX(i)*6, uv.getY(i)*6);
    }

    for (const { x0, x1, y } of layout.terrain.ceilings || []) {
        box((x0 + x1) / 2, y - FOOT_OFFSET + 1, laneZ - 1.25, x1 - x0, 2, 3.8, stone);
    }

    const doorMaterials = new Map();
    const recess = own(new THREE.MeshBasicMaterial({ color: 0x10161c }));
    for (const door of layout.doors) {
        const y = floorY(door.x, door.dock);
        const rootZ = laneZ - 1.45;
        if (!doorMaterials.has(door.material)) {
            const filename = door.material === 'oak' ? 'oak-passage-door.webp' : 'iron-passage-door.webp';
            doorMaterials.set(door.material, own(new THREE.MeshStandardMaterial({
                map: texture(artRoot + filename), color: 0xafb0b1, roughness: .84, emissive: 0x161719
            })));
        }
        const frame = new THREE.Group();
        if (door.dock) {
            frame.name = `door-i-lift-door-${door.dock}`;
            dockDoors.push({ dock: door.dock, frame });
            frame.visible = door.dock === dock;
        }
        root.add(frame);
        buildDoorMasonry(THREE, frame, own, {
            x: door.x,y,z: rootZ,width: 2.7,height: 4.04,stone,recess
        });
        box(door.x,y+2.02,rootZ-.04,2.69,3.96,.23,doorMaterials.get(door.material),frame);
        fixtures.push({ ...door, type: 'door', y: y + FOOT_OFFSET });
    }

    const flameMap = texture(fireUrl);
    flameMap.repeat.set(1/8,.5);
    const blue = own(new THREE.SpriteMaterial({ map: flameMap, color: 0x54a8ff,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    const iron = own(new THREE.MeshStandardMaterial({ color: 0x5e6972, roughness: .88, metalness: .33, emissive: 0x141a26 }));
    const torchSites = [
        ...layout.torches.map(x => ({ x, position: 'upper' })),
        ...(layout.lowerTorches || []).map(x => ({ x, position: 'lower' }))
    ];
    const flames = torchSites.map(({ x, position }) => {
        const y = floorY(x, position) + 2.9;
        box(x,y-.49,rear+1.2,.24,1.02,.34,iron);
        mesh(new THREE.CylinderGeometry(.24,.12,.27,7),iron,x,y-.20,rear+1.34);
        const sprite = new THREE.Sprite(blue);
        sprite.position.set(x,y+.16,rear+1.35);
        root.add(sprite);
        return sprite;
    });
    const torch = new THREE.PointLight(0x568dff,0,9,2);
    root.add(torch);

    const glyphMaterial = DOOR_I_CIPHER_FIXTURES[id] ? own(new THREE.MeshBasicMaterial({color:0x86badb})) : null;
    for (const item of DOOR_I_CIPHER_FIXTURES[id] || []) {
        const y=floorY(item.x);
        const z=laneZ-1.17;
        box(item.x,y+.58,z,.56,1.16,.52,stone);
        box(item.x,y+1.27,z,.64,.24,.48,iron);
        if (item.id==='stone' || item.id==='clue') {
            const square = mesh(new THREE.PlaneGeometry(.23,.23),glyphMaterial,item.x+(item.id==='clue'?.14:0),y+1.29,z+.247);
            square.rotation.z = Math.PI*.25;
        }
        if (item.id==='water' || item.id==='clue') {
            const gx=item.x-(item.id==='clue'?.14:0);
            for(let row=0;row<2;row++) {
                mesh(new THREE.PlaneGeometry(.19,.035),glyphMaterial,gx,y+1.25+row*.105,z+.25);
            }
        }
        fixtures.push({ type:'cipher', id:item.id, x:item.x, y:y+FOOT_OFFSET });
    }

    const book=Object.values(DOOR_I_BOOKS).find(point=>point.level===id);
    if(book) {
        const y=floorY(book.x),z=laneZ-1.1;
        const paper=own(new THREE.MeshStandardMaterial({color:0xd1bba1,roughness:.82,emissive:0x64432a,emissiveIntensity:.27}));
        const spine=own(new THREE.MeshStandardMaterial({color:0x644437,roughness:.92}));
        box(book.x,y+.47,z,.68,.94,.67,stone);
        box(book.x,y+.98,z,.94,.16,.84,wood);
        for(const side of [-1,1]){
            const cover=box(book.x+side*.22,y+1.1,z,.48,.08,.64,spine);
            cover.rotation.z=side*.25;
            const leaf=box(book.x+side*.217,y+1.15,z,.422,.035,.55,paper);
            leaf.rotation.z=side*.25;
        }
        fixtures.push({type:'save-book',id:book.id,x:book.x,y:y+FOOT_OFFSET});
    }

    let liftPlatform;
    let chains;
    const gears = [];
    const linkSpacing = .282;
    const chainTop = 24.3;
    function trimChains() {
        const last = Math.floor((chainTop + chains.position.y - liftPlatform.position.y - .73) / linkSpacing);
        chains.count = (last + 1) * 2;
    }
    if (layout.lift) {
        const { x, width } = layout.lift;
        const rust = own(new THREE.MeshStandardMaterial({
            color: 0x5a4237, roughness: .87, metalness: .35, emissive: 0x170d08
        }));
        const planks = own(new THREE.BoxGeometry(.51,.27,3.44));
        const boards = new THREE.InstancedMesh(planks, wood, 9);
        boards.frustumCulled = false;
        const pose = new THREE.Object3D();
        for (let i=0; i<boards.count; i++) {
            pose.position.set((i-4)*.54,-.135,0);
            pose.rotation.y = Math.sin(i*7)*.014;
            pose.updateMatrix();
            boards.setMatrixAt(i,pose.matrix);
            const shade = .76 + Math.cos(i*4.1)*.15;
            boards.setColorAt(i,new THREE.Color(shade,shade,shade));
        }
        liftPlatform = new THREE.Group();
        liftPlatform.name = 'door-i-lift-platform';
        liftPlatform.position.set(x,floorY(x,dock),laneZ-.91);
        liftPlatform.add(boards);
        root.add(liftPlatform);

        const half = width/2;
        for (const z of [-1.54,1.54]) box(0,-.25,z,width,.25,.23,rust,liftPlatform);
        for (const sign of [-1,1]) {
            box(sign*(half-.22),.44,-1.22,.16,1.38,.29,rust,liftPlatform);
            const brace = box(sign*(half-.39),-.23,0,.19,.47,3.42,rust,liftPlatform);
            brace.rotation.x = sign*.04;
        }
        box(0,.83,-1.23,width-.48,.16,.22,wood,liftPlatform);

        // Alternating oval links interlock, rather than reading as two straight rails.
        const link = own(new THREE.TorusGeometry(.151,.042,5,10));
        link.scale(.9,1.42,1);
        const linksPerSide = 91;
        chains = new THREE.InstancedMesh(link,rust,linksPerSide*2);
        chains.name = 'door-i-lift-chains';
        chains.frustumCulled = false;
        for (let side=0; side<2; side++) {
            for (let i=0; i<linksPerSide; i++) {
                const sign = side === 0 ? -1 : 1;
                pose.position.set(x+sign*(half-.23)+Math.sin(i*.48)*.016,chainTop-i*linkSpacing,laneZ-2.12);
                pose.rotation.set(Math.sin(i*1.12)*.07,i%2===0?.10:Math.PI/2+.26,Math.cos(i*.7)*.05);
                pose.updateMatrix();
                chains.setMatrixAt(i*2+side,pose.matrix);
                const shade = .80 + Math.sin(i*8.3)*.14;
                chains.setColorAt(i*2+side,new THREE.Color(shade,shade*.97,shade*.91));
            }
        }
        trimChains();
        root.add(chains);

        // Riveted, toothed wheels sit beside the chain runs at both stops.
        const wheel = new THREE.Shape();
        const teeth = 12;
        const profile = [.57,.83,.83,.57];
        for (let i=0; i<teeth*profile.length; i++) {
            const angle = i/(teeth*profile.length)*Math.PI*2;
            const radius = profile[i%profile.length];
            const px = Math.cos(angle)*radius;
            const py = Math.sin(angle)*radius;
            if (i===0) wheel.moveTo(px,py);
            else wheel.lineTo(px,py);
        }
        wheel.closePath();
        const wheelGeometry = own(new THREE.ExtrudeGeometry(wheel,{
            depth: .15, bevelEnabled: true, bevelSize: .026, bevelThickness: .026, bevelSegments: 1
        }));
        const hubGeometry = own(new THREE.CylinderGeometry(.17,.22,.27,12));
        hubGeometry.rotateX(Math.PI/2);
        const rivetGeometry = own(new THREE.SphereGeometry(.061,5,4));
        for (const height of [floorY(x)+4.48,floorY(x,'lower')+3.48]) {
            for (const sign of [-1,1]) {
                const cx = x+sign*(half+.42);
                box(cx,height,laneZ-2.69,1.65,.24,.31,iron);
                const hub = new THREE.Group();
                hub.name = 'door-i-lift-gear';
                hub.position.set(cx,height,laneZ-2.45);
                root.add(hub);
                hub.add(new THREE.Mesh(wheelGeometry,rust));
                const axle = new THREE.Mesh(hubGeometry,iron);
                axle.position.z=.17;
                hub.add(axle);
                for (let i=0; i<4; i++) {
                    const angle=i*Math.PI/2;
                    const rivet = new THREE.Mesh(rivetGeometry,iron);
                    rivet.position.set(Math.cos(angle)*.34,Math.sin(angle)*.34,.19);
                    hub.add(rivet);
                }
                hub.rotation.z = sign*liftPlatform.position.y/.72;
                gears.push({ hub, sign });
            }
        }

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

    const rats = layout.art === 'vestibule' || layout.art === 'laboratory'
        ? buildWalkingRats(THREE, root, own, loader, {
            laneZ, layout: layout.terrain, routes: [[-7.9,-3.1],[4.1,7.5]]
        }) : layout.art === 'gallery' ? buildWalkingRats(THREE, root, own, loader, {
            laneZ, layout:layout.terrain, routes:[[-13,-6.1],[4,10.5]]
        }) : null;
    let time = 0;
    let elapsed = 0;
    let ride = null;
    scene.add(root);
    return {
        maps: { topMap: slabMap, sideMap: stoneMap },
        get riding() { return ride !== null; },
        get rideElapsed() { return elapsed; },
        get dock() { return dock; },
        actionAt(position) {
            if (ride) return null;
            if (liftPlatform && Math.abs(layout.lift.x-position.x) < 2.25
                && Math.abs(groundAt(layout.lift.x,terrainAt(dock))-position.y) < 1.1) {
                return { type: 'lift', direction: dock === 'upper' ? 'down' : 'up', x: layout.lift.x, y: liftPlatform.position.y + FOOT_OFFSET };
            }
            return fixtures.find(f => (!f.dock || f.dock === dock)
                && Math.abs(f.x-position.x) < 2.05 && Math.abs(f.y-position.y) < 1.45);
        },
        rideLift(player, onArrival) {
            if (!liftPlatform || ride || !player.isGrounded) return false;
            elapsed = 0;
            const destination = dock === 'upper' ? 'lower' : 'upper';
            ride = { player, onArrival, destination, from: floorY(layout.lift.x,dock),
                to: floorY(layout.lift.x,destination) };
            player.velocity.set(0,0,0);
            player.pendingShot = null;
            player.currentState = 'idle';
            player.mesh.position.x = layout.lift.x;
            player.mesh.position.y = ride.from+FOOT_OFFSET;
            return true;
        },
        update(dt, view) {
            time += dt;
            rats?.update(time,view);
            foreground?.update(time,view);
            if (haze) { haze.uniforms.phase.value=time; distant.position.x = THREE.MathUtils.clamp(view.x*.17,-4,4); }
            let nearest = null;
            for (const flame of flames) {
                const distance = Math.hypot(flame.position.x-view.x, (flame.position.y-view.y+3)*.75);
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
                const t = Math.min(1, elapsed / layout.lift.duration);
                const movement = t*t*(3-2*t);
                const y = ride.from+(ride.to-ride.from)*movement;
                liftPlatform.position.y = y;
                for (const {hub,sign} of gears) hub.rotation.z = sign*y/.72;
                chains.position.y = ((y-ride.from)% linkSpacing) * Math.sin(Math.PI*t);
                ride.player.mesh.position.y = y+FOOT_OFFSET;
                if (t === 1) {
                    const { onArrival, destination } = ride;
                    dock = destination;
                    ride = null;
                    chains.position.y = 0;
                    dockDoors.forEach(door => { door.frame.visible = door.dock === dock; });
                    onArrival();
                }
                trimChains();
            }
        },
        dispose() {
            scene.remove(root);
            resources.forEach(resource => resource.dispose());
        }
    };
}
