const key = new URLSearchParams(window.location.search).get('mode') === 'live'
    ? 'lumenfall-live-settings'
    : 'lumenfall-game-settings';
const volume = (value, fallback) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;

export function readGameSettings() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { /* Storage may be unavailable. */ }
    return {
        language: saved.language === 'en' ? 'en' : 'es',
        vibration: [0, 1, 2].includes(saved.vibration) ? saved.vibration : 1,
        ambience: volume(saved.ambience, .75),
        effects: volume(saved.effects, .8),
        ambienceMuted: saved.ambienceMuted === true,
        effectsMuted: saved.effectsMuted === true
    };
}

export function saveGameSettings(settings) {
    try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Settings still apply for this session. */ }
}

export function connectedGamepad() {
    try { return Array.from(navigator.getGamepads?.() || []).find(gp => gp?.connected) || null; }
    catch { return null; }
}

export function hapticsAvailable(useGamepad) {
    const motor = connectedGamepad()?.vibrationActuator;
    return (useGamepad && typeof motor?.playEffect === 'function') || typeof navigator.vibrate === 'function';
}

export async function pulseHaptics(level, useGamepad, duration, strong = .8, weak = .8) {
    if (level === 0) return 'off';
    const strength = level === 1 ? .50 : 1;
    if (useGamepad) {
        const motor = connectedGamepad()?.vibrationActuator;
        if (typeof motor?.playEffect === 'function') {
            try {
                const result = await motor.playEffect('dual-rumble', {
                    startDelay: 0, duration, strongMagnitude: strong * strength, weakMagnitude: weak * strength
                });
                if (result === 'complete' || result === undefined) return 'gamepad';
            } catch { /* Fall back to the device if the controller rejects its effect. */ }
        }
    }
    if (typeof navigator.vibrate === 'function') {
        try { if (navigator.vibrate(Math.max(16, Math.round(duration * strength)))) return 'device'; }
        catch { /* Some embedded browsers expose the function but block it. */ }
    }
    return 'unavailable';
}

export function stopHaptics() {
    try { navigator.vibrate?.(0); } catch { /* Device vibration may be restricted. */ }
    const motor = connectedGamepad()?.vibrationActuator;
    try { Promise.resolve(motor?.reset?.()).catch(() => {}); } catch { /* The controller may have disconnected. */ }
}
