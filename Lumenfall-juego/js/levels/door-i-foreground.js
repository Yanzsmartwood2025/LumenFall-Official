export function buildDoorIForeground(THREE, group, own, { laneZ, rootsMap, chainMap, pieces }) {
    const roots = own(new THREE.MeshStandardMaterial({
        map: rootsMap, color: 0x777b80, alphaTest: .45, roughness: .94, side: THREE.DoubleSide,
        emissive: 0x1b222b, emissiveIntensity: .42
    }));
    const rust = own(new THREE.MeshStandardMaterial({
        map: chainMap, color: 0xb08060, alphaTest: .46, roughness: .83,
        metalness: .2, emissive: 0x35241d, emissiveIntensity: .57
    }));
    const hang = (name, x, top, depth, width, height, material, facing = 1) => {
        const pivot = new THREE.Group();
        pivot.name = name;
        pivot.position.set(x, top, depth);
        const geometry = own(new THREE.PlaneGeometry(width, height));
        geometry.translate(0, -height / 2, 0);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.geometry.scale(facing, 1, 1);
        pivot.add(mesh);
        group.add(pivot);
        return { pivot, width };
    };
    const hanging = pieces ? pieces.map(({ type,x,top,width,height,depth=.95,face=1 }) => hang(
        type==='roots' ? 'door-i-foreground-roots' : 'door-i-rusted-chain',
        x,top,laneZ+depth,width,height,type==='roots'?roots:rust,face
    )) : [
        hang('door-i-foreground-roots', -25.5, 16.8, laneZ + 4.3, 9.0, 8.5, roots),
        hang('door-i-foreground-roots', 3, 14.8, laneZ + 4.5, 7.5, 7.3, roots, -1),
        hang('door-i-foreground-roots', 26.5, 20, laneZ + 4.3, 9.6, 8.8, roots),
        hang('door-i-rusted-chain', -17.6, 17.4, laneZ + 3.5, 1.22, 10.9, rust),
        hang('door-i-rusted-chain', 7.8, 18.4, laneZ + 3.18, 1.36, 10.3, rust),
        hang('door-i-rusted-chain', 22.7, 23.8, laneZ + 3.8, 1.22, 11.65, rust)
    ];
    return {
        update(time, view) {
            hanging.forEach(({ pivot, width }, i) => {
                pivot.visible = Math.abs(pivot.position.x - view.x) <= view.halfWidth(pivot.position.z) + width / 2;
                if (pivot.visible) pivot.rotation.z = Math.sin(time * .76 + i * 1.4) * (i < 3 ? .017 : .048);
            });
        }
    };
}
