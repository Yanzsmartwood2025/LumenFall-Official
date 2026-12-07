import test from 'node:test';
import assert from 'node:assert/strict';
import {createDoorICipher} from '../Lumenfall-juego/js/levels/door-i-cipher.js';
import {createDoorIEncounters,createMirrorShadow} from '../Lumenfall-juego/js/levels/door-i-encounters.js';
import {DOOR_I_INTERIORS} from '../Lumenfall-juego/js/levels/door-i-interiors.js';
import {groundAt} from '../Lumenfall-juego/js/levels/modular-terrain.js';
test('cipher order blocks only forward progress; the lab remains reachable',()=>{
 const x=createDoorICipher();
 assert.equal(x.use('stone'),'cipherReset');
 assert.equal(x.locked('door_i_cistern','door_i_crawl'),true);
 assert.equal(x.locked('door_i_cistern','door_i_lab'),false);
 assert.equal(x.use('clue'),'cipherClue');
 assert.equal(x.use('water'),'cipherWater');
 assert.equal(x.use('stone'),'cipherOpen');
 assert.equal(x.locked('door_i_cistern','door_i_crawl'),false);
});
test('all fight spawn points have solid ground; defeat opens the arena exit once',()=>{
 const x=createDoorIEncounters();
 for(const room of ['door_i_lab','door_i_gallery','door_i_arena'])
  for(const f of x.spawns(room))assert.ok(Number.isFinite(groundAt(f.x,DOOR_I_INTERIORS[room].terrain)));
 assert.equal(x.returnLocked('door_i_arena','door_i_return',true),false);
 assert.equal(x.returnLocked('door_i_arena','door_i_return',false),true);
 assert.equal(x.returnLocked('door_i_arena','door_i_gallery',false),false);
 x.defeated('mirror-shadow');
 assert.equal(x.spawns('door_i_arena').length,0);
 assert.equal(x.returnLocked('door_i_arena','door_i_return',false),false);
});
test('crossing behind the shadow during the windup avoids the hit',()=>{
 const x=createMirrorShadow(16);let phase;
 for(let j=0;j<12;j++) phase=x(.08,2,0,16);
 assert.equal(phase.state,'windup');
 let hits=0;
 for(let j=0;j<18;j++)hits+=Number(x(.08,-2,0,16).strike);
 assert.equal(hits,0);
});

import {readDoorIBook,writeDoorIBook} from '../Lumenfall-juego/js/levels/door-i-checkpoints.js';
test('cloud book preserves other progress and restores only allowlisted room at fixed position',async()=>{
 let sent;
 const auth={currentUser:{uid:'test'},readProgress:async()=>({otherDoor:{already:true}}),saveProgress:async arg=>{sent=arg;return {success:true}}};
 const result=await writeDoorIBook(auth,'gallery',{flags:{lever:true,doorOpen:true},cipherSolved:true,defeated:['mirror-shadow','bad','mirror-shadow']});
 assert.equal(result.success,true);
 assert.deepEqual(sent.progress.otherDoor,{already:true});
 const saved=readDoorIBook(sent.progress);
 assert.equal(saved.spawn.level,'door_i_gallery');
 assert.equal(saved.spawn.x,-9.5);
 assert.equal(saved.cipherSolved,true);
 assert.deepEqual(saved.defeated,['mirror-shadow']);
 assert.equal(readDoorIBook({doorICheckpoint:{version:1,book:'__proto__'}}),null);
 await writeDoorIBook(auth,'gallery',{}, {temporary:true});
 assert.equal((await writeDoorIBook({...auth,readProgress:async()=>null},'gallery',{})).success,false);
});
import {isGuestDoorIPreview} from '../Lumenfall-juego/js/levels/door-i-preview.js';
test('guest module links never unlock production or production live mode',()=>{
 const branch='lumen-fall-official-git-feat-pu-d65913-juan-s-projects-001ec0d9.vercel.app';
 assert.equal(isGuestDoorIPreview(new URL('https://'+branch+'/?guest=1&module=20')),true);
 assert.equal(isGuestDoorIPreview(new URL('https://'+branch+'/?guest=1&mode=live')),false);
 assert.equal(isGuestDoorIPreview(new URL('https://lumen-fall-official.vercel.app/?guest=1&module=20')),false);
 assert.equal(isGuestDoorIPreview(new URL('https://'+branch+'.example.com/?guest=1')),false);
});
