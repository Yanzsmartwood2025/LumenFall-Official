export const ACTION_CLIPS = {
    slide: { cols: 7, rows: 2, first: 3, fps: 14 },
    melee: { cols: 8, fps: 10 },
    crawl: { cols: 9 },
    'jump-keys': { cols: 2 },
    landing: { cols: 4 },
    runstop: { cols: 4 },
    'double-jump': { cols: 8, fps: 16 },
    lever: { cols: 8, fps: 13 },
    'hurt-front': { cols: 9, fps: 11 },
    'hurt-back': { cols: 10, fps: 12 },
    charge: { cols: 8 },
    crouch: { cols: 8 },
    'idle-gesture': { cols: 8 },
};

// The plant happens quickly; the last pose holds into the idle silhouette.
export function runStopFrame(seconds) {
    if (seconds >= .22) return null;
    if (seconds < .04) return 0;
    if (seconds < .09) return 1;
    return seconds < .15 ? 2 : 3;
}

export const IDLE_REST_FRAME = 7;
export const IDLE_GESTURES = [
    // A quick glance upward with the actual look held, then settle.
    [[0, .30], [1, 1.30], [2, .40], [IDLE_REST_FRAME, .28]],
    // Lead the hand to the chin, pause, then lower the hand.
    [[3, .32], [4, .36], [5, 1.72], [6, .44], [IDLE_REST_FRAME, .28]],
];

export function idleGestureFrame(index, elapsed) {
    for (const [frame, duration] of IDLE_GESTURES[index]) {
        if (elapsed < duration) return frame;
        elapsed -= duration;
    }
    return null;
}

export const MELEE_STAGES = [
    { first: 0, last: 3, impact: 2, right: [139, 106], left: [48, 104], damage: .4375, reach: 2.75 },
    { first: 4, last: 5, impact: 5, right: [142, 101], left: [51, 102], damage: .5, reach: 2.8 },
    { first: 6, last: 7, impact: 6, right: [149, 107], left: [43, 105], damage: .625, reach: 3.05 },
];

export const CHARGE_POSE = 6;
const CHARGE_ENTER_SECONDS = .44;
const CHARGE_EXIT_SECONDS = .33;

// The end frame is the neutral reset in the artist's strip. Rewind from the
// actual held pose so releasing mid-windup also has a continuous exit.
export function chargeFrame(elapsed, fromFrame = null) {
    if (fromFrame === null) return Math.min(CHARGE_POSE, Math.floor(elapsed * (CHARGE_POSE + 1) / CHARGE_ENTER_SECONDS));
    return Math.max(0, fromFrame - Math.floor(elapsed * (CHARGE_POSE + 1) / CHARGE_EXIT_SECONDS));
}

export function loadActionTextures(THREE, loader) {
    return Object.fromEntries(Object.entries(ACTION_CLIPS).map(([name, { cols, rows = 1 }]) => {
        const textures = ['right', 'left'].map(direction => {
            const revision = name === 'idle-gesture' ? '?v=idle-directional' : '';
            const texture = loader.load(`assets/sprites/aligned/joziel-${name}-${direction}.webp${revision}`);
            texture.minFilter = texture.magFilter = THREE.NearestFilter;
            texture.generateMipmaps = false;
            texture.repeat.set(1 / cols, 1 / rows);
            return texture;
        });
        return [name, textures];
    }));
}

export function actionTexture(textures, name, left, frame) {
    const { cols, rows = 1 } = ACTION_CLIPS[name];
    const texture = textures[name][Number(left)];
    texture.offset.set(frame % cols / cols, (rows - 1 - Math.floor(frame / cols)) / rows);
    return texture;
}

