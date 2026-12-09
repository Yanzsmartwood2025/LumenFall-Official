import test from 'node:test';
import assert from 'node:assert/strict';
import { impactBudget, surfaceOrigin, recoilTilt } from '../Lumenfall-juego/js/door-i-bluefire.js';

test('enemy impact follows the visible side without changing collision coordinates',()=>{
    const collision={x:5.5,y:3,z:2}, enemy={x:8,y:1,z:2};
    assert.deepEqual(surfaceOrigin(collision,enemy,1,.75,3),{x:7.25,y:3,z:2.17});
    assert.deepEqual(surfaceOrigin(collision,enemy,-1,.75,3),{x:8.75,y:3,z:2.17});
    assert.deepEqual(collision,{x:5.5,y:3,z:2});
    assert.deepEqual(surfaceOrigin(collision,null,1,.75,3),{x:5.5,y:3,z:2.10});
});
test('short recoil is directional and effects have a fixed mobile budget',()=>{
    assert.equal(impactBudget(true),6);
    assert.equal(impactBudget(false),12);
    assert.ok(recoilTilt(.17,1)<recoilTilt(.08,1));
    assert.ok(recoilTilt(.17,-1)>0);
    assert.equal(Math.abs(recoilTilt(0,1)),0);
});
