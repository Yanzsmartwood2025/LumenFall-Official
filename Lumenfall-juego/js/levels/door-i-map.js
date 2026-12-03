import { DOOR_I_INTERIORS } from './door-i-interiors.js';

export const DOOR_I_ROUTE = Object.freeze({
    bridgeStart: 39,
    bridgeEnd: 51,
    terraceStart: 56,
    passageStart: 71,
    woodDoorX: 89,
    end: 95
});

const exterior = (es, en, x) => ({ es, en, x, level: 'room_1' });
const interior = (level, es, en, x, dock) => ({
    level, es: es || DOOR_I_INTERIORS[level].name.es, en: en || DOOR_I_INTERIORS[level].name.en,
    x: x ?? DOOR_I_INTERIORS[level].terrain.entryX, dock
});

export const DOOR_I_MODULES = [
    exterior('Umbral', 'Threshold', -24),
    exterior('Calabozo', 'Dungeon', 0),
    exterior('Gradas del barranco', 'Ravine stairs', 33.5),
    exterior('Puente de madera', 'Wooden bridge', 45),
    exterior('Repisa inferior', 'Lower ledge', 53.5),
    exterior('Mirador', 'Lookout', 62),
    exterior('Bloques de salto', 'Jumping blocks', 72),
    exterior('Reja de hierro', 'Iron return gate', 75.8),
    exterior('Palanca', 'Lever', 78.75),
    exterior('Puerta de madera', 'Wooden gate', 86.8),
    interior('door_i_shaft', 'Descanso del ascensor', 'Lift landing', -7.25),
    interior('door_i_shaft', 'Ascensor de cadenas', 'Chain lift', 0, 'upper'),
    interior('door_i_vestibule'),
    interior('door_i_lab'),
    interior('door_i_cistern'),
    interior('door_i_crawl'),
    interior('door_i_gallery'),
    interior('door_i_arena'),
    interior('door_i_return'),
    interior('door_i_tower')
];

export function doorIModuleAt(level, x, dock) {
    if (level === 'door_i_shaft') return dock === 'lower' || x >= -2.5 ? 12 : 11;
    if (level !== 'room_1') {
        const index = DOOR_I_MODULES.findIndex(module => module.level === level);
        return index < 0 ? null : index + 1;
    }
    const boundaries = [-18, 30, DOOR_I_ROUTE.bridgeStart, DOOR_I_ROUTE.bridgeEnd,
        DOOR_I_ROUTE.terraceStart, DOOR_I_ROUTE.passageStart, 74.5, 77, 83.1, Infinity];
    return boundaries.findIndex(boundary => x < boundary) + 1;
}

const labels = {
    es: {
        map: 'Mapa', options: 'Opciones', title: 'Mapa antiguo', found: 'Encontraste un mapa antiguo',
        unseen: 'Por descubrir', open: 'Abierta', here: 'Estás aquí', latch: 'Pestillo cerrado', close: 'Cerrar mapa'
    },
    en: {
        map: 'Map', options: 'Options', title: 'Ancient map', found: 'You found an ancient map',
        unseen: 'Unexplored', open: 'Open', here: 'You are here', latch: 'Latched', close: 'Close map'
    }
};

export function createDoorIMap({ pause, menu, language, location, passageOpen, returnOpen, visited }) {
    const options = document.getElementById('game-options');
    const button = document.getElementById('open-door-i-map');
    const dialog = document.getElementById('door-i-map');
    const close = dialog.querySelector('button');
    const optionsHead = document.getElementById('pause-menu');
    const rooms = dialog.querySelector('.door-i-map-route');
    const template = rooms.querySelector('[data-map-room]');
    rooms.replaceChildren(...DOOR_I_MODULES.map(() => template.cloneNode(true)));
    let acquired = false;
    let origin = null;

    function refresh() {
        const copy = labels[language()] || labels.es;
        options.setAttribute('aria-label', copy.options);
        button.textContent = copy.map;
        button.disabled = !acquired;
        close.textContent = copy.close;
        const current = location();
        dialog.querySelectorAll('[data-map-room]').forEach((room, index) => {
            const module = DOOR_I_MODULES[index];
            const number = index + 1;
            const isCurrent = number === current;
            const known = module.level === 'room_1' || visited.has(module.level);
            const locked = (number === 8 && !returnOpen()) || (number === 10 && !passageOpen());
            room.querySelector('strong').textContent =
                `${String(number).padStart(2, '0')} · ${module[language()] || module.es}`;
            const status = locked ? copy.latch : copy.open;
            room.querySelector('span').textContent = !known ? copy.unseen : isCurrent
                ? (status === copy.latch ? `${copy.here} · ${status}` : copy.here) : locked ? status : '';
            room.classList.toggle('unexplored', !known);
            if (isCurrent) room.setAttribute('aria-current', 'location');
            else room.removeAttribute('aria-current');
        });
        return copy;
    }

    function open(found) {
        if (!acquired || dialog.open) return;
        const copy = refresh();
        dialog.querySelector('h2').textContent = found ? copy.found : copy.title;
        origin = found ? optionsHead.querySelector('#resume-button') : button;
        dialog.showModal();
    }

    button.addEventListener('click', () => open(false));
    options.addEventListener('click', () => {
        if (!dialog.open) menu();
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => origin?.focus());
    return {
        get open() { return dialog.open; },
        refresh,
        enableOptions() { refresh(); options.hidden = false; },
        acquire({ announce = true } = {}) {
            if (acquired) return;
            acquired = true;
            if (announce) {
                pause();
                open(true);
            } else refresh();
        }
    };
}