export function createSlideEffects(THREE, playerMesh) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(.35, 'rgba(255,255,255,.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
    const map = new THREE.CanvasTexture(canvas);
    const group = new THREE.Group();
    group.name = 'joziel-slide-vfx';
    playerMesh.add(group);

    function makeParticle(color, blending) {
        const material = new THREE.SpriteMaterial({ map, color, blending, depthWrite: false, transparent: true });
        const sprite = new THREE.Sprite(material);
        sprite.visible = false;
        group.add(sprite);
        return sprite;
    }
    const flash = makeParticle(0xffffff, THREE.AdditiveBlending);
    const dust = Array.from({ length: 6 }, () => ({
        sprite: makeParticle(0xb6b1a8, THREE.NormalBlending), age: 1, worldX: 0, worldY: 0,
    }));
    let next = 0;
    let untilPuff = 0;

    return {
        update(dt, contact) {
            flash.visible = Boolean(contact);
            if (contact) {
                flash.position.set(contact.x, contact.y, .09);
                flash.scale.set(.42, .15, 1);
                flash.material.opacity = .65;
                untilPuff -= dt;
                if (untilPuff <= 0) {
                    const puff = dust[next];
                    next = (next + 1) % dust.length;
                    puff.age = 0;
                    puff.worldX = playerMesh.position.x + contact.x * playerMesh.scale.x;
                    puff.worldY = playerMesh.position.y + contact.groundY * playerMesh.scale.y;
                    puff.direction = contact.direction;
                    untilPuff = .052;
                }
            } else {
                untilPuff = 0;
            }
            for (const puff of dust) {
                if (puff.age >= .36) continue;
                puff.age += dt;
                puff.sprite.visible = puff.age < .36;
                puff.sprite.position.set(
                    (puff.worldX - playerMesh.position.x) / playerMesh.scale.x - puff.direction * puff.age,
                    (puff.worldY - playerMesh.position.y) / playerMesh.scale.y + .05 + puff.age * .95,
                    .10,
                );
                puff.sprite.scale.set(.23 + puff.age, .14 + puff.age * .6, 1);
                puff.sprite.material.opacity = Math.max(0, .34 * (1 - puff.age / .36));
            }
        },
        reset() {
            untilPuff = 0;
            flash.visible = false;
            for (const puff of dust) {
                puff.age = 1;
                puff.sprite.visible = false;
            }
        },
    };
}

export function createCombatEffects(THREE, playerMesh) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const context = canvas.getContext('2d');
    context.lineCap = 'round';
    context.strokeStyle = '#effaff';
    context.shadowColor = '#bceaff';
    context.shadowBlur = 9;
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(26, 20);
    context.bezierCurveTo(52, 16, 78, 43, 71, 54);
    context.bezierCurveTo(65, 66, 44, 76, 27, 74);
    context.stroke();
    const waveMap = new THREE.CanvasTexture(canvas);

    const glow = document.createElement('canvas');
    glow.width = glow.height = 64;
    const glowContext = glow.getContext('2d');
    const gradient = glowContext.createRadialGradient(32, 32, 0, 32, 32, 31);
    gradient.addColorStop(0, 'rgba(255,255,255,.94)');
    gradient.addColorStop(.3, 'rgba(255,255,255,.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    glowContext.fillStyle = gradient;
    glowContext.fillRect(0, 0, 64, 64);
    const glowMap = new THREE.CanvasTexture(glow);

    function sprite(map) {
        const material = new THREE.SpriteMaterial({
            map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
        });
        const result = new THREE.Sprite(material);
        result.visible = false;
        playerMesh.add(result);
        return result;
    }

    const waves = Array.from({ length: 3 }, () => ({ arc: sprite(waveMap), spark: sprite(glowMap), life: 0 }));
    const pickup = sprite(glowMap);
    let pickupLife = 0;
    let cursor = 0;
    return {
        strike(x, y, facing, low = false) {
            const wave = waves[cursor];
            cursor = (cursor + 1) % waves.length;
            wave.x = x;
            wave.y = y;
            wave.facing = facing;
            wave.low = low;
            wave.life = low ? .17 : .21;
            wave.arc.material.rotation = facing < 0 ? Math.PI : 0;
            wave.arc.position.set(x, y, .22);
            wave.spark.position.set(x, y, .24);
            wave.arc.scale.set(.48, low ? .28 : .65, 1);
            wave.spark.scale.setScalar(.48);
            wave.arc.material.opacity = .88;
            wave.spark.material.opacity = .85;
            wave.arc.visible = wave.spark.visible = true;
        },
        collect(color) {
            pickup.material.color.setHex(color);
            pickup.position.set(0, 1.4, .23);
            pickup.scale.setScalar(.8);
            pickup.material.opacity = .58;
            pickup.visible = true;
            pickupLife = .18;
        },
        update(dt) {
            for (const wave of waves) {
                if (wave.life <= 0) continue;
                wave.life -= dt;
                const remaining = Math.max(0, wave.life / (wave.low ? .17 : .21));
                const t = 1 - remaining;
                wave.arc.position.x = wave.x + wave.facing * t * (wave.low ? .53 : .9);
                wave.arc.scale.set(.48 + t * .78, (wave.low ? .28 : .65) + t * .36, 1);
                wave.arc.material.opacity = .9 * remaining;
                wave.spark.material.opacity = remaining ** 3;
                wave.arc.visible = wave.spark.visible = remaining > 0;
            }
            if (pickupLife <= 0) return;
            pickupLife -= dt;
            const remaining = Math.max(0, pickupLife / .18);
            pickup.material.opacity = .58 * remaining;
            pickup.scale.setScalar(.8 + (1 - remaining) * .65);
            pickup.visible = remaining > 0;
        },
        reset() {
            pickupLife = 0;
            pickup.visible = false;
            for (const wave of waves) {
                wave.life = 0;
                wave.arc.visible = wave.spark.visible = false;
            }
        },
    };
}
