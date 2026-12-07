// The clue is in the lab. The two physical controls are in the next room.
export const DOOR_I_CIPHER_FIXTURES = {
    door_i_lab: [{ id:'clue', x:-5.9 }],
    door_i_cistern: [{ id:'stone', x:-9.8 },{ id:'water', x:7.3 }]
};

export function createDoorICipher(){
    let order=0;
    return {
        use(id) {
            if (id==='clue') return 'cipherClue';
            if (order===2) return 'cipherOpen';
            if (id==='water'){order=1;return 'cipherWater';}
            if (id==='stone'&&order===1){order=2;return 'cipherOpen';}
            if (id==='stone'){order=0;return 'cipherReset';}
            return null;
        },
        get solved(){return order===2;},
        restore(open){order=open===true?2:0;},
        locked(from,to,showcase=false){
            return !showcase&&from==='door_i_cistern'&&to==='door_i_crawl'&&order!==2;
        }
    };
}
