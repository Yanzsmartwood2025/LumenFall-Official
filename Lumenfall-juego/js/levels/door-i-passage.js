import { buildDoorMasonry } from './door-i-doorframe.js';
import { DOOR_I_ROUTE } from './door-i-map.js';
import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

export const DOOR_I_FIXTURE_X = { lever: 78.75, wood: DOOR_I_ROUTE.woodDoorX, iron: 75.8, tower: 69.1 };

export function buildDoorIPassage(THREE, parent, own, { laneZ, stone, woodMap, ironDoorMap, fixtures }) {
    const group = new THREE.Group();
    group.name = 'door-i-gate-passage';
    parent.add(group);
    const oak = own(new THREE.MeshStandardMaterial({ map: woodMap, color: 0xc6a995, roughness: .89, emissive: 0x180f0a }));
    const rope = own(new THREE.MeshStandardMaterial({ color: 0x88715b, roughness: .96, emissive: 0x211912 }));
    const iron = own(new THREE.MeshStandardMaterial({ map: ironDoorMap, color: 0x8d9398, roughness: .85, metalness: .29, emissive: 0x101418 }));
    const recess = own(new THREE.MeshBasicMaterial({ color: 0x10171c }));
    const box = (width, height, depth, x, y, z, material, node = group) => {
        const mesh = new THREE.Mesh(own(new THREE.BoxGeometry(width, height, depth)), material);
        mesh.position.set(x, y, z);
        node.add(mesh);
        return mesh;
    };

    function doorway(name, x, z, width, height, material) {
        const y = groundAt(x) - FOOT_OFFSET;
        buildDoorMasonry(THREE, group, own, {
            x,y,z,width,height,stone,recess,
            sideWidth: name === 'door-i-oak-door' ? 2.65 : 1.25,
            topHeight: name === 'door-i-oak-door' ? 4.2 : 2.3
        });
        const hinge = new THREE.Group();
        hinge.name = name;
        hinge.position.set(x - width / 2, y, z + .04);
        group.add(hinge);
        if (material === oak) buildWovenLeaf(hinge, width, height);
        else box(width, height, .24, width / 2, height / 2, 0, material, hinge);
        return hinge;
    }

    function buildWovenLeaf(hinge, width, height) {
        const staveCount = 7;
        const stileWidth = .23;
        const staveWidth = (width - 2 * stileWidth) / staveCount;
        for (const x of [stileWidth / 2, width - stileWidth / 2]) {
            box(stileWidth, height, .28, x, height / 2, 0, oak, hinge);
        }
        for (const y of [.15, height - .17]) {
            box(width - .3, .28, .26, width / 2, y, .015, oak, hinge);
        }
        const staveGeometry = own(new THREE.BoxGeometry(staveWidth - .018, height - .38, .205));
        const staves = new THREE.InstancedMesh(staveGeometry, oak, staveCount);
        const pose = new THREE.Object3D();
        for (let i = 0; i < staveCount; i++) {
            pose.position.set(stileWidth + (i + .5) * staveWidth, height * .5, Math.sin(i * 5) * .013);
            pose.rotation.z = Math.sin(i * 3.1) * .023;
            pose.updateMatrix();
            staves.setMatrixAt(i, pose.matrix);
            staves.setColorAt(i, new THREE.Color().setScalar(.78 + .21 * ((i * 3) % 7) / 6));
        }
        hinge.add(staves);
        // Two strands per band pass in opposite directions through the staves.
        for (const y of [height * .30, height * .64, height * .79]) {
            for (const strand of [-1, 1]) {
                const knots = Array.from({ length: staveCount + 2 }, (_, i) => {
                    const x = i === 0 ? .09 : i === staveCount + 1 ? width - .09 : stileWidth + (i - .5) * staveWidth;
                    const paired = strand * (i % 2 ? 1 : -1);
                    return new THREE.Vector3(x, y + paired * .05, .125 + paired * .034);
                });
                const braid = new THREE.CatmullRomCurve3(knots);
                const thread = new THREE.Mesh(own(new THREE.TubeGeometry(braid, 36, .045, 5, false)), rope);
                hinge.add(thread);
            }
        }
        const ring = new THREE.Mesh(own(new THREE.TorusGeometry(.15, .033, 5, 12)), iron);
        ring.position.set(width - .40, height * .50, .19);
        hinge.add(ring);
    }

    const doorX = DOOR_I_FIXTURE_X.wood;
    const woodDoor = doorway('door-i-oak-door', doorX, laneZ - 1.10, 3.08, 4.55, oak);
    const ironX = DOOR_I_FIXTURE_X.iron;
    const returnDoor = doorway('door-i-iron-door', ironX, laneZ - 1.55, 2.22, 3.64, iron);
    doorway('door-i-tower-door', DOOR_I_FIXTURE_X.tower, laneZ - 1.55, 2.55, 3.92, oak);

    const leverX = DOOR_I_FIXTURE_X.lever;
    const leverY = groundAt(leverX) - FOOT_OFFSET;
    const leverZ = laneZ - 1.56;
    box(.78, 1.65, .64, leverX, leverY + .82, leverZ, stone);
    const handle = new THREE.Group();
    handle.name = 'door-i-wood-lock-lever';
    handle.position.set(leverX, leverY + 1.57, leverZ + .35);
    group.add(handle);
    box(.135, .98, .14, 0, .48, 0, iron, handle);
    box(.54, .18, .19, 0, .96, 0, iron, handle);
    const locked = own(new THREE.MeshBasicMaterial({ color: 0xa46b47 }));
    const unlatched = own(new THREE.MeshBasicMaterial({ color: 0x72bbce }));
    const indicator = box(.18, .18, .08, leverX, leverY + 1.36, leverZ + .36, locked);

    return {
        actionAt(position) {
            const here = (x, reach) => Math.abs(x - position.x) < reach
                && Math.abs(groundAt(x) - position.y) < 1.6;
            if (!fixtures.lever && here(leverX, 1.8)) return 'lever';
            if (here(doorX, 2.65)) return 'wood';
            if (here(ironX, 1.65)) return 'iron';
            if (here(DOOR_I_FIXTURE_X.tower, 1.65)) return 'tower';
            return null;
        },
        update(dt) {
            const blend = 1 - Math.exp(-10 * dt);
            const target = fixtures.doorOpen ? 1.26 : 0;
            returnDoor.rotation.y += ((fixtures.returnOpen ? 1.26 : 0) - returnDoor.rotation.y) * blend;
            woodDoor.rotation.y += (target - woodDoor.rotation.y) * blend;
            handle.rotation.z = fixtures.lever ? -1.06 : .39;
            indicator.material = fixtures.lever ? unlatched : locked;
        }
    };
}
