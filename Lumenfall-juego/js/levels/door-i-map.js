export const DOOR_I_ROUTE = Object.freeze({
    bridgeStart: 39,
    bridgeEnd: 51,
    terraceStart: 56,
    passageStart: 71,
    woodDoorX: 89,
    end: 95
});

const labels = {
    es: {
        map: 'Mapa', options: 'Opciones', title: 'Mapa antiguo', found: 'Encontraste un mapa antiguo',
        rooms: ['Calabozo', 'Puente de madera', 'Mirador del bosque', 'Paso de las puertas'],
        open: 'Abierta', here: 'Estás aquí', latch: 'Pestillo cerrado', close: 'Cerrar mapa'
    },
    en: {
        map: 'Map', options: 'Options', title: 'Ancient map', found: 'You found an ancient map',
        rooms: ['Dungeon', 'Wooden bridge', 'Forest overlook', 'Door passage'],
        open: 'Open', here: 'You are here', latch: 'Latched', close: 'Close map'
    }
};

export function createDoorIMap({ pause, menu, language, location, passageOpen }) {
    const options = document.getElementById('game-options');
    const button = document.getElementById('open-door-i-map');
    const dialog = document.getElementById('door-i-map');
    const close = dialog.querySelector('button');
    const optionsHead = document.getElementById('pause-menu');
    let acquired = false;
    let origin = null;

    function refresh() {
        const copy = labels[language()] || labels.es;
        options.textContent = copy.options;
        button.textContent = copy.map;
        button.disabled = !acquired;
        close.textContent = copy.close;
        const current = location();
        dialog.querySelectorAll('[data-map-room]').forEach((room, index) => {
            room.querySelector('strong').textContent = copy.rooms[index];
            const status = index === 3 && !passageOpen() ? copy.latch : copy.open;
            room.querySelector('span').textContent = index === current
                ? (status === copy.latch ? `${copy.here} · ${status}` : copy.here) : status;
            if (index === current) room.setAttribute('aria-current', 'location');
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
        acquire() {
            if (acquired) return;
            acquired = true;
            pause();
            open(true);
        }
    };
}
