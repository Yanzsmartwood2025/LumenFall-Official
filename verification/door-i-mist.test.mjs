import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDoorIMist, doorIMistVisibility } from '../Lumenfall-juego/js/levels/door-i-mist.js';

const near = {x:12,z:4,width:8,height:3,y:1,strength:.3,speed:-.5,name:'near'};
const detail = {...near,name:'detail',desktopOnly:true};
const view = x => ({x,halfWidth:z => z===4?6:10});
const make = options => {
    const THREE = {
        PlaneGeometry:class{},
        Color:class{},
        ShaderMaterial:class {constructor(options){Object.assign(this,options);}},
        Mesh:class {constructor(geometry,material) {
            this.geometry=geometry;
            this.material=material;
            this.position={set(){}};
            this.scale={set(){}};
        }}
    };
    const meshes=[];
    const group={add(mesh){meshes.push(mesh);}};
    const scene=buildDoorIMist(THREE,group,r=>r,[near,detail],options);
    return {meshes,scene};
};
test('rejects invisible mist bands without chopping them at the viewport edge',()=>{
    assert.equal(doorIMistVisibility(near, view(22.5)),true);
    assert.equal(doorIMistVisibility(near, view(22.6)),false);
});
test('compact mode omits decorative pass; reduced motion still displays a static mist',()=>{
    const {meshes,scene}=make({compact:true,reduced:true});
    assert.equal(meshes.length,1);
    scene.update(5,view(12),1);
    assert.equal(meshes[0].visible,true);
    assert.equal(meshes[0].material.depthWrite,false);
    assert.equal(meshes[0].material.uniforms.mistTime.value,0);
    assert.equal(meshes[0].material.uniforms.flash.value,0);
    scene.update(6,view(60));
    assert.equal(meshes[0].visible,false);
});
test('desktop bands reuse geometry and animate opposite directions independently',()=>{
    const {meshes,scene}=make();
    assert.equal(meshes[0].geometry,meshes[1].geometry);
    scene.update(6,view(12),.33);
    assert.equal(meshes[0].material.uniforms.mistTime.value,-3);
    assert.equal(meshes[0].material.uniforms.flash.value,.33);
});
