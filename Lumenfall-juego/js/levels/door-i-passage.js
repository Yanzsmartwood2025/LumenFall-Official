import { DOOR_I_ROUTE } from './door-i-map.js';
import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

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
        box(width + .95, height + .65, .26, x, y + height / 2, z - .57, recess);
        for (const side of [-1, 1]) {
            box(.53, height + .67, 1.04, x + side * (width / 2 + .17), y + (height + .67) / 2, z - .18, stone);
        }
        box(width + .90, .57, 1.06, x, y + height + .27, z - .19, stone);
        const hinge = new THREE.Group();
        hinge.name = name;
        hinge.position.set(x - width / 2, y, z + .105);
        group.add(hinge);
        box(width, height, .24, width / 2, height / 2, 0, material, hinge);
        return hinge;
    }

    const doorX = DOOR_I_ROUTE.woodDoorX;
    const woodDoor = doorway('door-i-oak-door', doorX, laneZ - 1.10, 3.08, 4.55, oak);
    const ironX = 75.8;
    doorway('door-i-iron-door', ironX, laneZ - 1.55, 2.22, 3.64, iron);
    doorway('door-i-shaft-door', 93.15, laneZ - 1.65, 2.23, 3.85, iron);

    const leverX = 78.75;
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
            if (!fixtures.doorOpen && here(doorX, 2.65)) return 'wood';
            if (here(ironX, 1.65)) return 'iron';
            return null;
        },
        update(dt) {
            const blend = 1 - Math.exp(-10 * dt);
            const target = fixtures.doorOpen ? -1.46 : 0;
            woodDoor.rotation.y += (target - woodDoor.rotation.y) * blend;
            handle.rotation.z = fixtures.lever ? -1.06 : .39;
            indicator.material = fixtures.lever ? unlatched : locked;
        }
    };
}
