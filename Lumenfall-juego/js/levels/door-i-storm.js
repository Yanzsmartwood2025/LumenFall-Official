import { FOOT_OFFSET, groundAt } from './modular-terrain.js';

// Time and emitters belong to this room; leaving it also removes the lights
// and drops, without delayed callbacks that could flash in the next room.
export function buildDoorIStorm(THREE, group, own, { laneZ, waterLevel, compactEffects, onDrip, onThunder }) {
    const layer = new THREE.Group();
    layer.name = 'door-i-storm';
    group.add(layer);

    const makeStreaks = (count, color, opacity) => {
        const vertices = new Float32Array(count * 6);
        const geometry = own(new THREE.BufferGeometry());
        const attribute = new THREE.BufferAttribute(vertices, 3);
        attribute.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute('position', attribute);
        const material = own(new THREE.LineBasicMaterial({ color, opacity, transparent: true, depthWrite: false }));
        const mesh = new THREE.LineSegments(geometry, material);
        mesh.frustumCulled = false;
        layer.add(mesh);
        return { vertices, attribute, material, geometry };
    };
    const writeStreak = (buffer, i, x, y, z, dx, dy) => {
        const p = i * 6;
        buffer[p] = x;
        buffer[p + 1] = y;
        buffer[p + 2] = z;
        buffer[p + 3] = x + dx;
        buffer[p + 4] = y + dy;
        buffer[p + 5] = z;
    };
    const rainCount = compactEffects ? 46 : 72;
    const background = makeStreaks(rainCount, 0x8099b3, .17);

    // Two reusable strips per bolt give the core a visible halo at phone resolutions.
    const makeBolt = (name, z, width, segments) => {
        const bolt = new THREE.Group();
        bolt.name = name;
        bolt.position.z = z;
        bolt.visible = false;
        const layers = [
            { scale: 2.8, color: 0x5d9cff, opacity: .22 },
            { scale: 1, color: 0xd9edff, opacity: .91 }
        ].map(({ scale, color, opacity }) => {
            const geometry = own(new THREE.BufferGeometry());
            const coords = new THREE.BufferAttribute(new Float32Array(segments * 18), 3);
            coords.setUsage(THREE.DynamicDrawUsage);
            geometry.setAttribute('position', coords);
            const material = own(new THREE.MeshBasicMaterial({
                color, transparent: true, depthWrite: false, side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending
            }));
            const mesh = new THREE.Mesh(geometry, material);
            mesh.frustumCulled = false;
            bolt.add(mesh);
            return { coords, material, halfWidth: width * scale, opacity };
        });
        layer.add(bolt);
        return {
            place(x, y, seed, length) {
                bolt.position.x = x;
                bolt.position.y = y;
                for (const { coords, halfWidth } of layers) {
                    let previousX = 0;
                    for (let i = 0; i < segments; i++) {
                        const a = -length * i / segments;
                        const b = -length * (i + 1) / segments;
                        const nextX = Math.sin(i * 3.01 + seed) * .88
                            + Math.sin(i * 1.62 + seed * 2) * .76 + i * .071;
                        const w = halfWidth * (1 - .56 * i / segments);
                        const v = i * 6;
                        coords.setXYZ(v, previousX - w, a, 0);
                        coords.setXYZ(v + 1, previousX + w, a, 0);
                        coords.setXYZ(v + 2, nextX - w, b, 0);
                        coords.setXYZ(v + 3, nextX - w, b, 0);
                        coords.setXYZ(v + 4, previousX + w, a, 0);
                        coords.setXYZ(v + 5, nextX + w, b, 0);
                        previousX = nextX;
                    }
                    coords.needsUpdate = true;
                }
            },
            flash(energy) {
                bolt.visible = energy > .034;
                if (bolt.visible) {
                    for (const entry of layers) entry.material.opacity = entry.opacity * energy;
                }
            }
        };
    };
    const rearBolt = makeBolt('door-i-rear-lightning', laneZ - 12.4, .060, 14);
    const nearBolt = makeBolt('door-i-front-lightning', laneZ + 2.58, .035, 9);
    const drips = [
        [-25.8, laneZ - .65], [-17.6, laneZ - .78], [-12.6, laneZ + .24],
        [-7.9, laneZ + 2.42], [-4.4, laneZ - .53], [0.8, laneZ + 2.64],
        [4.3, laneZ - .95], [9.6, laneZ + .14], [15.2, laneZ + 2.85],
        [19.1, laneZ - .48], [25.7, laneZ + .17]
    ].map(([x, z], index) => {
        const floor = z > laneZ + 1 ? waterLevel : groundAt(x) - FOOT_OFFSET;
        const height = (z > laneZ + 1 ? 12 : 8.8) + index % 3 * 1.2;
        return { x, z, floor, height, interval: 1.58 + index % 5 * .279,
            phase: .42 + index * .473, cycle: -1 };
    });
    const drippingStreaks = makeStreaks(drips.length, 0xa8cee6, .50);
    const ringGeometry = own(new THREE.RingGeometry(.68, 1, 15));
    const splashes = drips.map(({x, z, floor}) => {
        const material = own(new THREE.MeshBasicMaterial({
            color: 0x83b7d7, transparent: true, opacity: 0,
            depthWrite: false, side: THREE.DoubleSide
        }));
        const ring = new THREE.Mesh(ringGeometry, material);
        ring.position.set(x, floor + .04, z);
        ring.rotation.x = -Math.PI / 2;
        layer.add(ring);
        return ring;
    });
    const splashLight = new THREE.PointLight(0x9ad9ff, 0, 3.7, 2);
    const flashLight = new THREE.DirectionalLight(0xb6d4fb, 0);
    flashLight.position.set(-10, 15, -9);
    layer.add(splashLight, flashLight);

    let time = 0;
    let lightning = 3.7;
    let thunderAt = Infinity;
    let strong = false;
    let flashes = 0;
    let soundCooldown = 0;
    let splashEnergy = 0;

    return {
        update(dt, view) {
            const cameraX = view.x;
            time += dt;
            soundCooldown = Math.max(0, soundCooldown - dt);
            const stormAge = time - lightning;
            if (stormAge >= 0 && thunderAt === Infinity && stormAge < .42) {
                thunderAt = lightning + ((flashes % 3 === 1) ? .25 : .72);
                strong = flashes % 3 === 1;
                const side = flashes % 2 ? -1 : 1;
                rearBolt.place(cameraX + side * view.halfWidth(laneZ - 12.4) * .3,
                    view.y + 12, flashes * 2.15, 21);
                if (strong) nearBolt.place(cameraX - side * view.halfWidth(laneZ + 2.58) * .60,
                    view.y + 5.2, flashes + 2.15, 5.65);
            }
            if (time >= thunderAt) {
                onThunder?.(strong);
                thunderAt = Infinity;
                flashes++;
                lightning = time + 8.4 + (flashes * 7 % 5) * 1.4;
            }
            const illumination = stormAge < 0 ? 0 : (
                Math.exp(-stormAge * 17) * .9 +
                (stormAge >= .105 ? .52 * Math.exp(-(stormAge - .105) * 19) : 0)
            );
            rearBolt.flash(illumination);
            nearBolt.flash(strong ? illumination * .49 : 0);
            flashLight.intensity = illumination * (strong ? 1.32 : .84);
            background.material.opacity = .16 + illumination * .19;
            const rainZ = laneZ - 10.4;
            const rainShift = Math.max(0, cameraX - 25) * .86;
            const rainRange = view.halfWidth(rainZ);
            let rainIndex = 0;
            for (let i = 0; i < rainCount; i++) {
                const phase = (time * (1.1 + i % 5 * .07) + i * .618) % 1;
                const x = ((i * 13.13) % 60) - 30 + (phase - .5) * 2.65 + cameraX * .14 + rainShift;
                if (Math.abs(x - cameraX) > rainRange) continue;
                const y = 17.4 - phase * 18;
                const z = rainZ + i % 6 * .73;
                const size = .5 + (i % 6) * .16;
                writeStreak(background.vertices, rainIndex++, x, y, z, -size * .24, size);
            }
            background.geometry.setDrawRange(0, rainIndex * 2);
            background.attribute.needsUpdate = true;

            let closest = null;
            let dripIndex = 0;
            drips.forEach((drip, i) => {
                const cycle = Math.floor((time + drip.phase) / drip.interval);
                const phase = (time + drip.phase) % drip.interval;
                const fall = drip.interval * .75;
                const distance = Math.abs(drip.x - cameraX);
                const visible = distance <= view.halfWidth(drip.z);
                const ring = splashes[i];
                const age = phase - fall;
                ring.visible = visible && age >= 0 && age < .31;
                if (visible && age < 0) {
                    const progress = phase / fall;
                    const y = drip.floor + drip.height * (1 - progress * progress);
                    writeStreak(drippingStreaks.vertices, dripIndex++, drip.x, y, drip.z, 0, .20 + progress * .7);
                }
                if (ring.visible) {
                    ring.scale.setScalar(.085 + age * (drip.floor === waterLevel ? 1.65 : 1.12));
                    ring.material.opacity = .63 * (1 - age / .31);
                }
                if (age >= 0 && age < .31 && drip.cycle !== cycle) {
                    drip.cycle = cycle;
                    if (distance < 11 && (!closest || distance < closest.distance)) closest = { drip, distance };
                }
            });
            drippingStreaks.geometry.setDrawRange(0, dripIndex * 2);
            drippingStreaks.attribute.needsUpdate = true;
            splashEnergy *= Math.exp(-dt * 18);
            if (closest && soundCooldown === 0) {
                const { drip, distance } = closest;
                splashLight.position.set(drip.x, drip.floor + .26, drip.z);
                splashEnergy = .9;
                soundCooldown = .23;
                onDrip?.(distance);
            }
            splashLight.intensity = splashEnergy;
            return illumination;
        }
    };
}
