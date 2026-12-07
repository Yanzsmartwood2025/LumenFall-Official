import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACTION_CLIPS, runStopFrame } from '../Lumenfall-juego/js/joziel-actions.js';

test('brake runs once then returns control to the idle renderer',()=>{
    assert.equal(ACTION_CLIPS.runstop.cols,4);
    assert.deepEqual([0,.04,.09,.15,.21,.22,2].map(runStopFrame),[0,1,2,3,3,null,null]);
});
test('left and right ship as different four-frame source atlases',()=>{
    const get = side => fs.readFileSync(new URL('../Lumenfall-juego/assets/sprites/aligned/joziel-runstop-'+side+'.webp',import.meta.url));
    const left = get('left'), right=get('right');
    for (const file of [left,right]) {
        assert.equal(file.subarray(8,12).toString(),'WEBP');
        assert.ok(file.length < 60_000);
    }
    assert.notDeepEqual(left,right);
});
