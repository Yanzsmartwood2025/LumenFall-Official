const exactBranchHost = 'lumen-fall-official-git-feat-pu-d65913-juan-s-projects-001ec0d9.vercel.app';
const previewHosts = [
    /^(?:[a-z0-9-]+\.)?lumenfall-puerta-i-pruebas\.pages\.dev$/,
    /^lumenfall-puerta-i(?:-[a-z0-9-]+)?\.vercel\.app$/
];
export const isLocalDoorIPreview = host => host === 'localhost' || host === '127.0.0.1';
export const isHostedDoorIPreview = host => host === exactBranchHost || previewHosts.some(pattern=>pattern.test(host));
export function isGuestDoorIPreview(url){
    const params=new URLSearchParams(url.search);
    return params.get('mode')!=='live' && params.get('guest')==='1'
        && (isLocalDoorIPreview(url.hostname)||isHostedDoorIPreview(url.hostname));
}
export const terrainPreview = typeof location !== 'undefined' && isGuestDoorIPreview(location);
