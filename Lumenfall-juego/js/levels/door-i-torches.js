// Shared 3D wall hardware. The basket extends out from the wall and supports
// the animated flame, which is returned to the room's existing light system.
export function buildDoorITorches(THREE, group, sites, flameMaterial, own) {
    const metal = own(new THREE.MeshStandardMaterial({
        color: 0x423930, metalness: .62, roughness: .77, emissive: 0x0d0b08
    }));
    const rimMetal = own(new THREE.MeshStandardMaterial({
        color: 0x6a5948, metalness: .56, roughness: .73, emissive: 0x140f0b
    }));
    const coals = own(new THREE.MeshStandardMaterial({
        color: 0x2f3939, roughness: .96, emissive: 0x16465c, emissiveIntensity: .74
    }));
    const fixture = new THREE.Object3D();
    const first = new THREE.Vector3();
    const last = new THREE.Vector3();
    const axis = new THREE.Vector3(0, 1, 0);
    const hardware = [];

    const batch = (geometry, material, poses) => {
        const mesh = new THREE.InstancedMesh(own(geometry), material, poses.length);
        const matrices = poses.map(pose => {
            fixture.position.copy(pose.position);
            fixture.scale.copy(pose.scale);
            fixture.quaternion.copy(pose.rotation);
            fixture.updateMatrix();
            return fixture.matrix.clone();
        });
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        hardware.push({ mesh, matrices, partsPerTorch: poses.length / sites.length });
        group.add(mesh);
    };
    const pose = (x, y, z, rotation = new THREE.Quaternion(), scale = new THREE.Vector3(1, 1, 1)) => ({
        position: new THREE.Vector3(x, y, z), rotation, scale
    });
    const brace = (x1, y1, z1, x2, y2, z2) => {
        first.set(x1, y1, z1);
        last.set(x2 - x1, y2 - y1, z2 - z1);
        const length = last.length();
        const center = first.addScaledVector(last, .5);
        return pose(center.x, center.y, center.z,
            new THREE.Quaternion().setFromUnitVectors(axis, last.normalize()),
            new THREE.Vector3(1, length, 1));
    };
    const ringRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    batch(new THREE.BoxGeometry(.54, 1.08, .14), metal,
        sites.map(({ x, y, z }) => pose(x, y - .80, z + .08)));
    batch(new THREE.CylinderGeometry(.068, .084, 1, 7), metal, sites.flatMap(({ x, y, z }) => [
        brace(x, y - 1.16, z + .14, x, y - .48, z + .65),
        ...Array.from({ length: 7 }, (_, index) => {
            const angle = 2 * Math.PI * index / 7;
            return brace(x + Math.cos(angle) * .19, y - .53, z + .65 + Math.sin(angle) * .19,
                x + Math.cos(angle) * .38, y, z + .65 + Math.sin(angle) * .38);
        })
    ]));
    batch(new THREE.TorusGeometry(.38, .058, 6, 12), rimMetal,
        sites.map(({ x, y, z }) => pose(x, y, z + .65, ringRotation)));
    batch(new THREE.SphereGeometry(.29, 8, 5), coals,
        sites.map(({ x, y, z }) => pose(x, y - .12, z + .65, undefined, new THREE.Vector3(1, .53, 1))));

    const flames = sites.map(({ x, y, z }) => {
        const flame = new THREE.Sprite(flameMaterial);
        flame.position.set(x, y + .48, z + .67);
        group.add(flame);
        return flame;
    });
    let previousMask = -1;
    return {
        flames,
        updateHardware(view) {
            let mask = 0;
            sites.forEach(({ x, z }, index) => {
                if (Math.abs(group.position.x + x - view.x) <= view.halfWidth(z) + 1) mask |= 1 << index;
            });
            if (mask === previousMask) return;
            previousMask = mask;
            for (const { mesh, matrices, partsPerTorch } of hardware) {
                let count = 0;
                for (let i = 0; i < sites.length; i++) {
                    if (!(mask & (1 << i))) continue;
                    for (let j = 0; j < partsPerTorch; j++) {
                        mesh.setMatrixAt(count++, matrices[i * partsPerTorch + j]);
                    }
                }
                mesh.count = count;
                mesh.visible = count > 0;
                mesh.instanceMatrix.needsUpdate = true;
            }
        }
    };
}
