const terrace = (id, x0, x1, y0) => ({ id, x0, x1, y0, y1: y0 });

export const DOOR_I_INTERIORS = {
    door_i_shaft: {
        name: { es: 'Pozo de cadenas', en: 'Chain shaft' }, art: 'shaft',
        terrain: { minX: -10, maxX: 8, entryX: -7.25, upper: [], ground: [
            terrace('shaft-landing', -10, -2.5, 9.4),
            terrace('lift-deck', -2.5, 2.5, 9.4),
            terrace('shaft-edge', 2.5, 8, 9.4)
        ] },
        doors: [
            { x: -7.8, to: 'room_1', spawn: 92.25, material: 'oak' }
        ],
        torches: [-5.1, 5.8],
        lift: { x: 0, width: 5, drop: 7.3, to: 'door_i_vestibule', spawn: -8.5 }
    },
    door_i_vestibule: {
        name: { es: 'Vestíbulo subterráneo', en: 'Underground vestibule' }, art: 'vestibule',
        terrain: { minX: -12, maxX: 12, entryX: -8.5, upper: [], ground: [
            terrace('vestibule-west', -12, -4, 2.4),
            { id: 'vestibule-stair', x0: -4, x1: 3, y0: 2.4, y1: 4.2, steps: 5 },
            terrace('vestibule-east', 3, 12, 4.2)
        ] },
        doors: [
            { x: -9.6, to: 'door_i_shaft', spawn: -5.7, material: 'iron' },
            { x: 9.3, to: 'door_i_lab', spawn: -9, material: 'oak' }
        ],
        torches: [-6.1, 4.8, 8.3]
    },
    door_i_lab: {
        name: { es: 'Laboratorio alquímico', en: 'Alchemy laboratory' }, art: 'laboratory',
        terrain: { minX: -13, maxX: 13, entryX: -9, upper: [
            terrace('lab-step', -.9, 2.4, 3.82)
        ], ground: [terrace('lab-floor', -13, 13, 2.5)] },
        doors: [
            { x: -10, to: 'door_i_vestibule', spawn: 7.4, material: 'oak' },
            { x: 10, to: 'door_i_cistern', spawn: -11.7, material: 'iron' }
        ],
        torches: [-8.1, -2.7, 4.3, 8.1]
    },
    door_i_cistern: {
        name: { es: 'Cisterna rota', en: 'Broken cistern' }, art: 'cistern',
        terrain: { minX: -15, maxX: 15, entryX: -11.7, upper: [], ground: [
            terrace('cistern-entry', -15, -7, 3.2),
            terrace('wooden-bridge', -7, 1, 3.2),
            terrace('cistern-recovery', 1, 5.1, 1.1),
            terrace('cistern-island', 5.1, 9, 3.45),
            { id: 'cistern-step', x0: 9, x1: 15, y0: 3.45, y1: 5.1, steps: 5 }
        ] },
        doors: [{ x: -13, to: 'door_i_lab', spawn: 8.1, material: 'iron' }],
        torches: [-10.5, 7.5, 11.2]
    }
};
