import { buildDoorMasonry } from './door-i-doorframe.js';
import { DOOR_I_ROUTE } from './door-i-map.js';
import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

export const DOOR_I_FIXTURE_X = { lever: 78.75, wood: DOOR_I_ROUTE.woodDoorX, iron: 75.8 };

export function buildDoorIPassage(THREE, parent, own, { laneZ, stone, woodDoorMap, ironDoorMap, fixtures }) {
    const group = new THREE.Group();
    group.name = 'door-i-gate-passage';
    parent.add(group);
    const oak = own(new THREE.MeshStandardMaterial({ map: woodDoorMap, color: 0xc6a995, roughness: .89, emissive: 0x180f0a }));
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
        box(width, height, .24, width / 2, height / 2, 0, material, hinge);
        return hinge;
    }

    const doorX = DOOR_I_FIXTURE_X.wood;
    const woodDoor = doorway('door-i-oak-door', doorX, laneZ - 1.10, 3.08, 4.55, oak);
    const ironX = DOOR_I_FIXTURE_X.iron;
    doorway('door-i-iron-door', ironX, laneZ - 1.55, 2.22, 3.64, iron);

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
            return null;
        },
        update(dt) {
            const blend = 1 - Math.exp(-10 * dt);
            const target = fixtures.doorOpen ? 1.26 : 0;
            woodDoor.rotation.y += (target - woodDoor.rotation.y) * blend;
            handle.rotation.z = fixtures.lever ? -1.06 : .39;
            indicator.material = fixtures.lever ? unlatched : locked;
        }
    };
}
