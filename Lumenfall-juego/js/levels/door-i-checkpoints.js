const CHECKPOINT_KEY = 'doorICheckpoint';
export const DOOR_I_BOOKS = Object.freeze({
    vestibule: Object.freeze({ id:'vestibule', level:'door_i_vestibule', x:-7.1 }),
    gallery: Object.freeze({ id:'gallery', level:'door_i_gallery', x:-9.5 })
});
const keys=['lever','doorOpen','returnOpen','firstFlame','roomCleared','oldMap'];
const allowedEnemies=new Set(['lab-stalker','gallery-west','gallery-east','mirror-shadow']);

export function readDoorIBook(payload){
    const e=payload?.[CHECKPOINT_KEY];
    if(e?.version!==1 || typeof e.book!=='string'||!Object.hasOwn(DOOR_I_BOOKS,e.book)) return null;
    const flags=Object.fromEntries(keys.map(k=>[k,e.flags?.[k]===true]));
    flags.doorOpen=flags.doorOpen&&flags.lever;
    const defeated=[...new Set(Array.isArray(e.defeated)?e.defeated.filter(id=>allowedEnemies.has(id)):[])];
    return {spawn:DOOR_I_BOOKS[e.book],flags,cipherSolved:e.cipherSolved===true,defeated};
}

export async function writeDoorIBook(auth,bookId,state,{temporary=false}={}){
    if(temporary)return {success:false,reason:'temporary'};
    if(!auth?.currentUser?.uid||!Object.hasOwn(DOOR_I_BOOKS,bookId))return {success:false,reason:'login'};
    try {
        const uid=auth.currentUser.uid;
        const progress=await auth.readProgress?.();
        if(!progress||typeof progress!=='object'||Array.isArray(progress)||auth.currentUser?.uid!==uid)
            return {success:false,reason:'network'};
        const flags=Object.fromEntries(keys.map(k=>[k,state.flags?.[k]===true]));
        const defeated=[...new Set((state.defeated||[]).filter(id=>allowedEnemies.has(id)))];
        const result=await auth.saveProgress({progress:{...progress,[CHECKPOINT_KEY]:{
            version:1,book:bookId,flags,cipherSolved:state.cipherSolved===true,defeated
        }}});
        return {success:result?.success===true,reason:result?.success===true?null:'network'};
    }catch{return {success:false,reason:'network'};}
}
