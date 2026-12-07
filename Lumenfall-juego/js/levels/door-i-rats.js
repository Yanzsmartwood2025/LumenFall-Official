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
        return { mesh,texture,left,right,z,lastFrame: -1, scare:null, armed:true };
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
                let x = returning ? right-Math.min(part,travel)*speed : left+Math.min(part,travel)*speed;
                let movingRight = !returning;
                let running = false;
                if(view.actor && Math.abs(x-view.actor.x)>3.4) rat.armed=true;
                if(!rat.scare && rat.armed && view.actor && Math.abs(x-view.actor.x)<2.1 &&
                    Math.abs(groundAt(x,layout)-view.actor.y)<1.1) {
                    const away = x>=view.actor.x ? 1:-1;
                    rat.scare={ time,x,away };
                    rat.armed=false;
                }
                if(rat.scare){
                    const t=time-rat.scare.time;
                    if(t>=1.60){rat.scare=null;}
                    else {
                        const { away }=rat.scare;
                        x=Math.min(right,Math.max(left,rat.scare.x+away*speed*2.8*t));
                        movingRight=away>0;
                        running=true;
                        if(t>.84&&(x===left||x===right)){mesh.visible=false;return;}
                    }
                }
                mesh.visible = Math.abs(x-view.x) < view.halfWidth(z)+1;
                if (!mesh.visible) return;
                mesh.position.x = x;
                mesh.position.y = groundAt(x,layout)-FOOT_OFFSET+.287;
                mesh.scale.x = movingRight ? -1 : 1;
                const frame = !running && part>=travel ? 0 : Math.floor(time*(running?18:11)+i*2)%8;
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
