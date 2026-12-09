const BOSS = 'mirror-shadow';
export const DOOR_I_ENCOUNTERS = {
    door_i_lab: [{ id: 'lab-stalker', x: 4.8, min: 2.8, max: 9.2, hp: 8, range: 6.5 }],
    door_i_gallery: [
        { id: 'gallery-west', x: -6.6, min: -10.9, max: -5.3, hp: 10, range: 5.4 },
        { id: 'gallery-east', x: 6.3, min: 3.3, max: 11.6, hp: 11, range: 6.3 }
    ],
    door_i_arena: [{ id: BOSS, x: 4, min: -5.6, max: 7.6, hp: 16, range: 9, boss: true }]
};

export function createDoorIEncounters(){
    const defeated = new Set();
    return {
        spawns: room => (DOOR_I_ENCOUNTERS[room] || []).filter(x => !defeated.has(x.id)),
        defeated(id) { defeated.add(id); },
        snapshot:()=>[...defeated],
        restore(ids){defeated.clear();for(const id of ids)defeated.add(id);},
        returnLocked: (from, to, showcase) => !showcase && from === 'door_i_arena' &&
            to === 'door_i_return' && !defeated.has(BOSS)
    };
}

// Windup locks direction. A late dodge cancels damage, never the animation.
export function createMirrorShadow(hp){
    let state = 'wait', clock = .8, direction = -1;
    return (dt, dx, dy, health) => {
        clock -= Math.min(.09, Math.max(dt,0));
        const close = Math.abs(dx) < 3.1 && Math.abs(dy) < 1.4;
        const urgent = health <= hp*.5;
        const move = state==='wait' && Math.abs(dx)>2.5 && Math.abs(dx)<10 ? Math.sign(dx)*(urgent?2.6:2) : 0;
        let strike = false;
        if (state==='recover' && clock<=0) state='wait';
        if (state==='wait' && close && clock<=0){state='windup';clock=urgent?.48:.70;direction=Math.sign(dx)||direction;}
        else if (state==='windup' && clock<=0){
            strike = close && dx*direction >= -.16;
            state='recover';clock=urgent?.82:1.10;
        }
        return {state,move:state==='wait'?move:0,direction:state==='wait'?Math.sign(dx)||direction:direction,strike,urgent};
    };
}
