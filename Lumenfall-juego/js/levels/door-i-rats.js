import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

export function buildWalkingRats(THREE, group, own, loader, { laneZ, routes, layout }) {
    const source = own(loader.load('assets/textures/door-i/rat-walk.webp'));
    source.encoding = THREE.sRGBEncoding;
    const rectangle = own(new THREE.PlaneGeometry(1.45,.60));
    const rats = routes.map(([left,right],i) => {
        const texture = own(source.clone());
        texture.repeat.set(.25,.5);
        texture.minFilter = THREE.LinearFilter;
        const material = own(new THREE.MeshStandardMaterial({
            map: texture, color: 0xc0bdaf, alphaTest: .48, side: THREE.DoubleSide, roughness: 1,
            emissive: 0x171718
        }));
        const mesh = new THREE.Mesh(rectangle,material);
        mesh.name = 'door-i-ambient-rat';
        const z = laneZ-.63-(i%2)*1.75;
        mesh.position.z = z;
        group.add(mesh);
        return { mesh,texture,left,right,z,lastFrame: -1 };
    });
    return {
        update(time,view) {
            rats.forEach((rat,i) => {
                const { mesh,texture,left,right,z } = rat;
                const speed = 1.48+i*.18;
                const travel = (right-left)/speed;
                const lap = travel+.52;
                const step = (time+i*2.41)%(2*lap);
                const returning = step >= lap;
                const part = step%lap;
                const x = returning ? right-Math.min(part,travel)*speed : left+Math.min(part,travel)*speed;
                mesh.visible = Math.abs(x-view.x) < view.halfWidth(z)+1;
                if (!mesh.visible) return;
                mesh.position.x = x;
                mesh.position.y = groundAt(x,layout)-FOOT_OFFSET+.287;
                mesh.scale.x = returning ? 1 : -1;
                const frame = part>=travel ? 0 : Math.floor(time*11+i*2)%8;
                if (frame !== rat.lastFrame) {
                    texture.offset.set(frame%4*.25,frame<4?.5:0);
                    rat.lastFrame = frame;
                }
                if (source.image && texture.image !== source.image) {
                    texture.image = source.image;
                    texture.needsUpdate = true;
                }
            });
        }
    };
}
