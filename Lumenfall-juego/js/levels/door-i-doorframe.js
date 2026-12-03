export function buildDoorMasonry(THREE, group, own, { x, y, z, width, height, stone, recess, sideWidth = 1.5, topHeight = 2.7 }) {
    const wall = new THREE.Group();
    wall.name = 'door-i-masonry-surround';
    wall.position.set(x,y,z);
    group.add(wall);
    function block(w, h, d, px, py, pz, material, tiled = true) {
        const geometry = own(new THREE.BoxGeometry(w,h,d));
        if (tiled) {
            const uv = geometry.attributes.uv;
            for (let i=0; i<uv.count; i++) {
                const face = Math.floor(i/4);
                uv.setXY(i,uv.getX(i)*(face < 2 ? d : w)/2.1,
                    uv.getY(i)*(face === 2 || face === 3 ? d : h)/2.1);
            }
        }
        const mesh = new THREE.Mesh(geometry,material);
        mesh.position.set(px,py,pz);
        wall.add(mesh);
    }
    for (const sign of [-1,1]) {
        block(sideWidth,height+topHeight,1.57,sign*(width/2+sideWidth/2), (height+topHeight)/2,-.72,stone);
        block(.24,height+.19,.32,sign*(width/2+.08),(height+.19)/2,.02,stone);
    }
    block(width+sideWidth*1.96,topHeight,1.66,0,height+topHeight/2,-.71,stone);
    block(width+.48,.28,.48,0,height+.11,.02,stone);
    block(width+.11,height+.12,.20,0,height/2,-1.44,recess,false);
    return wall;
}
