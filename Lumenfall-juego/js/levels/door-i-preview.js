const previewHosts = [
    /^(?:[a-z0-9-]+\.)?lumenfall-puerta-i-pruebas\.pages\.dev$/,
    /^lumenfall-puerta-i(?:-[a-z0-9-]+)?\.vercel\.app$/,
    /^(?:localhost|127\.0\.0\.1)$/
];

export const terrainPreview = previewHosts.some(pattern => pattern.test(location.hostname))
    && new URLSearchParams(location.search).get('guest') === '1';
