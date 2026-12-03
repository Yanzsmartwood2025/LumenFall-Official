import { buildDoorIPassage } from './door-i-passage.js';
import { DOOR_I_ROUTE } from './door-i-map.js';
import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

export function buildDoorIRavine(THREE, parent, own, { laneZ, forestMap, woodMap, woodDoorMap, ironDoorMap, stone, fixtures }) {
    const { bridgeStart, bridgeEnd, terraceStart, end } = DOOR_I_ROUTE;
    const group = new THREE.Group();
    group.name = 'door-i-ravine';
    parent.add(group);
    const mesh = (geometry, material, x, y, z, target = group) => {
        const result = new THREE.Mesh(geometry, material);
        result.position.set(x, y, z);
        target.add(result);
        return result;
    };

    const forestMaterial = own(new THREE.MeshBasicMaterial({ map: forestMap, color: 0x98b9d5 }));
    const skyFlash = { value: 0 };
    forestMaterial.onBeforeCompile = shader => {
        shader.uniforms.skyFlash = skyFlash;
        shader.fragmentShader = 'uniform float skyFlash;\n' + shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             float sky = smoothstep(.46, .92, vUv.y);
             diffuseColor.rgb *= 1.0 + skyFlash * (0.25 + sky * 1.5);
             diffuseColor.rgb += vec3(.08,.19,.33) * sky * skyFlash;`
        );
    };
    const forest = mesh(own(new THREE.PlaneGeometry(111, 52)), forestMaterial, 85, 13, laneZ - 12.6);
    const bridge = new THREE.Group();
    bridge.name = 'door-i-wooden-bridge';
    group.add(bridge);
    const center = (bridgeStart + bridgeEnd) * .5;
    const floor = groundAt(center) - FOOT_OFFSET;

    const wood = own(new THREE.MeshStandardMaterial({
        map: woodMap, color: 0x9d8e7c, roughness: .87, emissive: 0x17130f
    }));
    const timber = own(new THREE.MeshStandardMaterial({
        map: woodMap, color: 0x705746, roughness: .94, emissive: 0x12100c
    }));
    const count = 22;
    const spacing = (bridgeEnd - bridgeStart) / count;
    const plank = own(new THREE.BoxGeometry(spacing * .94, .27, 4.13));
    const plankUvs = plank.attributes.uv;
    for (let i = 0; i < plankUvs.count; i++) plankUvs.setX(i, .085 + plankUvs.getX(i) * .14);
    const boards = new THREE.InstancedMesh(plank, wood, count);
    boards.frustumCulled = false;
    const pose = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
        pose.position.set(bridgeStart + (i + .5) * spacing, floor - .135, laneZ - 1.31 + Math.sin(i * 5.4) * .11);
        pose.rotation.set(0, Math.sin(i * 2.8) * .021, 0);
        pose.updateMatrix();
        boards.setMatrixAt(i, pose.matrix);
        const tone = .8 + Math.sin(i * 3.8) * .18;
        boards.setColorAt(i, new THREE.Color(tone, tone, tone));
    }
    bridge.add(boards);
    const beam = own(new THREE.BoxGeometry(bridgeEnd - bridgeStart + .4, .32, .29));
    for (const z of [laneZ - 2.6, laneZ + .23]) mesh(beam, timber, center, floor - .37, z, bridge);
    const braces = own(new THREE.BoxGeometry(5.95, .29, .27));
    for (const side of [-1, 1]) {
        const brace = mesh(braces, timber, center + side * 3.08, floor - 1.64, laneZ + .27, bridge);
        brace.rotation.z = side * .41;
    }
    const post = own(new THREE.BoxGeometry(.22, 1.12, .25));
    for (const x of [bridgeStart + .3, center, bridgeEnd - .3]) mesh(post, timber, x, floor + .24, laneZ - 3.1, bridge);
    const rail = own(new THREE.CylinderGeometry(.045, .047, 1, 6));
    for (const side of [-1, 1]) {
        const rope = mesh(rail, timber, center + side * 2.77, floor + .57, laneZ - 3.1, bridge);
        rope.rotation.z = Math.PI / 2;
        rope.scale.y = 5.55;
    }

    // Masonry frames the passage from the old dungeon to the ravine.
    const pillar = own(new THREE.BoxGeometry(1.7, 18, 1.8));
    mesh(pillar, stone, 31.1, 12, laneZ - 4.7);
    mesh(pillar, stone, 34.1, 12, laneZ - 6.1);
    mesh(own(new THREE.BoxGeometry(6.8, 2.2, 2.1)), stone, 32.6, 15.9, laneZ - 5.4);

    const grass = own(new THREE.MeshStandardMaterial({
        color: 0x52634a, vertexColors: true, side: THREE.DoubleSide, roughness: 1,
        emissive: 0x233622, emissiveIntensity: .50
    }));
    const vertices = [];
    const colors = [];
    const sites = [37.8, 38.5, 56.7, 58.1, 59.9, 61.8, 62.3, 64.2, 65.8, 68.1, 69.7, 70.7, 71.8, 72.3];
    for (const x of sites) {
        for (let blade = 0; blade < 10; blade++) {
            const offset = Math.sin(x * 6.13 + blade * 4.12);
            const posX = x + offset * .34;
            const y = groundAt(posX) - FOOT_OFFSET - .065;
            const z = laneZ + .48 - blade * .067;
            const reach = .13 + Math.abs(Math.sin(blade * 1.27 + x)) * .22;
            vertices.push(posX - .034, y, z, posX + .055, y, z - .03, posX + offset * .13, y + reach, z - .10);
            colors.push(.49, .53, .42, .57, .59, .43, .86, .88, .64);
        }
    }
    const grassGeometry = own(new THREE.BufferGeometry());
    grassGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    grassGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    grassGeometry.computeVertexNormals();
    mesh(grassGeometry, grass, 0, 0, 0);

    const passage = buildDoorIPassage(THREE, group, own, { laneZ, stone, woodDoorMap, ironDoorMap, fixtures });
    return {
        actionAt: passage.actionAt,
        update(dt, view, flash) {
            group.visible = view.x + view.halfWidth(laneZ - 12.6) >= 28;
            if (!group.visible) return;
            bridge.visible = view.x + view.halfWidth(laneZ) > bridgeStart
                && view.x - view.halfWidth(laneZ) < bridgeEnd;
            forest.position.x = 85 + (Math.min(end, Math.max(34, view.x)) - 49) * .15;
            skyFlash.value = flash;
            passage.update(dt);
        }
    };
}
