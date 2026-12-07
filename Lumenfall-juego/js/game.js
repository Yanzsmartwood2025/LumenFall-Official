import { createDoorIBlueFire, surfaceOrigin, recoilTilt } from './door-i-bluefire.js';
import { isLiveMode } from '../assets/js/auth-core.js';
import { DOOR_I_FIXTURE_X } from './levels/door-i-passage.js';
// --- src/game.js (Lógica Principal) ---
import { DOOR_I, DOOR_I_GATE_X, DOOR_I_GATE_DEPTH, JOZIEL_WALL_RADIUS, groundAt, resolveFeet, traceDoorITerrain, buildTerrain, hasHeadroom } from './levels/modular-terrain.js';
import { buildDoorIAtmosphere } from './levels/door-i-atmosphere.js';
import { createDoorIMap, DOOR_I_ROUTE, DOOR_I_MODULES, doorIModuleAt } from './levels/door-i-map.js';
import { readGameSettings, saveGameSettings, connectedGamepad, hapticsAvailable, pulseHaptics, stopHaptics } from './game-settings.js';
import { DOOR_I_INTERIORS } from './levels/door-i-interiors.js';
import { buildDoorIInterior } from './levels/build-door-i-interior.js';
import { readDoorIBook, writeDoorIBook } from './levels/door-i-checkpoints.js';
import { createDoorICipher } from './levels/door-i-cipher.js';
import { createDoorIEncounters, createMirrorShadow } from './levels/door-i-encounters.js';
import { terrainPreview } from './levels/door-i-preview.js';
import { ACTION_CLIPS, MELEE_STAGES, CHARGE_POSE, chargeFrame, loadActionTextures, actionTexture, createSlideEffects, createCombatEffects, IDLE_REST_FRAME, IDLE_GESTURES, idleGestureFrame, runStopFrame } from './joziel-actions.js?v=5';

let modularTerrain = null;
let doorIAtmosphere = null;
let doorIInterior = null;
const visitedDoorIModules = new Set();
let doorIMoanTimer = 0;
let savingDoorIBook=false;
let currentDoorIBook=null;
let doorIMapFound=false;
const doorICipher = createDoorICipher();
const doorIEncounters = createDoorIEncounters();
const doorIFixtures = { lever: false, doorOpen: false, returnOpen: false };
let doorIMoanIndex = 0;
let roomEncounterCuePlayed = false;
const DOOR_I_MOANS = [0, 1, 2, 3].map(index => 'door_i_moan_' + index);
function reportPreviewError(error) { if(!terrainPreview)return; const el=document.getElementById('terrain-preview-status'); if(el){el.hidden=false;el.textContent='Error de inicio: '+(error?.message||String(error));} }



        const BASE_CHARACTER_SCALE = 1.35;
        // Joziel was visually too large/bloated in gameplay. Keep all authored
        // sprite proportions but reduce the full character by exactly 10%.
        const PLAYER_SCALE = BASE_CHARACTER_SCALE * 0.90;
        // Enemies need to read as physically larger threats even after Joziel's
        // reduction. Keep this independent from PLAYER_SCALE so player tuning
        // never accidentally shrinks the monsters.
        const ENEMY_SCALE = BASE_CHARACTER_SCALE * 1.35;
        // Todos los personajes usan el mismo suelo lógico.  La coordenada es el
        // pivote de los pies, no el centro de la imagen.
        const GAMEPLAY_LANE_FOOT_Y = 0.8;
        const GAMEPLAY_LANE_Z = 2.0; // Forward lane closer to camera
        const CHARACTER_SPRITE_WIDTH = 4.2;
        const CHARACTER_SPRITE_HEIGHT = 4.2;

        // Palm coordinates in the aligned 192 px attack cells, at release.
        const SHOT_RELEASE = {
            left: { frame: 2, x: 27, y: 97 },
            right: { frame: 5, x: 153, y: 94 }
        };
        // Leading boot coordinates in each aligned slide cell that touches the ground.
        const SLIDE_BOOT = {
            right: [[165, 186], [174, 188], [175, 185], [156, 187]],
            left: [[32, 189], [41, 189], [36, 188], [43, 189]],
        };
        // Steady gait frames and horizontal corrections in atlas pixels.
        const JOZIEL_RUN_CYCLE = {
            left: [[5, 0], [6, -3], [7, 4], [8, 2], [9, -4], [10, 1]],
            right: [[3, 0], [4, -2], [5, -1], [6, 3], [7, 3], [8, -3]],
        };
        const RUN_DISTANCE_PER_FRAME = .9;
        const firstIdleGestureDelay = () => 6 + 4 * Math.random();
        const idleGestureInterval = () => 10 + 6 * Math.random();

        const assetUrls = {
            runningSprite: 'assets/sprites/aligned/joziel-run-right.webp',
            runningBackSprite: 'assets/sprites/aligned/joziel-run-left.webp',
            runningShadowSprite: 'assets/sprites/Joziel/Sombras-efectos/Sombra-correr_128.jpg',
            idleShadowSprite: 'assets/sprites/Joziel/Sombras-efectos/Idle-sombra_128.jpg',
            attackSprite: 'assets/sprites/aligned/joziel-shoot-right.webp',
            attackBackSprite: 'assets/sprites/aligned/joziel-shoot-left.webp',
            jumpSprite: 'assets/sprites/aligned/joziel-jump-right.webp',
            jumpBackSprite: 'assets/sprites/aligned/joziel-jump-left.webp',
            sparkParticle: 'assets/textures/vfx/chispa.jpg',
            wallTexture: 'assets/sprites/Ambiente/pared-calabozo.png',
            doorTexture: 'assets/sprites/Ambiente/puerta-calabozo.png',
            floorTexture: 'assets/sprites/Ambiente/piso-calabozo.png',
            torchTexture: 'assets/sprites/Ambiente/antorcha.png',
            specterTexture: 'assets/sprites/Enemigos/fantasma.png', // Mantenido para DecorGhost
            introImage: 'assets/ui/Intro.jpg',
            menuBackgroundImage: 'assets/ui/menu-principal.jpg',
            animatedEnergyBar: 'assets/ui/barra-de-energia.png',
            enemySprite: 'assets/sprites/Enemigos/enemigo-1.png?v=2',
            enemyX1Run: 'assets/sprites/Enemigos/Ataques-enemigo1/correr-1.png',
            enemyX1Attack: 'assets/sprites/Enemigos/Ataques-enemigo1/ataque-1.png',
            enemyX1Death: 'assets/sprites/Enemigos/Ataques-enemigo1/muerte-1.png',
            dustParticle: 'assets/textures/vfx/Polvo.png',
            projectileSprite: 'assets/sprites/VFX/VFX_Projectile_BluePlasma_Sheet.png',
            chargingAura: 'assets/sprites/VFX/VFX_Cast_Aura_Cylinder_Loop.png',
            blueFire: 'assets/textures/vfx/fuego-antorcha.jpg',
            healthEssence: 'assets/sprites/Items/Drops/Health/health_essence.png',
            energyEssence: 'assets/sprites/Items/Drops/Energy/energy_essence.png',
            soulFragment: 'assets/sprites/Items/Drops/Souls/soul_fragment.png'
        };

        const PIXELS_PER_UNIT = 64;

        // --- NEW FOLDER-BASED SCALING LOGIC ---
        function getScaleFromPath(path) {
            if (!path) return BASE_CHARACTER_SCALE;
            if (path.includes('/ui/')) return 1.0; // UI must not be scaled
            if (path.includes('/Joziel/')) return PLAYER_SCALE;
            if (path.includes('/Enemigos/Comunes/')) return ENEMY_SCALE;
            if (path.includes('/Enemigos/Elites/')) return BASE_CHARACTER_SCALE * 2.0;
            if (path.includes('/Enemigos/Jefes/')) return BASE_CHARACTER_SCALE * 3.5;
            if (path.includes('/Items/')) return BASE_CHARACTER_SCALE * 0.6;
            if (path.includes('/Enemigos/')) return ENEMY_SCALE;
            return BASE_CHARACTER_SCALE;
        }

        function calculateFrameSize(texture, cols, rows) {
            if (!texture.image) return { width: 1, height: 1 };
            const frameWidth = texture.image.width / cols;
            const frameHeight = texture.image.height / rows;
            return {
                width: frameWidth / PIXELS_PER_UNIT,
                height: frameHeight / PIXELS_PER_UNIT
            };
        }

        const totalIdleBackFrames = 6;
        const totalAttackFrames = 6;
        const totalAttackBackFrames = 6;
        const totalJumpFrames = 7;
        const totalSpecterFrames = 5; // Usado por DecorGhost
        const totalEnemyFrames = 10;
        const totalEnemyX1Frames = 10;
        const animationSpeed = 80;
        const idleAnimationSpeed = 150;
        const specterAnimationSpeed = 120;
        const moveSpeed = 0.2;
        const playableAreaWidth = 120;
        const roomDepth = 19;

        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffers = {};
        const audioSources = {};
        const gainNodes = {};

        // --- LUMENFALL AUDIO DIRECTOR ---
        // All sounds share one controlled Web Audio graph instead of connecting
        // directly to the speakers. This keeps simultaneous enemies from turning
        // into one clipped wall of sound.
        const masterCompressor = audioContext.createDynamicsCompressor();
        masterCompressor.threshold.value = -16;
        masterCompressor.knee.value = 14;
        masterCompressor.ratio.value = 4;
        masterCompressor.attack.value = 0.004;
        masterCompressor.release.value = 0.18;
        masterCompressor.connect(audioContext.destination);

        function createAudioBus(initialGain) {
            const bus = audioContext.createGain();
            bus.gain.value = initialGain;
            bus.connect(masterCompressor);
            return bus;
        }

        const ambienceAudioBus = createAudioBus(0.72);
        const playerAudioBus = createAudioBus(0.92);
        const enemyAudioBus = createAudioBus(0.72);
        const worldAudioBus = createAudioBus(0.88);

        let sfxMixVolume = 0.8;

        function setSfxMixVolume(value) {
            const normalized = Math.max(0, Math.min(1, Number(value)));
            sfxMixVolume = Number.isFinite(normalized) ? normalized : 0.8;
            const now = audioContext.currentTime;
            playerAudioBus.gain.setTargetAtTime(0.92 * sfxMixVolume, now, 0.03);
            enemyAudioBus.gain.setTargetAtTime(0.72 * sfxMixVolume, now, 0.03);
            worldAudioBus.gain.setTargetAtTime(0.88 * sfxMixVolume, now, 0.03);
        }

        function getAudioBusForName(name) {
            if (name === 'ambiente' || name === 'door_i_wind' || name === 'door_i_rain' || name === 'door_i_bat' || name === 'door_i_monster_cue') return ambienceAudioBus;
            if (name.startsWith('enemy1_')) return enemyAudioBus;
            if (name === 'puerta' || name === 'fantasma_lamento' || name.startsWith('door_i_moan_') || name === 'door_i_drip' || name.startsWith('door_i_lift_') || name.startsWith('thunder_')) {
                return worldAudioBus;
            }
            return playerAudioBus;
        }

        const ENEMY_HURT_SOUNDS = ['enemy1_hurt', 'enemy1_hurt_02'];
        const ENEMY_DEATH_SOUNDS = [
            'enemy1_death',
            'enemy1_death_01',
            'enemy1_death_02',
            'enemy1_death_03',
            'enemy1_death_04',
            'enemy1_death_05'
        ];

        const enemySoundBags = new Map();

        function nextSoundVariant(group, sounds) {
            if (!sounds?.length) return null;
            if (sounds.length === 1) return sounds[0];

            let state = enemySoundBags.get(group);
            if (!state || state.bag.length === 0) {
                const bag = [...sounds];
                for (let i = bag.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [bag[i], bag[j]] = [bag[j], bag[i]];
                }

                // Prevent the first item of a new bag from repeating the last sound.
                if (state?.last && bag[bag.length - 1] === state.last && bag.length > 1) {
                    [bag[bag.length - 1], bag[0]] = [bag[0], bag[bag.length - 1]];
                }
                state = { bag, last: state?.last || null };
                enemySoundBags.set(group, state);
            }

            const next = state.bag.pop();
            state.last = next;
            return next;
        }

        function startSlideSound() {
            if (!audioBuffers.boot_slide) {
                const sampleRate = audioContext.sampleRate;
                const buffer = audioContext.createBuffer(1, Math.floor(sampleRate * .43), sampleRate);
                const samples = buffer.getChannelData(0);
                let grit = 0;
                for (let i = 0; i < samples.length; i++) {
                    const t = i / sampleRate;
                    const noise = Math.random() * 2 - 1;
                    grit += (noise - grit) * .19;
                    const envelope = Math.min(1, t / .035) * (1 - i / samples.length) ** 1.8;
                    samples[i] = (.82 * grit + .18 * noise) * envelope;
                }
                audioBuffers.boot_slide = buffer;
            }
            playAudio('boot_slide', false, 1, .42);
        }

        function getRandomEnemyHurtSound() {
            return nextSoundVariant('hurt', ENEMY_HURT_SOUNDS);
        }

        function getRandomEnemyDeathSound() {
            return nextSoundVariant('death', ENEMY_DEATH_SOUNDS);
        }

        async function loadAudio(name, url) {
            return new Promise(async (resolve, reject) => {
                try {
                    const response = await fetch(url);
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    const arrayBuffer = await response.arrayBuffer();
                    audioBuffers[name] = await audioContext.decodeAudioData(arrayBuffer);
                    resolve();
                } catch (error) {
                    console.error(`Error loading audio "${name}":`, error);
                    reject(error);
                }
            });
        }

        const chargeVoiceLoop = { start: 1.56, end: 2.0106875 };

        function playAudio(name, loop = false, playbackRate = 1.0, volume = 0.8, startOffset = 0, loopRegion = null) {
            if (!audioBuffers[name]) return;
            if (audioSources[name] && audioSources[name].buffer) stopAudio(name);

            const source = audioContext.createBufferSource();
            source.buffer = audioBuffers[name];
            source.loop = loop;
            if (loop && loopRegion) {
                source.loopStart = loopRegion.start;
                source.loopEnd = loopRegion.end;
            }
            source.playbackRate.value = playbackRate;

            const gainNode = audioContext.createGain();
            gainNode.gain.value = volume;

            source.connect(gainNode).connect(getAudioBusForName(name));
            source.onended = () => {
                if (audioSources[name] === source) {
                    delete audioSources[name];
                    delete gainNodes[name];
                }
            };
            source.start(0, startOffset);

            audioSources[name] = source;
            gainNodes[name] = gainNode;
        }

        function stopAudio(name) {
            if (audioSources[name]) {
                audioSources[name].stop();
                delete audioSources[name];
            }
        }

        function fadeAudio(name, seconds) {
            const source = audioSources[name];
            if (!source) return;
            const gain = gainNodes[name].gain;
            const now = audioContext.currentTime;
            gain.cancelScheduledValues(now);
            gain.setValueAtTime(gain.value, now);
            gain.linearRampToValueAtTime(0, now + seconds);
            source.stop(now + seconds);
            delete audioSources[name];
            delete gainNodes[name];
        }

        const lastFragmentCue = new Map();
        const fragmentArrivalPitch = { health: .94, power: 1.05, soul: .88 };

        function playFragmentCue(name, type) {
            const now = audioContext.currentTime;
            if (now - (lastFragmentCue.get(name) ?? -Infinity) < .085) return;
            lastFragmentCue.set(name, now);
            fadeAudio(name, .05);
            const pitch = name === 'fragment_arrival' ? fragmentArrivalPitch[type] ?? 1 : 1;
            playAudio(name, false, pitch, name === 'fragment_arrival' ? .58 : .78);
        }

        function setAudioVolume(name, volume) {
            if (gainNodes[name]) gainNodes[name].gain.value = volume;
        }

        // Función auxiliar para atenuación de distancia suave que mantiene volumen alto en rango de combate
        function calculateLogVolume(distance, maxDistance = 35) {
            if (distance <= 0) return 1.0;
            if (distance >= maxDistance) return 0.0;
            const norm = distance / maxDistance;
            return Math.max(0, Math.min(1.0, 1.0 - Math.pow(norm, 1.5)));
        }

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const existingBgCanvas = document.getElementById('bg-canvas');
        const renderer = new THREE.WebGLRenderer({
            canvas: existingBgCanvas || undefined,
            antialias: false,
            alpha: true,
            powerPreference: 'high-performance'
        });
        if (renderer.domElement) {
            renderer.domElement.id = 'bg-canvas';
            renderer.domElement.style.width = '100%';
            renderer.domElement.style.height = '100%';
            renderer.domElement.style.display = 'block';
        }

        function mountRendererToCanvasRoot(containerEl) {
            const root = containerEl || document.getElementById('lumenfall-canvas-root') || document.body;
            if (root && renderer.domElement && !root.contains(renderer.domElement)) {
                root.appendChild(renderer.domElement);
            }
        }

        window.LumenfallGame = {
            setAbilities(overrides) {
                if (!player) return false;
                for (const key of ['doubleJump', 'energy']) {
                    if (typeof overrides?.[key] === 'boolean') player.abilities[key] = overrides[key];
                }
                return true;
            },
            init: (containerEl) => {
                mountRendererToCanvasRoot(containerEl);
            }
        };

        const textureLoader = new THREE.TextureLoader();
        const sparkMap = textureLoader.load(assetUrls.sparkParticle);
        const textureCache = new Map();
        const enemySoundLimiter = new Map();
        const enemyVoicePools = new Map();

        const ENEMY_AUDIO_RULES = {
            step:   { maxVoices: 2, minInterval: 0.08, maxDistance: 18, gain: 0.34 },
            impact: { maxVoices: 2, minInterval: 0.04, maxDistance: 26, gain: 0.42 },
            hurt:   { maxVoices: 2, minInterval: 0.06, maxDistance: 28, gain: 0.68 },
            death:  { maxVoices: 2, minInterval: 0.08, maxDistance: 32, gain: 0.86 },
            roar:   { maxVoices: 1, minInterval: 0.32, maxDistance: 30, gain: 0.72 }
        };

        function enemySoundCategory(name) {
            if (name.includes('_step')) return 'step';
            if (name.includes('_death')) return 'death';
            if (name.includes('_hurt')) return 'hurt';
            if (name.includes('_roar')) return 'roar';
            return 'impact';
        }

        function getEnemyPan(sourceX) {
            if (!player) return 0;
            return THREE.MathUtils.clamp((sourceX - player.mesh.position.x) / 18, -0.82, 0.82);
        }

        function getEnemyVoicePool(category) {
            if (!enemyVoicePools.has(category)) enemyVoicePools.set(category, new Set());
            return enemyVoicePools.get(category);
        }

        function playEnemyOneShot(name, {
            sourceX = 0,
            distance = 10,
            playbackRate = 1,
            volume = 1,
            delay = 0
        } = {}) {
            if (!audioBuffers[name]) return false;

            const category = enemySoundCategory(name);
            const rule = ENEMY_AUDIO_RULES[category] || ENEMY_AUDIO_RULES.impact;
            if (distance > rule.maxDistance) return false;

            const now = audioContext.currentTime;
            const nextAllowed = enemySoundLimiter.get(category) || 0;
            if (now < nextAllowed) return false;

            const pool = getEnemyVoicePool(category);
            if (pool.size >= rule.maxVoices) return false;

            enemySoundLimiter.set(category, now + rule.minInterval);

            const source = audioContext.createBufferSource();
            source.buffer = audioBuffers[name];
            source.playbackRate.value = Math.max(0.75, Math.min(1.25, playbackRate + (Math.random() - 0.5) * 0.035));

            const gain = audioContext.createGain();
            const distanceGain = calculateLogVolume(distance, rule.maxDistance);
            gain.gain.value = Math.max(0, volume * rule.gain * distanceGain);

            source.connect(gain);

            let panner = null;
            if (typeof audioContext.createStereoPanner === 'function') {
                panner = audioContext.createStereoPanner();
                panner.pan.value = getEnemyPan(sourceX);
                gain.connect(panner).connect(enemyAudioBus);
            } else {
                gain.connect(enemyAudioBus);
            }

            pool.add(source);
            source.onended = () => {
                pool.delete(source);
                try { source.disconnect(); } catch(e) {}
                try { gain.disconnect(); } catch(e) {}
                try { panner?.disconnect(); } catch(e) {}
            };

            source.start(now + Math.max(0, delay));
            return true;
        }

        function updateEnemyGrowlMix() {
            if (!player) return;

            const candidates = [...allSimpleEnemies, ...allEnemiesX1]
                .filter(enemy => enemy?.mesh && enemy.isAlive && !enemy.isDying && enemy.mesh.visible !== false)
                .map(enemy => ({
                    enemy,
                    distance: Math.abs(enemy.mesh.position.x - player.mesh.position.x)
                }))
                .filter(item => item.distance < 22)
                .sort((a, b) => a.distance - b.distance);

            const audible = new Map(candidates.slice(0, 2).map((item, index) => [item.enemy, { ...item, index }]));
            const allEnemies = [...allSimpleEnemies, ...allEnemiesX1];

            for (const enemy of allEnemies) {
                const entry = audible.get(enemy);
                if (!entry) {
                    if (enemy.growlSource) enemy.stopAudio?.(0.10);
                    continue;
                }

                if (!enemy.growlSource) enemy.startGrowl?.();
                if (!enemy.growlGain) continue;

                const base = calculateLogVolume(entry.distance, 22);
                const rankGain = entry.index === 0 ? 0.30 : 0.18;
                enemy.growlGain.gain.setTargetAtTime(base * rankGain, audioContext.currentTime, 0.08);

                if (enemy.growlPanner) {
                    enemy.growlPanner.pan.setTargetAtTime(
                        getEnemyPan(enemy.mesh.position.x),
                        audioContext.currentTime,
                        0.06
                    );
                }
            }
        }

        function getCachedTexture(url, configure) {
            if (!textureCache.has(url)) {
                const waiters = [];
                const base = textureLoader.load(url, (tex) => {
                    tex.needsUpdate = true;
                    waiters.forEach((clone) => {
                        clone.image = tex.image;
                        clone.needsUpdate = true;
                    });
                    waiters.length = 0;
                });
                textureCache.set(url, { base, waiters });
            }
            const entry = textureCache.get(url);
            const texture = entry.base.clone();
            if (entry.base.image) {
                texture.image = entry.base.image;
                texture.needsUpdate = true;
            } else {
                entry.waiters.push(texture);
            }
            if (configure) configure(texture);
            return texture;
        }

        function canPlayEnemySound(name, minInterval = 0.05) {
            const category = enemySoundCategory(name);
            const now = audioContext.currentTime;
            const nextAllowed = enemySoundLimiter.get(category) || 0;
            if (now < nextAllowed) return false;
            enemySoundLimiter.set(category, now + minInterval);
            return true;
        }

        const clock = new THREE.Clock();

        let player;
        const allFlames = [];
        const allFootstepParticles = [];
        const allSimpleEnemies = [];
        const allEnemiesX1 = [];
        const allDecorGhosts = [];
        const allGates = [];
        const allStatues = [];
        const allOrbs = [];
        const allPuzzles = [];
        const allProjectiles = [];
        const allPowerUps = [];
        let doorIBlueFire;
        function currentDoorIBlueFire() {
            if (!doorIAtmosphere && !doorIInterior) return null;
            return doorIBlueFire ??= createDoorIBlueFire(THREE, scene, {
                compact: matchMedia('(pointer: coarse)').matches || detectedCpuCores <= 4 || detectedDeviceMemory <= 4,
                reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
            });
        }
        function showDoorIStrike(enemy, hit, x, y, wall = false) {
            const fx = currentDoorIBlueFire();
            if (!fx) return false;
            const facing = Math.sign(x) || 1;
            const actor = enemy?.mesh?.position;
            const width = enemy?.mirror ? .68 : .81;
            fx.impact(surfaceOrigin(hit, actor, facing, width, enemy?.mirror ? 2.4 : 3.4), Math.atan2(y, x), wall);
            if (enemy && enemy.isAlive && !enemy.isDying) {
                enemy.visualHitTime = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : .17;
                enemy.visualHitSide = facing;
            }
            return true;
        }

        let dustSystem;

        // Expose for debugging/verification
        window.allProjectiles = allProjectiles;
        window.allFlames = allFlames;
        window.allEnemiesX1 = allEnemiesX1;
        window.allSimpleEnemies = allSimpleEnemies;
        window.allGates = allGates;
        window.scene = scene;
        // window.completedRooms assignment moved below definition to avoid ReferenceError
        window.isCinematic = false;

        let currentLevelId = 'dungeon_1';
        function modularLayout(id = currentLevelId) {
            if (id === 'room_1') return DOOR_I;
            const interior = DOOR_I_INTERIORS[id];
            return id === 'door_i_shaft' && id === currentLevelId && doorIInterior?.dock === 'lower'
                ? interior.lowerTerrain : interior?.terrain;
        }
        let isPaused = false;
        let isTransitioning = false;
        let animationFrameId = null;

        let lightningLight;
        let stormTimerStrike = Math.random() * 20 + 20; // 20-40s initial
        let stormTimerDistant = Math.random() * 7 + 8; // 8-15s initial
        let isLightningActive = false;


        function getCameraActiveXRange(buffer = 12, depth = 0) {
            const distance = Math.abs(camera.position.z - depth);
            const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance / Math.max(camera.zoom || 1, 0.001);
            const visibleWidth = visibleHeight * camera.aspect;
            return (visibleWidth / 2) + buffer;
        }

        const doorIView = {
            x: 0,
            y: 0,
            halfWidth: depth => getCameraActiveXRange(2.5, depth)
        };

        function updateDoorIView(dt) {
            if (!modularTerrain) return;
            doorIView.x = camera.position.x;
            doorIView.y = camera.position.y;
            doorIView.actor = player?.mesh.position;
            const terrainRange = doorIView.halfWidth(GAMEPLAY_LANE_Z - 4);
            modularTerrain.update(doorIView.x - terrainRange, doorIView.x + terrainRange);
            doorIAtmosphere?.update(dt, doorIView);
            doorIInterior?.update(dt, doorIView);
        }

        function isObjectNearActiveView(object, buffer = 12) {
            const mesh = object && (object.mesh || object);
            if (!mesh || !mesh.position) return true;
            return Math.abs(mesh.position.x - camera.position.x) <= getCameraActiveXRange(buffer);
        }

        const detectedCpuCores = navigator.hardwareConcurrency || 4;
        const detectedDeviceMemory = navigator.deviceMemory || 4;
        const MAX_FULL_ENEMY_UPDATES =
            detectedCpuCores <= 4 || detectedDeviceMemory <= 4 ? 4 : 6;
        const enemyUpdateCursors = new WeakMap();

        function updateEnemiesLightweight(enemies, deltaTime, buffer = 10) {
            if (!enemies.length) return;

            const activeRange = getCameraActiveXRange(buffer);
            const activeEnemies = [];

            enemies.forEach((enemy) => {
                const mesh = enemy && enemy.mesh;
                if (!mesh) return;

                const isDying = Boolean(enemy.isDying);
                const isNearView = Math.abs(mesh.position.x - camera.position.x) <= activeRange;
                const shouldUpdate = isNearView || isDying;
                mesh.visible = isNearView || isDying;

                if (shouldUpdate) {
                    activeEnemies.push(enemy);
                } else if (enemy.setSleeping) {
                    enemy.setSleeping(true);
                }
            });

            if (!activeEnemies.length) return;

            const fullUpdateCount = Math.min(MAX_FULL_ENEMY_UPDATES, activeEnemies.length);
            const updateStride = Math.max(1, Math.ceil(activeEnemies.length / fullUpdateCount));
            const catchUpDelta = Math.min(0.10, deltaTime * updateStride);
            let cursor = enemyUpdateCursors.get(enemies) || 0;

            for (let i = 0; i < fullUpdateCount; i++) {
                const enemy = activeEnemies[(cursor + i) % activeEnemies.length];
                if (enemy.setSleeping) enemy.setSleeping(false);
                enemy.update(catchUpDelta);
            }

            cursor = (cursor + fullUpdateCount) % activeEnemies.length;
            enemyUpdateCursors.set(enemies, cursor);
        }

        let firstFlameTriggered = false; // Evento La Primera Llama
        const completedRooms = { room_1: false, room_2: false, room_3: false, room_4: false, room_5: false };
        const dungeonRoomIds = ['room_1', 'room_2', 'room_3', 'room_4', 'room_5'];
        let cinematicGateRevealId = null;
        let roomClearCinematicRunning = false;

        // --- LUMENFALL CAMERA DIRECTOR ---
        // Preserve the current 2.5D sprite/billboard illusion: gameplay never rotates
        // the camera and never dollies on Z. Framing uses damped X/Y + camera.zoom.
        const cameraDirector = {
            deadZoneX: 2.2,
            lookAheadDistance: 3.2,
            lookAhead: 0,
            followSharpnessX: 5.2,
            followSharpnessY: 4.0,
            zoomSharpness: 3.2,
            minCombatZoom: 0.82,
            combatRange: 18,
            synced: false,

            responsiveBaseZoom() {
                return camera.aspect < 1 ? 1.2 : 1.0;
            },

            syncFromCamera() {
                this.synced = true;
            },

            snapToPlayer(targetPlayer) {
                if (!targetPlayer) return;
                const facing = targetPlayer.isFacingLeft ? -1 : 1;
                this.lookAhead = facing * this.lookAheadDistance * 0.45;
                camera.position.x = targetPlayer.mesh.position.x + this.lookAhead;
                camera.position.y = targetPlayer.mesh.position.y + 6;
                camera.zoom = this.responsiveBaseZoom();
                camera.updateProjectionMatrix();
                this.synced = true;
            },

            activeCombatants(targetPlayer) {
                if (!targetPlayer) return [];
                const px = targetPlayer.mesh.position.x;
                const candidates = [...allSimpleEnemies, ...allEnemiesX1];

                return candidates.filter(enemy => {
                    if (!enemy?.mesh) return false;
                    if (enemy.isAlive === false || enemy.isDying) return false;
                    return Math.abs(enemy.mesh.position.x - px) <= this.combatRange;
                });
            },

            update(deltaTime, targetPlayer) {
                if (!targetPlayer || window.isCinematic || isTransitioning) return;
                if (!this.synced) this.snapToPlayer(targetPlayer);

                const dt = Math.min(Math.max(deltaTime || 0, 0), 0.05);
                const facing = targetPlayer.isFacingLeft ? -1 : 1;
                const horizontalSpeed = Math.abs(targetPlayer.velocity?.x || 0);
                const isMoving = horizontalSpeed > 0.015;

                const desiredLookAhead = isMoving ? facing * this.lookAheadDistance : facing * 0.9;
                const lookAlpha = 1 - Math.exp(-4.5 * dt);
                this.lookAhead += (desiredLookAhead - this.lookAhead) * lookAlpha;

                const playerX = targetPlayer.mesh.position.x;
                const combatants = this.activeCombatants(targetPlayer);
                let desiredX = playerX + this.lookAhead;
                let targetZoom = this.responsiveBaseZoom();

                if (combatants.length > 0) {
                    let minX = playerX;
                    let maxX = playerX;
                    for (const enemy of combatants) {
                        minX = Math.min(minX, enemy.mesh.position.x);
                        maxX = Math.max(maxX, enemy.mesh.position.x);
                    }

                    const span = Math.max(0, maxX - minX);
                    const combatCenter = (minX + maxX) * 0.5;

                    // Favor the combat group without hard-snapping away from Joziel.
                    desiredX = THREE.MathUtils.lerp(desiredX, combatCenter, 0.58);

                    // Wider formations gradually open the shot.
                    const spanZoom = this.responsiveBaseZoom() - Math.max(0, span - 6) * 0.018;
                    targetZoom = Math.max(this.minCombatZoom, Math.min(this.responsiveBaseZoom(), spanZoom));
                } else if (isMoving) {
                    // Slightly wider exploration framing while running.
                    targetZoom = Math.max(0.94, this.responsiveBaseZoom() - 0.04);
                }

                const deltaX = desiredX - camera.position.x;
                let followTargetX = camera.position.x;
                if (Math.abs(deltaX) > this.deadZoneX) {
                    followTargetX = desiredX - Math.sign(deltaX) * this.deadZoneX;
                }

                const xAlpha = 1 - Math.exp(-this.followSharpnessX * dt);
                const yAlpha = 1 - Math.exp(-this.followSharpnessY * dt);
                const zoomAlpha = 1 - Math.exp(-this.zoomSharpness * dt);

                camera.position.x += (followTargetX - camera.position.x) * xAlpha;
                const targetY = targetPlayer.mesh.position.y + 6;
                camera.position.y += (targetY - camera.position.y) * yAlpha;

                camera.zoom += (targetZoom - camera.zoom) * zoomAlpha;
                camera.updateProjectionMatrix();
            }
        };

        const roomEnemyCounts = { room_1: 3, room_2: 4, room_3: 5, room_4: 6, room_5: 8 };
        window.completedRooms = completedRooms; // Expose global AFTER definition

        window.firstKillHappened = false; // TESTEO RÁPIDO: Flag para el primer loot garantizado

        let isGamepadModeActive = false;
        const gameSettings = readGameSettings();
        let pausedGamepadFrame = 0;
        let pauseOrigin = null;
        let isAttackButtonPressed = false;
        let isGameStarting = false;
        let interactPressed = false;
        let joyVector = new THREE.Vector2(0, 0);
        const keyboardVector = new THREE.Vector2();
        const keysHeld = new Set();
        const movementKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
        let prevGamepadButtons = {};

        // --- INTERACTION STATE ---
        let interactableObject = null;
        let isNearInteractable = false;
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();

        async function saveAtDoorIBook(fixture){
            if(savingDoorIBook)return;
            savingDoorIBook=true;
            const savedPoint={level:currentLevelId,x:fixture.x};
            try {
                const result=await writeDoorIBook(window.LumenfallAuth,fixture.id,{
                    flags:{...doorIFixtures,firstFlame:firstFlameTriggered,roomCleared:completedRooms.room_1,oldMap:doorIMapFound},
                    cipherSolved:doorICipher.solved,defeated:doorIEncounters.snapshot()
                },{temporary:terrainPreview||isLiveMode});
                if(result.success) { currentDoorIBook=savedPoint;showDialogue('bookSaved',2500); }
                else showDialogue(result.reason==='temporary'?'bookPreview':result.reason==='login'?'bookSignIn':'bookFailed',2500);
            } finally { savingDoorIBook=false; }
        }

        function attemptInteraction() {
            if (!isNearInteractable || !interactableObject || isTransitioning || doorIInterior?.riding) return;

            if (interactableObject.type === 'door-i-module') {
                const { fixture } = interactableObject;
                if (fixture.type === 'lift') {
                    const started = doorIInterior.rideLift(player, () => {
                        stopAudio('door_i_lift_chain');
                        playAudio('door_i_lift_stop', false, 1, .68);
                        const landing = modularLayout();
                        player.minPlayerX = landing.minX;
                        player.maxPlayerX = landing.maxX;
                        player.isGrounded = true;
                    });
                    if (started) {
                        doorIAction.hidden = true;
                        interactPromptMesh.visible = false;
                        clearHeldControls();
                        playAudio('door_i_lift_chain', false, 1, .72);
                    }
                } else if (fixture.type === 'save-book') {
                    void saveAtDoorIBook(fixture);
                } else if (fixture.type === 'cipher') {
                    const key=doorICipher.use(fixture.id);
                    if(key)showDialogue(key,2600);
                } else {
                    if (doorICipher.locked(currentLevelId,fixture.to,terrainPreview || isLiveMode)) {
                        showDialogue('cipherLocked',2600);
                        return;
                    }
                    if (doorIEncounters.returnLocked(currentLevelId,fixture.to,terrainPreview || isLiveMode)) {
                        showDialogue('shadowLocked',2300);
                        return;
                    }
                    if (fixture.unlockReturn) doorIFixtures.returnOpen = true;
                    playAudio('puerta');
                    triggerTransition(fixture.to, fixture.spawn);
                }
                return;
            }
            if (interactableObject.type === 'door-i-fixture') {
                const action = doorIAtmosphere?.actionAt(player.mesh.position);
                if (action === 'lever') {
                    if (!doorIFixtures.lever && player.startAction('lever', () => {
                        doorIFixtures.lever = true;
                        playAudio('puerta', false, 1.2, .45);
                        showDialogue('leverUsed', 1950);
                    })) {
                        const x = DOOR_I_FIXTURE_X.lever;
                        player.isFacingLeft = player.mesh.position.x > x;
                    }
                } else if (action === 'wood' && doorIFixtures.lever) {
                    doorIFixtures.doorOpen = true;
                    playAudio('puerta');
                    triggerTransition('door_i_shaft', -7.25);
                } else if (action === 'iron' && doorIFixtures.returnOpen) {
                    playAudio('puerta');
                    triggerTransition('door_i_return', 10.8);
                } else if (action === 'tower') {
                    playAudio('puerta');
                    triggerTransition('door_i_tower');
                } else if (action === 'wood' || action === 'iron') {
                    showDialogue(action === 'wood' ? 'woodLocked' : 'metalLocked', 2400);
                }
                return;
            }
            if (interactableObject.type === 'gate') {
                const gate = interactableObject.object;

                // Lógica de "Puerta Bloqueada" centralizada para que interacción, prompt y numerales coincidan.
                const isLocked = !isGateUnlocked(gate);

                if (isLocked) {
                    showDialogue("PUERTA BLOQUEADA", 1000);
                    playAudio('fantasma_lamento', false, 1.5); // Feedback sonoro negativo opcional
                    return;
                }

                const destinationId = gate.destination;
                let spawnX = null;
                if (destinationId === 'dungeon_1') {
                    const roomNumber = gate.id.split('_')[1];
                    const targetGateId = `gate_${roomNumber}`;
                    const targetGate = MAPS.dungeon_1.gates.find(g => g.id === targetGateId);
                    if (targetGate) {
                        spawnX = targetGate.x;
                    }
                }
                playAudio('puerta');
                triggerTransition(destinationId, spawnX);
            } else if (interactableObject.type === 'puzzle') {
                interactableObject.object.solve();
            } else if (interactableObject.type === 'statue') {
                interactableObject.object.interact();
            }
        }

        // --- 3D INTERACTION PROMPT ---
        let interactPromptMesh;
        const promptAnchor = new THREE.Vector3();
        const promptScreen = new THREE.Vector3();

        function updateInteractionFlame(dt, local) {
            if (!interactPromptMesh) return;
            const item = interactableObject;
            const visible = Boolean(item && (item.type !== 'gate' || isGateUnlocked(item.object)));
            interactPromptMesh.visible = visible;
            doorIAction.hidden = !local;
            if (!visible) return;
            if (!local) {
                const { x,y,z } = item.object.mesh.position;
                promptAnchor.set(x,y+(item.type === 'gate' ? 6.5 : 5.5),z+2);
            }
            interactPromptMesh.position.copy(promptAnchor);
            interactPromptMesh.scale.setScalar(local ? (local.locked ? .5 : .70) : 1);
            interactPromptMesh.material.opacity = local?.locked ? .55 : 1;
            const animation = interactPromptMesh.userData;
            animation.frameTimer += dt;
            if (animation.frameTimer > .05) {
                animation.frameTimer -= .05;
                animation.currentFrame = (animation.currentFrame + 1) % 16;
                interactPromptMesh.material.map.offset.set(
                    (animation.currentFrame % 8) / 8, animation.currentFrame < 8 ? .5 : 0
                );
            }
            if (local) {
                camera.updateMatrixWorld();
                promptScreen.copy(promptAnchor).project(camera);
                doorIAction.hidden = Math.abs(promptScreen.x) > 1 || Math.abs(promptScreen.y) > 1;
                doorIAction.style.left = `${(promptScreen.x + 1) * 50}%`;
                doorIAction.style.top = `${(1 - promptScreen.y) * 50}%`;
                doorIAction.setAttribute('aria-label', translations[currentLanguage][local.label]);
            }
        }

        function createInteractionPrompt() {
            // Use blue fire texture
            const texture = textureLoader.load(assetUrls.blueFire);
            texture.repeat.set(1/8, 0.5);

            const mat = new THREE.MeshBasicMaterial({
                map: texture,
                color: 0x00aaff,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false, // Transparent but in world space
                side: THREE.DoubleSide
            });

            // Plane Geometry
            const geometry = new THREE.PlaneGeometry(1.5, 1.5);
            interactPromptMesh = new THREE.Mesh(geometry, mat);
            interactPromptMesh.visible = false;
            scene.add(interactPromptMesh);

            // Add simple animation logic in update loop
            interactPromptMesh.userData = { frameTimer: 0, currentFrame: 0 };
        }

        function isGateUnlocked(gate, levelId = currentLevelId) {
            if (!gate) return false;

            if (levelId === 'dungeon_1') {
                if (gate.id === 'gate_1') return firstFlameTriggered;
                if (gate.id === 'gate_2') return completedRooms.room_1;
                if (gate.id === 'gate_3') return completedRooms.room_2;
                if (gate.id === 'gate_4') return completedRooms.room_3;
                if (gate.id === 'gate_5') return completedRooms.room_4;
                if (gate.id === 'gate_boss') return completedRooms.room_5;
                return false;
            }

            return Boolean(completedRooms[levelId]);
        }

        function updateGateNumeralVisual(gate, isLit) {
            if (!gate || !gate.numeralMesh || gate.numeralLit === isLit) return;
            const oldTexture = gate.numeralMesh.material.map;
            gate.numeralMesh.material.map = createRomanNumeralTexture(gate.numeral, isLit);
            gate.numeralMesh.material.needsUpdate = true;
            if (oldTexture) oldTexture.dispose();
            gate.numeralLit = isLit;
        }

        function createRomanNumeralTexture(text, isLit) {
            const canvas = document.createElement('canvas');
            canvas.width = 128; // Power of 2
            canvas.height = 128;
            const ctx = canvas.getContext('2d');

            // Clear
            ctx.clearRect(0, 0, 128, 128);

            // Font Style matching CSS 'Cinzel'
            ctx.font = 'bold 64px "Cinzel", serif'; // Large enough for texture
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Glow/Shadow Effect
            if (isLit) {
                ctx.shadowColor = '#00aaff';
                ctx.shadowBlur = 20;
                ctx.fillStyle = '#ffffff';
            } else {
                ctx.shadowColor = 'transparent';
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#555555';
            }

            // Draw Text
            ctx.fillText(text, 64, 64);

            // Stronger Glow Pass if lit
            if (isLit) {
                 ctx.shadowBlur = 10;
                 ctx.fillText(text, 64, 64);
            }

            const texture = new THREE.CanvasTexture(canvas);
            texture.minFilter = THREE.LinearFilter;
            return texture;
        }

        camera.position.set(0, 6, 14);
        camera.lookAt(0, 3, 0);
        camera.far = roomDepth + 50;
        camera.updateProjectionMatrix();

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
        renderer.shadowMap.enabled = true;
        renderer.setClearColor(0x000000, 0);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        scene.fog = null;
        scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xaaaaaa, 0.5);
        directionalLight.position.set(5, 10, 5);
        directionalLight.castShadow = true;
        scene.add(directionalLight);

        lightningLight = new THREE.DirectionalLight(0xaaddff, 0);
        lightningLight.position.set(0, 20, 10);
        lightningLight.castShadow = true;
        scene.add(lightningLight);

        let lightningPointLight;

        class LightningBolt {
            constructor(scene, startPos, endPos) {
                this.scene = scene;
                this.lifetime = 0.5; // Duración total del flash
                this.timer = 0;

                // Generar geometría zig-zag 3D
                const points = [];
                const segments = 12;
                const totalDist = startPos.distanceTo(endPos);
                const step = totalDist / segments;
                const direction = new THREE.Vector3().subVectors(endPos, startPos).normalize();

                points.push(startPos.clone());

                let currentPos = startPos.clone();
                for(let i=1; i<segments; i++) {
                    currentPos.add(direction.clone().multiplyScalar(step));
                    // Añadir desplazamiento aleatorio en X/Z para el zig-zag
                    const offset = 0.8; // Amplitud del zig-zag
                    currentPos.x += (Math.random() - 0.5) * offset;
                    currentPos.z += (Math.random() - 0.5) * offset;
                    points.push(currentPos.clone());
                }
                points.push(endPos.clone());

                // Crear Mesh usando TubeGeometry para dar volumen 3D
                const path = new THREE.CatmullRomCurve3(points);
                const geometry = new THREE.TubeGeometry(path, segments, 0.15, 4, false); // Radio 0.15

                // Material: Blanco núcleo brillante con borde Cian
                const material = new THREE.MeshBasicMaterial({
                    color: 0xffffff, // Blanco puro
                    side: THREE.DoubleSide
                });

                this.mesh = new THREE.Mesh(geometry, material);

                // Añadir un "glow" mesh exterior ligeramente más grande y cian
                const glowGeo = new THREE.TubeGeometry(path, segments, 0.3, 4, false);
                const glowMat = new THREE.MeshBasicMaterial({
                    color: 0x00ffff,
                    transparent: true,
                    opacity: 0.5,
                    blending: THREE.AdditiveBlending,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });
                this.glowMesh = new THREE.Mesh(glowGeo, glowMat);
                this.mesh.add(this.glowMesh);

                this.scene.add(this.mesh);
            }

            update(deltaTime) {
                this.timer += deltaTime;
                if (this.timer >= this.lifetime) {
                    this.scene.remove(this.mesh);
                    return false; // Murió
                }

                // Efecto de parpadeo frenético
                const flicker = Math.random() > 0.5 ? 1.0 : 0.0;
                this.mesh.visible = flicker > 0;

                // Desvanecer al final
                if (this.timer > 0.3) {
                        this.mesh.scale.multiplyScalar(0.8);
                }

                return true;
            }
        }

        class LightningImpactGlow {
            constructor(scene, position) {
                this.scene = scene;
                this.life = 0.8;
                const canvas = document.createElement('canvas');
                canvas.width = 128;
                canvas.height = 128;
                const ctx = canvas.getContext('2d');
                const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
                gradient.addColorStop(0, 'rgba(220, 255, 255, 0.95)');
                gradient.addColorStop(0.35, 'rgba(0, 200, 255, 0.55)');
                gradient.addColorStop(1, 'rgba(0, 40, 80, 0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(0, 0, 128, 128);

                this.texture = new THREE.CanvasTexture(canvas);
                this.material = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });
                this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), this.material);
                this.mesh.rotation.x = -Math.PI / 2;
                this.mesh.position.set(position.x, 0.08, position.z);
                this.mesh.frustumCulled = false;
                scene.add(this.mesh);
            }

            update(deltaTime) {
                this.life -= deltaTime;
                const t = Math.max(0, this.life / 0.8);
                this.material.opacity = t * t;
                this.mesh.scale.setScalar(1 + (1 - t) * 1.8);
                if (this.life <= 0) {
                    this.scene.remove(this.mesh);
                    this.material.dispose();
                    this.texture.dispose();
                    return false;
                }
                return true;
            }
        }

        function triggerLightningStrike() {
            // Lógica de seguimiento al jugador: Caer cerca (izq o der)
            let strikeX = 0;
            if (player && player.mesh) {
                // Offset aleatorio entre 5 y 15 unidades, positivo o negativo
                const offset = (Math.random() * 10 + 5) * (Math.random() > 0.5 ? 1 : -1);
                strikeX = player.mesh.position.x + offset;

                // Mantener dentro de los límites jugables visuales
                strikeX = Math.max(-60, Math.min(60, strikeX));
            } else {
                strikeX = (Math.random() - 0.5) * 60;
            }

            // Configurar posición del rayo
            const startPos = new THREE.Vector3(strikeX, 25, -5); // Empezar alto y un poco al fondo
            const endPos = new THREE.Vector3(strikeX, 0, 2);   // Caer al piso, cerca del plano Z del jugador (Z=0 aprox)

            // Instanciar el Rayo Visual 3D
                const bolt = new LightningBolt(scene, startPos, endPos);
                // Asegurar que el rayo no desaparezca prematuramente si el bounding sphere no es perfecto, pero intentamos culling
                bolt.mesh.frustumCulled = false; // Mantener false para el rayo dinámico para evitar parpadeos
                allFlames.push(bolt);
                allFlames.push(new LightningImpactGlow(scene, endPos));

            // Posicionar la Luz Global (Directional) para el flash general
            lightningLight.position.x = strikeX;

            // Crear/Mover Luz Puntual para Sombras Dramáticas
            if (!lightningPointLight) {
                lightningPointLight = new THREE.PointLight(0xffffff, 0, 50); // Luz Blanca, rango 50
                lightningPointLight.castShadow = true;
                lightningPointLight.shadow.bias = -0.0001;
                lightningPointLight.shadow.mapSize.width = 1024;
                lightningPointLight.shadow.mapSize.height = 1024;
                scene.add(lightningPointLight);
            }

            // Posicionar la luz puntual justo encima del impacto para proyectar sombras alargadas
            lightningPointLight.position.copy(endPos);
            lightningPointLight.position.y += 2.0; // Un poco elevado del piso

            // Evento Impacto: Flash intenso + Audio fuerte
            // Light: 0 -> 20.0 (Más intenso)
            lightningLight.intensity = 5.0; // Flash ambiente cian
            lightningPointLight.intensity = 20.0; // Flash local blanco (sombras duras)

            isLightningActive = true;
            if (dustSystem) dustSystem.setLightningState(10.0); // Boost particles

            playAudio('thunder_strike', false, 1.0, 1.0); // Play full volume

            // Flicker sequence: Flash -> Dim -> Flash -> Off
            const flickerTimeline = [
                { t: 50,  iDir: 1.0, iPoint: 5.0 },
                { t: 100, iDir: 4.0, iPoint: 15.0 },
                { t: 200, iDir: 0.5, iPoint: 2.0 },
                { t: 250, iDir: 3.0, iPoint: 10.0 },
                { t: 400, iDir: 0.0, iPoint: 0.0 }
            ];

            flickerTimeline.forEach(step => {
                setTimeout(() => {
                    lightningLight.intensity = step.iDir;
                    lightningPointLight.intensity = step.iPoint;

                    if (step.t === 400) {
                        isLightningActive = false;
                        if (dustSystem) dustSystem.setLightningState(0);
                    }
                }, step.t);
            });
        }

        function triggerDistantThunder() {
            // Evento Distante: Parpadeo suave + Audio medio
            // Light: 0 -> 0.5 -> 0
            lightningLight.intensity = 0.5;
            playAudio('thunder_distant', false, 1.0, 0.4); // Play lower volume

            setTimeout(() => {
                lightningLight.intensity = 0;
            }, 150); // Slightly longer fade for distant flicker
        }

        // --- CINEMATIC SYSTEM ---
        function igniteGateTorches(gateX, gateZ) {
            // Encendido reutilizable para que todas las puertas compartan el mismo lenguaje visual.
            playAudio('fireball_cast', false, 0.5);

            [-6, 6].forEach(offsetX => {
                const torchX = gateX + offsetX;
                new AmbientTorchFlame(scene, new THREE.Vector3(torchX, 3.2 + 1.8, gateZ + 0.1));

                const light = new THREE.PointLight(0x00aaff, 1, 15);
                light.position.set(torchX, 3.2, gateZ + 0.5);
                scene.add(light);
            });
        }

        function getNextDungeonGateForRoom(roomId) {
            const roomIndex = dungeonRoomIds.indexOf(roomId);
            if (roomIndex === -1) return null;

            // Al completar la sala I se desbloquea la puerta II, y así sucesivamente.
            // La sala V prepara la puerta del jefe.
            return MAPS.dungeon_1.gates[roomIndex + 1] || null;
        }

        function triggerCinematicSequence(targetPos, onShowAction) {
            if (window.isCinematic) return;
            window.isCinematic = true;
            isPaused = true;

            const overlay = document.getElementById('agony-overlay');
            if (overlay) {
                overlay.style.opacity = 0;
                overlay.style.display = 'none';
            }

            // Sequence: Pan to the unlocked gate -> ignite torches/open feedback -> hold -> return to player.
            const startCamPos = camera.position.clone();
            const targetCamPos = new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z);
            const durationPan = 1500;
            const durationHold = 2200;
            const durationReturn = 1500;
            const startTime = Date.now();
            let actionShown = false;

            function animateCinematic() {
                const elapsed = Date.now() - startTime;

                if (elapsed < durationPan) {
                    const t = elapsed / durationPan;
                    const smoothT = t * t * (3 - 2 * t);
                    camera.position.lerpVectors(startCamPos, targetCamPos, smoothT);
                    requestAnimationFrame(animateCinematic);
                    return;
                }

                if (elapsed < durationPan + durationHold) {
                    camera.position.copy(targetCamPos);

                    if (!actionShown) {
                        actionShown = true;
                        if (onShowAction) onShowAction();
                    }

                    requestAnimationFrame(animateCinematic);
                    return;
                }

                if (elapsed < durationPan + durationHold + durationReturn) {
                    const t = (elapsed - durationPan - durationHold) / durationReturn;
                    const smoothT = t * t * (3 - 2 * t);
                    const returnPos = player ? player.mesh.position.clone() : startCamPos.clone();
                    if (player) {
                        returnPos.y += 6;
                        returnPos.z = 14;
                    }
                    camera.position.lerpVectors(targetCamPos, returnPos, smoothT);
                    requestAnimationFrame(animateCinematic);
                    return;
                }

                window.isCinematic = false;
                isPaused = false;
                if (player) {
                    camera.position.x = player.mesh.position.x;
                    camera.position.y = player.mesh.position.y + 6;
                    camera.position.z = 14;
                    cameraDirector.syncFromCamera();
                }
                animate();
            }

            animateCinematic();
        }

        function waitMs(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        function ensureGateCinematicFade() {
            let fade = document.getElementById('gate-cinematic-fade');
            if (!fade) {
                fade = document.createElement('div');
                fade.id = 'gate-cinematic-fade';
                document.body.appendChild(fade);
            }
            return fade;
        }

        async function setGateCinematicFade(visible, duration = 450) {
            const fade = ensureGateCinematicFade();
            fade.style.transitionDuration = `${duration}ms`;

            if (visible) {
                fade.style.display = 'block';
                fade.style.opacity = '';
                // Force layout so a newly-created overlay animates from transparent.
                void fade.offsetWidth;
                fade.classList.add('visible');
                await waitMs(duration + 30);
                return;
            }

            fade.classList.remove('visible');
            await waitMs(duration + 30);

            // Do not leave a full-screen black DOM layer alive after the cinematic.
            fade.style.opacity = '0';
            fade.style.display = 'none';
            fade.remove();
        }

        function forceRestoreGameplayAfterGateCinematic() {
            const fade = document.getElementById('gate-cinematic-fade');
            if (fade) fade.remove();

            document.body.classList.remove('gate-unlock-cinematic');
            transitionOverlay?.classList.remove('visible');

            const ui = document.getElementById('ui-container');
            if (ui) {
                ui.style.opacity = '';
                ui.style.pointerEvents = '';
                ui.style.display = 'flex';
            }

            const canvas = renderer?.domElement;
            if (canvas) canvas.style.display = 'block';

            if (player) {
                player.mesh.visible = true;
                if (player.playerLight) player.playerLight.visible = true;
                player.mesh.position.z = GAMEPLAY_LANE_Z;
                cameraDirector.snapToPlayer(player);
            }

            window.isCinematic = false;
            isPaused = false;
            roomClearCinematicRunning = false;

            // The old loop can still own a scheduled RAF while the async cinematic
            // finishes. Cancel it and start one clean gameplay loop.
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
            clock.getDelta();
            renderer.render(scene, camera);
            animate();
        }

        function animateCameraZoom(fromZoom, toZoom, duration, onReveal) {
            return new Promise(resolve => {
                const startedAt = performance.now();
                let revealed = false;

                function frame(now) {
                    const rawT = Math.min(1, (now - startedAt) / Math.max(duration, 1));
                    const t = rawT * rawT * (3 - 2 * rawT);
                    camera.zoom = THREE.MathUtils.lerp(fromZoom, toZoom, t);
                    camera.updateProjectionMatrix();

                    if (!revealed && rawT >= 0.52) {
                        revealed = true;
                        if (onReveal) onReveal();
                    }

                    if (rawT < 1) {
                        requestAnimationFrame(frame);
                    } else {
                        resolve();
                    }
                }

                requestAnimationFrame(frame);
            });
        }

        /**
         * Professional room-clear reveal.
         *
         * The room remains the source of truth for gameplay, but while the screen
         * is black we temporarily load the main hall and show the REAL next gate.
         * Then we restore the cleared room. This avoids a fake pre-rendered video
         * and guarantees that the numeral/torches shown in the cinematic are the
         * same assets the player will see when returning to the hall.
         */
        async function triggerNextGateUnlockCinematic(clearedRoomId) {
            if (roomClearCinematicRunning || window.isCinematic) return;

            const nextGateData = getNextDungeonGateForRoom(clearedRoomId);
            if (!nextGateData || !MAPS.dungeon_1) return;

            roomClearCinematicRunning = true;
            window.isCinematic = true;
            isPaused = true;
            document.body.classList.add('gate-unlock-cinematic');

            if (interactPromptMesh) interactPromptMesh.visible = false;

            const originalLevelId = clearedRoomId;
            const savedPlayerPosition = player ? player.mesh.position.clone() : null;
            const savedPlayerVisible = player ? player.mesh.visible : true;
            const savedPlayerLightVisible = player?.playerLight ? player.playerLight.visible : true;
            const savedCameraPosition = camera.position.clone();
            const savedCameraZoom = camera.zoom || 1;
            let restoredOriginalRoom = false;

            try {
                // 1. Fade the room away after the final enemy dies.
                await setGateCinematicFade(true, 500);

                // 2. Build the real hall behind black. The target gate is deliberately
                // kept dark until the reveal beat below.
                cinematicGateRevealId = nextGateData.id;
                loadLevelById('dungeon_1', nextGateData.x);

                if (player) {
                    player.mesh.visible = false;
                    if (player.playerLight) player.playerLight.visible = false;
                }

                const runtimeGate = allGates.find(gate => gate.id === nextGateData.id);
                if (!runtimeGate) throw new Error(`Gate reveal target not found: ${nextGateData.id}`);

                const previewBaseZoom = Math.max(0.88, Math.min(savedCameraZoom, 1.0));
                const previewCloseZoom = Math.min(1.18, previewBaseZoom + 0.22);

                camera.position.x = runtimeGate.mesh.position.x;
                camera.position.y = 6;
                camera.position.z = savedCameraPosition.z;
                camera.zoom = previewBaseZoom;
                camera.updateProjectionMatrix();

                // 3. Fade into a clean, HUD-free five-second in-engine "video".
                await setGateCinematicFade(false, 500);

                let revealPlayed = false;
                await animateCameraZoom(previewBaseZoom, previewCloseZoom, 1250, () => {
                    if (revealPlayed) return;
                    revealPlayed = true;

                    updateGateNumeralVisual(runtimeGate, true);
                    igniteGateTorches(runtimeGate.mesh.position.x, runtimeGate.mesh.position.z + 0.5);
                    playAudio('puerta');
                });

                // Hold on the lit numeral and torches long enough for the player to read it.
                await waitMs(1700);

                // 4. Fade out, restore the cleared room, and unlock its exit.
                await setGateCinematicFade(true, 450);
                cinematicGateRevealId = null;
                loadLevelById(originalLevelId, savedPlayerPosition ? savedPlayerPosition.x : 0);
                restoredOriginalRoom = true;

                if (player) {
                    if (savedPlayerPosition) player.mesh.position.copy(savedPlayerPosition);
                    player.mesh.visible = savedPlayerVisible;
                    if (player.playerLight) player.playerLight.visible = savedPlayerLightVisible;
                }

                if (player) {
                    camera.position.x = player.mesh.position.x;
                    camera.position.y = player.mesh.position.y + 6;
                    camera.position.z = savedCameraPosition.z;
                } else {
                    camera.position.copy(savedCameraPosition);
                }
                camera.zoom = savedCameraZoom;
                camera.updateProjectionMatrix();
                cameraDirector.syncFromCamera();

                // Bring the HUD back underneath the black frame, then reveal both
                // gameplay and UI together.
                document.body.classList.remove('gate-unlock-cinematic');
                await setGateCinematicFade(false, 500);
            } catch (error) {
                console.error('[Lumenfall Camera] Gate unlock cinematic failed:', error);

                // Fail safe: never strand the player in the temporary hall.
                if (!restoredOriginalRoom) {
                    cinematicGateRevealId = null;
                    loadLevelById(originalLevelId, savedPlayerPosition ? savedPlayerPosition.x : 0);
                    if (player && savedPlayerPosition) player.mesh.position.copy(savedPlayerPosition);
                    if (player) {
                        player.mesh.visible = savedPlayerVisible;
                        if (player.playerLight) player.playerLight.visible = savedPlayerLightVisible;
                    }
                    camera.position.copy(savedCameraPosition);
                    camera.zoom = savedCameraZoom;
                    camera.updateProjectionMatrix();
                }

                const fade = document.getElementById('gate-cinematic-fade');
                if (fade) fade.remove();
            } finally {
                cinematicGateRevealId = null;
                forceRestoreGameplayAfterGateCinematic();
            }
        }

        // --- FIRST FLAME EVENT (INTRO) ---
        function triggerFirstFlameEvent() {
            if (firstFlameTriggered) return;
            firstFlameTriggered = true;

            // Hide interact prompt to prevent visual dragging
            if (interactPromptMesh) interactPromptMesh.visible = false;

            // 1. Disable Input
            isPaused = true;
            window.isCinematic = true;

            // 2. Camera Pan to Gate #1 (x: -50)
            const startCamPos = camera.position.clone();
            const startZoom = camera.zoom || 1;
            // Keep Z stable so the 2.5D sprites never reveal their flat geometry.
            const targetCamPos = new THREE.Vector3(-50, 4, startCamPos.z);
            const revealZoom = Math.min(1.16, startZoom + 0.16);

            const durationPan = 1500; // 1.5s
            const durationHold = 3000; // 3s
            const durationReturn = 1500; // 1.5s

            const startTime = Date.now();
            let torchesIgnited = false;

            function animateEvent() {
                const now = Date.now();
                const elapsed = now - startTime;

                if (elapsed < durationPan) {
                    // Pan Phase
                    const t = elapsed / durationPan;
                    const smoothT = t * t * (3 - 2 * t); // EaseInOut
                    camera.position.lerpVectors(startCamPos, targetCamPos, smoothT);
                    camera.zoom = THREE.MathUtils.lerp(startZoom, revealZoom, smoothT);
                    camera.updateProjectionMatrix();
                    requestAnimationFrame(animateEvent);
                } else if (elapsed < durationPan + durationHold) {
                    // Hold Phase
                    camera.position.copy(targetCamPos);

                    if (!torchesIgnited) {
                        torchesIgnited = true;

                        // Spawn Fire Logic (Gate 1) + light numeral on the same cinematic beat.
                        const z = startCamPos.z - roomDepth + 0.5;
                        const gateOne = allGates.find(gate => gate.id === 'gate_1');
                        if (gateOne) updateGateNumeralVisual(gateOne, true);
                        igniteGateTorches(-50, z);
                        playAudio('puerta');
                    }
                    requestAnimationFrame(animateEvent);
                } else if (elapsed < durationPan + durationHold + durationReturn) {
                    // Return Phase
                    const panBackStart = durationPan + durationHold;
                    const t = (elapsed - panBackStart) / durationReturn;
                    const smoothT = t * t * (3 - 2 * t);

                    const pPos = player.mesh.position.clone();
                    pPos.y += 6; // Camera offset
                    pPos.z = 14; // Default Z

                    camera.position.lerpVectors(targetCamPos, pPos, smoothT);
                    camera.zoom = THREE.MathUtils.lerp(revealZoom, startZoom, smoothT);
                    camera.updateProjectionMatrix();
                    requestAnimationFrame(animateEvent);
                } else {
                    // Finish
                    window.isCinematic = false;
                    isPaused = false; // Resume game loop
                    if (player) {
                        // Ensure camera is perfectly centered on player
                        camera.position.x = player.mesh.position.x;
                        const targetCameraY = player.mesh.position.y + 6;
                        camera.position.y = targetCameraY;
                        camera.position.z = 14;
                        camera.zoom = startZoom;
                        camera.updateProjectionMatrix();
                        cameraDirector.syncFromCamera();
                    }
                    animate(); // Ensure loop continues
                }
            }
            animateEvent();
        }

        function getCharacterBodyBox(entity, kind = 'player') {
            if (!entity?.mesh) return null;

            const scaleX = Math.abs(entity.mesh.scale.x || 1);
            const scaleY = kind === 'player' ? PLAYER_SCALE : Math.abs(entity.mesh.scale.y || 1);
            const fullWidth = CHARACTER_SPRITE_WIDTH * scaleX;
            const fullHeight = CHARACTER_SPRITE_HEIGHT * scaleY;

            // The mesh origin is the FOOT pivot. Use an intentionally solid body
            // rectangle instead of transparent sprite pixels: legs, torso and head
            // all cause contact damage. This also keeps jump collisions intuitive.
            const widthFactor = kind === 'enemy' ? 0.62 : 0.52;
            const low = kind === 'player' && (entity.crouchFrame >= 3 || entity.action?.name === 'slide');
            const heightFactor = kind === 'enemy' ? .96 : low ? .47 : .88;
            const width = fullWidth * widthFactor;
            const height = fullHeight * heightFactor;
            const bottom = entity.mesh.position.y;
            const top = bottom + height;

            return {
                left: entity.mesh.position.x - width * 0.5,
                right: entity.mesh.position.x + width * 0.5,
                bottom,
                top,
                z: entity.mesh.position.z
            };
        }

        function fullBodyContact(playerEntity, enemyEntity) {
            const playerBox = getCharacterBodyBox(playerEntity, 'player');
            const enemyBox = getCharacterBodyBox(enemyEntity, 'enemy');
            if (!playerBox || !enemyBox) return false;

            // Both actors are designed for the exact same 2.5D gameplay lane.
            if (Math.abs(playerBox.z - enemyBox.z) > 0.35) return false;

            return playerBox.left < enemyBox.right &&
                   playerBox.right > enemyBox.left &&
                   playerBox.bottom < enemyBox.top &&
                   playerBox.top > enemyBox.bottom;
        }

        function animate() {
            if (isPaused && !window.isCinematic) {
                animationFrameId = null;
                return; // Allow cinematic to run
            }
            if (animationFrameId) return;
            animationFrameId = requestAnimationFrame(() => {
                animationFrameId = null;
                animate();
            });
            const elapsed = clock.getDelta();
            const deltaTime = Math.min(elapsed, 0.05);
            if (doorIAtmosphere && !isPaused && !window.isCinematic && audioContext.state === 'running') {
                if (!audioSources.door_i_wind) playAudio('door_i_wind', true, 1, .18);
                if (!audioSources.door_i_rain) playAudio('door_i_rain', true, 1, .26);
                if (gainNodes.ambiente?.gain.value > .36) setAudioVolume('ambiente', .35);
                doorIMoanTimer -= Math.min(elapsed, .25);
                const name = DOOR_I_MOANS[doorIMoanIndex];
                if (doorIMoanTimer <= 0 && audioBuffers[name]) {
                    const rate = .96 + Math.random() * .08;
                    playAudio(name, false, rate, .91);
                    doorIMoanIndex = (doorIMoanIndex + 1) % DOOR_I_MOANS.length;
                    doorIMoanTimer = audioBuffers[name].duration / rate + 3.6 + Math.random() * 3.3;
                }
            }

            // Cinematic Mode: Skip updates, only render
            if (window.isCinematic) {
                // Update specific cinematic elements if needed?
                // For now, just render scene.
                // The animateEvent loop handles camera.
                // But we still want flames to flicker?
                for (let i = allFlames.length - 1; i >= 0; i--) {
                    if (!allFlames[i].update(deltaTime)) {
                        allFlames.splice(i, 1);
                    }
                }
                updateDoorIView(deltaTime);
                renderer.render(scene, camera);
                return;
            }

            if (!isPaused) {
                // Storm Logic
                stormTimerStrike -= deltaTime;
                stormTimerDistant -= deltaTime;

                if (!modularLayout() && stormTimerStrike <= 0) {
                    triggerLightningStrike();
                    stormTimerStrike = Math.random() * 20 + 20; // Reset to 20-40s
                }

                if (!modularLayout() && stormTimerDistant <= 0) {
                    triggerDistantThunder();
                    stormTimerDistant = Math.random() * 7 + 8; // Reset to 8-15s
                }
            }

            if (isGamepadModeActive && !doorIInterior?.riding) {
                handleGamepadInput();
            }

            if (doorIInterior?.riding) {
                cameraDirector.update(deltaTime, player);
                player.playerLight.position.set(player.mesh.position.x, player.mesh.position.y + 1, GAMEPLAY_LANE_Z + 2);
            }
            if (player && !isTransitioning && !doorIInterior?.riding) {
                const attackHeld = isAttackButtonPressed || keysHeld.has('KeyC');
                keyboardVector.set(Number(keysHeld.has('ArrowRight')) - Number(keysHeld.has('ArrowLeft')),
                    Number(keysHeld.has('Space') || keysHeld.has('ArrowUp')) - Number(keysHeld.has('ArrowDown')));
                player.update(deltaTime, { joyVector: keysHeld.size && keyboardVector.lengthSq() ? keyboardVector : joyVector, attackHeld });

                // --- LOGIC: Check Room Clear & Cinematic ---
                if (dungeonRoomIds.includes(currentLevelId)) {
                    const enemiesRemaining = allSimpleEnemies.length + allEnemiesX1.length;
                    if (enemiesRemaining === 0) {
                        if (!completedRooms[currentLevelId]) {
                             completedRooms[currentLevelId] = true; // Mark Complete

                             // Professional progression reveal:
                             // Room I -> show/unlock Gate II, Room II -> Gate III, ... Room V -> Boss Gate VI.
                             // The current room exit becomes available automatically because completedRooms
                             // is already true before the cinematic begins.
                             if (currentLevelId !== 'room_1') triggerNextGateUnlockCinematic(currentLevelId);
                        }
                    }
                }

                // Full-body contact damage. The old logic measured distance between
                // FOOT pivots, so jumping could incorrectly pass through the monster.
                allSimpleEnemies.forEach(enemy => {
                    if (enemy.isAlive && !player.isInvincible && fullBodyContact(player, enemy)) {
                        player.takeDamage(player.maxHealth * 0.05, enemy);
                    }
                });

                allEnemiesX1.forEach(enemy => {
                    if (!enemy.mirror && enemy.isAlive && !enemy.isDying && !player.isInvincible && fullBodyContact(player, enemy)) {
                        player.takeDamage(player.maxHealth * 0.10, enemy);
                    }

                    // Trigger First Flame Event on specific enemy death (Gatekeeper)
                    if (!enemy.isAlive && !firstFlameTriggered && enemy.isGatekeeper) {
                        triggerFirstFlameEvent();
                    }
                });

                // Reset per frame before checks
                isNearInteractable = false;
                interactableObject = null;

                allGates.forEach(gate => {
                    const distance = player.mesh.position.distanceTo(gate.mesh.position);
                    const distanceX = Math.abs(player.mesh.position.x - gate.mesh.position.x);

                    // Atmospheric Dimming ONLY - Glow removed by Director order
                    const gateMesh = gate.mesh.children[0];
                    if (distance < 10) {
                        gateMesh.material.color.setHex(0xffffff);
                    } else {
                        const dimFactor = Math.max(0.2, 1 - (distance / 40));
                        gateMesh.material.color.setScalar(dimFactor);
                    }

                    updateGateNumeralVisual(gate, isGateUnlocked(gate));
                    if (gate.numeralMesh) gate.numeralMesh.quaternion.copy(camera.quaternion);

                    if (distanceX < 4 && (currentLevelId!=='room_1' || Math.abs(player.mesh.position.y-(gate.mesh.position.y+GAMEPLAY_LANE_FOOT_Y))<2)) {
                        isNearInteractable = true;
                        interactableObject = {type: 'gate', object: gate};
                    }
                });

                allPuzzles.forEach(puzzle => {
                    if (!puzzle.isSolved) {
                        const distanceX = Math.abs(player.mesh.position.x - puzzle.mesh.position.x);
                        if (distanceX < 5) {
                            isNearInteractable = true;
                            interactableObject = {type: 'puzzle', object: puzzle};
                        }
                    }
                });

                allStatues.forEach(statue => {
                    const distanceX = Math.abs(player.mesh.position.x - statue.mesh.position.x);
                    if (distanceX < 5) {
                        isNearInteractable = true;
                        interactableObject = {type: 'statue', object: statue};
                    }
                });

                const fixture = doorIAtmosphere?.actionAt(player.mesh.position);
                const moduleDoor = doorIInterior?.actionAt(player.mesh.position);
                let localPrompt = null;
                if (fixture) {
                    const x = DOOR_I_FIXTURE_X[fixture];
                    const locked = (fixture === 'iron' && !doorIFixtures.returnOpen)
                        || (fixture === 'wood' && !doorIFixtures.lever);
                    const label = fixture === 'lever' ? 'leverAction'
                        : locked ? 'inspectAction' : fixture !== 'wood' ? 'crossAction'
                            : doorIFixtures.doorOpen ? 'shaftAction' : 'doorAction';
                    promptAnchor.set(x,groundAt(x)+(fixture === 'lever' ? 1.8 : 2.82),GAMEPLAY_LANE_Z+.05);
                    isNearInteractable = true;
                    interactableObject = { type: 'door-i-fixture' };
                    localPrompt = { label, locked };
                }
                if (moduleDoor) {
                    const lift = moduleDoor.type === 'lift';
                    const locked = !lift && (doorIEncounters.returnLocked(currentLevelId,moduleDoor.to,terrainPreview || isLiveMode) || doorICipher.locked(currentLevelId,moduleDoor.to,terrainPreview || isLiveMode));
                    const label = lift
                        ? (moduleDoor.direction === 'up' ? 'ascendAction' : 'descendAction') : moduleDoor.type === 'save-book' ? 'bookAction' : locked || moduleDoor.type === 'cipher' ? 'inspectAction' : 'crossAction';
                    promptAnchor.set(moduleDoor.x+(lift ? 1.43 : 0),moduleDoor.y+(lift ? 1.1 : 2.66),GAMEPLAY_LANE_Z+.07);
                    isNearInteractable = true;
                    interactableObject = { type: 'door-i-module', fixture: moduleDoor };
                    localPrompt = { label, locked };
                }
                updateInteractionFlame(deltaTime, localPrompt);
                if (isNearInteractable && interactPressed) attemptInteraction();

                const isMoving = Math.abs(joyVector.x) > 0.1;
                if (isMoving && player.isGrounded) {
                    if (!audioSources['pasos']) playAudio('pasos', true);
                } else {
                    if (audioSources['pasos']) stopAudio('pasos');
                }
            }

            interactPressed = false;
            for (let i = allFlames.length - 1; i >= 0; i--) {
                if (!allFlames[i].update(deltaTime)) {
                    allFlames.splice(i, 1);
                }
            }
            for (let i = allFootstepParticles.length - 1; i >= 0; i--) {
                if (!allFootstepParticles[i].update(deltaTime)) {
                    allFootstepParticles.splice(i, 1);
                }
            }
            updateEnemiesLightweight(allSimpleEnemies, deltaTime, 10);
            updateEnemiesLightweight(allEnemiesX1, deltaTime, 10);
            updateEnemyGrowlMix();
            allDecorGhosts.forEach(ghost => {
                // Audio proximity must not sleep with visual culling.
                if (ghost.updateAudio) ghost.updateAudio();
                if (isObjectNearActiveView(ghost, 8)) ghost.update(deltaTime);
            });
            allPuzzles.forEach(puzzle => { if (isObjectNearActiveView(puzzle, 10)) puzzle.update(deltaTime); });
            allPowerUps.forEach(powerUp => { if (isObjectNearActiveView(powerUp, 20)) powerUp.update(deltaTime); });
            if (dustSystem) dustSystem.update();

            for (let i = allProjectiles.length - 1; i >= 0; i--) {
                if (!allProjectiles[i].update(deltaTime)) {
                    scene.remove(allProjectiles[i].mesh);
                    allProjectiles.splice(i, 1);
                }
            }

            doorIBlueFire?.update(deltaTime);
            updateDoorIView(deltaTime);
            renderer.render(scene, camera);
        }

        // ... (UI Elements - Kept as is)
        const startButtonContainer = document.getElementById('start-button-container');
        const startButton = document.getElementById('start-button');
        const introScreen = document.getElementById('intro-screen');
        const introImage = document.getElementById('intro-image');
        const menuScreen = document.getElementById('menu-screen');
        const playButton = document.getElementById('play-button');
        const languageSelect = document.getElementById('language-select');
        const pauseLanguageSelect = document.getElementById('pause-language-select');
        const btnAttack = document.getElementById('btn-attack');
        const btnShoot = document.getElementById('btn-shoot');
        const btnMelee = document.getElementById('btn-melee');
        const pauseMenu = document.getElementById('pause-menu');
        const resumeButton = document.getElementById('resume-button');
        const doorIMap = createDoorIMap({
            pause: pauseGame,
            menu: () => isPaused ? resumeGame() : pauseGame(),
            language: () => currentLanguage,
            passageOpen: () => doorIFixtures.doorOpen,
            returnOpen: () => doorIFixtures.returnOpen,
            visited: visitedDoorIModules,
            location: () => player && doorIModuleAt(currentLevelId, player.mesh.position.x, doorIInterior?.dock)
        });
        const brightnessSlider = document.getElementById('brightness-level');
        const musicVolumeSlider = document.getElementById('music-volume');
        const sfxVolumeSlider = document.getElementById('sfx-volume');
        const musicToggleButton = document.getElementById('music-toggle');
        const sfxToggleButton = document.getElementById('sfx-toggle');
        const transitionOverlay = document.getElementById('transition-overlay');
        const loadingContent = document.getElementById('loading-content');
        const loadingText = document.getElementById('loading-text');
        const dialogueBox = document.getElementById('dialogue-box');
        const gamepadStatus = document.getElementById('gamepad-status');
        const gamepadToggleButton = document.getElementById('gamepad-toggle');
        const vibrationSelect = document.getElementById('vibration-toggle');
        const vibrationTest = document.getElementById('vibration-test');
        const vibrationStatus = document.getElementById('vibration-status');
        const doorIAction = document.getElementById('door-i-action');
        const controlsContainer = document.getElementById('controls');
        const gameOverScreen = document.getElementById('game-over-screen');
        const continueButton = document.getElementById('continue-button');
        const quitButton = document.getElementById('quit-button');
        const agonyOverlay = document.getElementById('agony-overlay');
        const deathVideoContainer = document.getElementById('death-video-container');
        const playerProfileImage = document.getElementById('player-profile-image');
        const energyBarContainer = document.getElementById('energy-bar');

        let currentLanguage = gameSettings.language;
        const translations = {
            es: {
                start: "Empezar",
                loading: "Cargando...",
                play: "JUGAR",
                languageLabel: "Idioma",
                settings: "Opciones",
                musicVolume: "Ambiente",
                sfxVolume: "Efectos",
                resume: "Reanudar",
                gamepadConnected: "Control Conectado",
                audioControls: "Audio",
                brightnessLabel: "Iluminación",
                shoot: "Disparar", melee: "Golpear",
                attack: "Recargar",
                controlsLabel: "Controles", controlLabel: "Entrada",
                activateGamepad: "Táctil", deactivateGamepad: "Mando",
                connectGamepad: "Conecta un mando y pulsa un botón.",
                vibrationLabel: "Vibración", vibrationTest: "Probar vibración",
                vibrationOff: "Apagada", vibrationSoft: "Suave", vibrationStrong: "Fuerte",
                hapticReady: "Prueba la vibración en tu dispositivo.",
                hapticUnavailable: "El navegador o el dispositivo no permite vibrar.",
                hapticSent: "Pulso enviado.", hapticOff: "Vibración desactivada.",
                mute: "Silenciar", unmute: "Activar sonido",
                descendAction: "Bajar en ascensor", ascendAction: "Subir en ascensor", shaftAction: "Entrar al pozo", crossAction: "Cruzar puerta",
                leverAction: "Bajar palanca", doorAction: "Abrir puerta", inspectAction: "Examinar puerta",
                bookAction: "Guardar en el libro",
                bookSaved: "El libro recuerda dónde estás. Partida guardada.",
                bookPreview: "Libro de prueba. Aquí no se guarda la partida.",
                bookSignIn: "Inicia sesión desde AJNLIQ128 para guardar.",
                bookFailed: "No se guardó la partida. Vuelve a intentar cuando haya conexión.",
                cipherClue: "La inscripción del laboratorio dice: primero habló el agua. Solo entonces respondió la piedra.",
                cipherLocked: "Hay dos marcas en la puerta. Busca una pista en el laboratorio.",
                cipherWater: "El agua responde. En la otra orilla algo espera.",
                cipherReset: "La piedra cae sin eco. El mecanismo vuelve al principio.",
                cipherOpen: "Se oye un pestillo en el pasaje bajo.",
                shadowLocked: "La sombra se mueve antes que tú. La salida sigue cerrada.",
                shadowDefeated: "Por un segundo, tus dedos se cierran bajo una manta. Luego vuelve el frío.",
                leverUsed: "El pestillo de madera queda libre.",
                woodLocked: "Un pestillo bloquea la puerta. Busca la palanca.",
                metalLocked: "Necesitas el impulso aéreo para abrir esta reja.",
                "PUERTA BLOQUEADA": "PUERTA BLOQUEADA",
                "PUERTA DESBLOQUEADA": "PUERTA DESBLOQUEADA",
                mysteryDoor: "La puerta susurra: aún no es el momento de cruzar.",
                dialogueFallback: "Una voz antigua responde desde la oscuridad..."
            },
            en: {
                start: "Start",
                loading: "Loading...",
                play: "PLAY",
                languageLabel: "Language",
                settings: "Options",
                musicVolume: "Ambience",
                sfxVolume: "Effects",
                resume: "Resume",
                gamepadConnected: "Gamepad Connected",
                audioControls: "Audio",
                brightnessLabel: "Brightness",
                shoot: "Shoot", melee: "Strike",
                attack: "Reload",
                controlsLabel: "Controls", controlLabel: "Input",
                activateGamepad: "Touch", deactivateGamepad: "Gamepad",
                connectGamepad: "Connect a controller and press a button.",
                vibrationLabel: "Vibration", vibrationTest: "Test vibration",
                vibrationOff: "Off", vibrationSoft: "Soft", vibrationStrong: "Strong",
                hapticReady: "Test the vibration on your device.",
                hapticUnavailable: "The browser or device does not allow vibration.",
                hapticSent: "Pulse sent.", hapticOff: "Vibration is off.",
                mute: "Mute", unmute: "Unmute",
                descendAction: "Lower lift", ascendAction: "Raise lift", shaftAction: "Enter shaft", crossAction: "Go through door",
                leverAction: "Pull lever", doorAction: "Open door", inspectAction: "Inspect door",
                bookAction: "Save in the book",
                bookSaved: "The book remembers where you are. Game saved.",
                bookPreview: "Preview book. This run is not saved.",
                bookSignIn: "Sign in from AJNLIQ128 to save.",
                bookFailed: "Game not saved. Try again when connected.",
                cipherClue: "The lab inscription reads: water spoke first. Only then did stone answer.",
                cipherLocked: "Two marks are cut into the door. Look for a clue in the laboratory.",
                cipherWater: "The water answers. Something waits on the opposite bank.",
                cipherReset: "The stone falls silent. The mechanism resets.",
                cipherOpen: "A latch clicks in the crawl passage.",
                shadowLocked: "The shadow moves before you do. The exit stays closed.",
                shadowDefeated: "For a moment, your fingers curl under a blanket. Then the cold returns.",
                leverUsed: "The wooden door is unlatched.",
                woodLocked: "The door is latched. Look for the lever.",
                metalLocked: "You need the air dash to open this gate.",
                "PUERTA BLOQUEADA": "DOOR LOCKED",
                "PUERTA DESBLOQUEADA": "DOOR UNLOCKED",
                mysteryDoor: "The door whispers: it is not yet time to cross.",
                dialogueFallback: "An ancient voice answers from the darkness..."
            }
        };

        function updateUIText() {
            const lang = translations[currentLanguage];
            document.querySelectorAll('[data-translate-key]').forEach(el => {
                const key = el.dataset.translateKey;
                if (lang[key]) {
                    el.textContent = lang[key];
                }
            });

            btnAttack?.setAttribute('aria-label', lang.attack);
            btnShoot?.setAttribute('aria-label', lang.shoot);
            btnMelee?.setAttribute('aria-label', lang.melee);

            gamepadToggleButton.textContent = isGamepadModeActive
                ? lang.deactivateGamepad
                : lang.activateGamepad;

            for (const button of vibrationSelect.children) {
                button.setAttribute('aria-pressed', String(Number(button.dataset.value) === gameSettings.vibration));
            }
            vibrationTest.disabled = gameSettings.vibration === 0;
            setVibrationStatus(gameSettings.vibration === 0 ? 'hapticOff'
                : hapticsAvailable(isGamepadModeActive) ? 'hapticReady' : 'hapticUnavailable');
            [[musicToggleButton, gameSettings.ambienceMuted], [sfxToggleButton, gameSettings.effectsMuted]]
                .forEach(([button, muted]) => {
                    button.textContent = muted ? lang.unmute : lang.mute;
                    button.setAttribute('aria-pressed', String(muted));
                });
            document.documentElement.lang = currentLanguage;
            if (languageSelect) languageSelect.value = currentLanguage;
            for (const button of pauseLanguageSelect.children) {
                button.setAttribute('aria-pressed', String(button.dataset.value === currentLanguage));
            }

            if (transitionOverlay.classList.contains('visible')) {
                loadingText.textContent = lang.loading;
            }
        }

        function showDialogue(dialogueKey, duration) {
            if (dialogueBox.classList.contains('visible')) return;
            const message = translations[currentLanguage][dialogueKey] || translations[currentLanguage].mysteryDoor;
            dialogueBox.classList.toggle('door-i-note', ['woodLocked','metalLocked','leverUsed','shadowLocked','shadowDefeated'].includes(dialogueKey) || dialogueKey.startsWith('cipher') || dialogueKey.startsWith('book'));
            dialogueBox.textContent = message;
            dialogueBox.classList.add('visible');
            setTimeout(() => {
                dialogueBox.classList.remove('visible');
            }, duration);
        }

        function triggerTransition(destinationId, spawnX = null) {
            if (isTransitioning) return;
            isTransitioning = true;
            doorIAction.hidden = true;
            if (interactPromptMesh) interactPromptMesh.visible = false;
            clearHeldControls();
            const localDoor = Boolean(modularLayout() && modularLayout(destinationId));
            transitionOverlay.classList.toggle('door-i-crossing', localDoor);
            loadingText.textContent = translations[currentLanguage].loading;
            transitionOverlay.classList.add('visible');

            setTimeout(() => {
                loadLevelById(destinationId, spawnX);
                setTimeout(() => {
                    transitionOverlay.classList.remove('visible');
                    isTransitioning = false;
                }, localDoor ? 380 : 1000);
            }, localDoor ? 210 : 400);
        }

        const preloadAudioList = [
            ['pasos', 'assets/audio/characters/joziel/pasos-joziel.mp3'],
            ['ambiente', 'assets/audio/ambience/dungeons/calabozo_de_piedra.mp3'],
            ['puerta', 'assets/audio/puerta-calabozo.mp3'],
            ['door_i_monster_cue', 'assets/audio/ambience/door-i-monster-cue.mp3'],
            ['door_i_rain', 'assets/audio/ambience/door-i-rain.mp3'],
            ['door_i_drip', 'assets/audio/ambience/door-i-drip.mp3'],
            ['door_i_lift_chain', 'assets/audio/sfx/lift-chain.mp3'],
            ['door_i_lift_stop', 'assets/audio/sfx/lift-stop.mp3'],
            ['door_i_bat', 'assets/audio/ambience/door-i-bat.mp3'],
            ['door_i_wind', 'assets/audio/ambience/door-i-wind.mp3'],
            ...DOOR_I_MOANS.map((name, index) => [name, 'assets/audio/ambience/door-i-moan-' + index + '.mp3']),
            ['fantasma_lamento', 'assets/audio/voz-fantasma.mp3'],
            ['jump', 'assets/audio/characters/joziel/jump.mp3'],
            ['fireball_cast', 'assets/audio/characters/joziel/fireball_cast.mp3'],
            ['fireball_impact', 'assets/audio/characters/joziel/fireball_impact.mp3'],
            ['charge', 'assets/audio/characters/joziel/charge.mp3'],
            ['charge_voice', 'assets/audio/characters/joziel/charge-voice-held.ogg'],
            ['charge_voice_release', 'assets/audio/characters/joziel/charge-voice-release.ogg'],
            ['fragment_travel', 'assets/audio/sfx/fragment-travel.ogg?v=dark'],
            ['fragment_arrival', 'assets/audio/sfx/fragment-arrival.ogg?v=dark'],
            ['melee_impact', 'assets/audio/characters/joziel/melee_impact.ogg'],
            ['hurt', 'assets/audio/characters/joziel/hurt.mp3'],
            ['attack_voice', 'assets/audio/characters/joziel/attack_voice.mp3'],
            ['thunder_strike', 'assets/audio/sfx/thunder_strike.mp3'],
            ['thunder_distant', 'assets/audio/sfx/thunder_distant.mp3'],
            ['enemy1_growl', 'assets/audio/enemigos/enemigo-1/cc0/creature_stalk_01.ogg'],
            ['enemy1_step', 'assets/audio/enemigos/enemigo-1/pasos.mp3'],
            ['enemy1_impact', 'assets/audio/enemigos/enemigo-1/impacto.mp3'],
            ['enemy1_hurt', 'assets/audio/enemigos/enemigo-1/cc0/creature_hurt_01.ogg'],
            ['enemy1_hurt_02', 'assets/audio/enemigos/enemigo-1/hurt_02.mp3'],
            ['enemy1_death', 'assets/audio/enemigos/enemigo-1/cc0/creature_die_01.ogg'],
            ['enemy1_death_01', 'assets/audio/enemigos/enemigo-1/death_01.mp3'],
            ['enemy1_death_02', 'assets/audio/enemigos/enemigo-1/death_02.mp3'],
            ['enemy1_death_03', 'assets/audio/enemigos/enemigo-1/death_03.mp3'],
            ['enemy1_death_04', 'assets/audio/enemigos/enemigo-1/death_04.mp3'],
            ['enemy1_death_05', 'assets/audio/enemigos/enemigo-1/death_05.mp3'],
            ['enemy1_roar', 'assets/audio/enemigos/enemigo-1/cc0/creature_roar_01.ogg']
        ];

        async function preloadAssets() {
            mountRendererToCanvasRoot();
            const mainDungeonTextures = new Set(['floorTexture', 'wallTexture', 'torchTexture', 'dustParticle']);
            const textureUrls = Object.entries(assetUrls)
                .filter(([name]) => !terrainPreview || !mainDungeonTextures.has(name))
                .map(([, url]) => url);
            const total = preloadAudioList.length + textureUrls.length;
            let loaded = 0;

            function notifyProgress() {
                loaded++;
                window.dispatchEvent(new CustomEvent('lumenfall:assets-progress', {
                    detail: { loaded, total }
                }));
            }

            const audioPromises = preloadAudioList.map(([name, url]) =>
                loadAudio(name, url)
                    .catch((err) => console.warn(`Audio preload warning (${name}):`, err))
                    .finally(() => notifyProgress())
            );

            const texturePromises = textureUrls.map((url) =>
                new Promise((resolve) => {
                    textureLoader.load(
                        url,
                        () => { notifyProgress(); resolve(); },
                        undefined,
                        () => { notifyProgress(); resolve(); }
                    );
                })
            );

            await Promise.all([...audioPromises, ...texturePromises]);
            window.dispatchEvent(new CustomEvent('lumenfall:ready', { detail: {} }));
        }

        if (document.readyState === 'loading') {
            window.addEventListener('DOMContentLoaded', preloadAssets);
        } else {
            preloadAssets();
        }

        window.addEventListener('lumenfall:start-game', (e) => {
            const { guest } = (e && e.detail) || {};
            if (guest && terrainPreview) {
                window.currentUserData = { guest: true, displayName: 'Invitado' };
                currentLevelId = 'room_1';
            }
            if (startButtonContainer) startButtonContainer.style.display = 'none';
            if (introScreen) introScreen.style.display = 'none';
            if (menuScreen) menuScreen.style.display = 'none';
            mountRendererToCanvasRoot();
            startGame().catch(reportPreviewError);
        });

        window.addEventListener('lumenfall:request-pause', () => {
            pauseGame();
            window.dispatchEvent(new CustomEvent('lumenfall:paused', { detail: {} }));
        });

        window.addEventListener('lumenfall:request-resume', () => {
            resumeGame();
            window.dispatchEvent(new CustomEvent('lumenfall:resumed', { detail: {} }));
        });

        async function startGame() {
            if (isGameStarting || (isLiveMode && !window.LumenfallAuth?.currentUser)) return;
            isGameStarting = true;

            // UX Immediate Feedback
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            vibrateGamepad(25);

            if (playButton) {
                playButton.textContent = translations[currentLanguage].loading;
                playButton.style.opacity = '0.5';
                playButton.style.pointerEvents = 'none';
            }

            try {
                await Promise.all(preloadAudioList.map(([name, url]) => loadAudio(name, url)));
            } catch (error) {
                console.error("Error loading audio", error);
            }
            playAudio('ambiente', true);
            updateAudioSettings();

            mountRendererToCanvasRoot();

            if (menuScreen) menuScreen.style.opacity = 0;
            let didInitialize = false;
            const onTransitionEnd = () => {
                if(didInitialize)return;
                didInitialize=true;
                if (menuScreen) menuScreen.style.display = 'none';
                const bgCanvas = document.getElementById('bg-canvas');
                if (bgCanvas) bgCanvas.style.display = 'block';

                const uiContainer = document.getElementById('ui-container');
                if (uiContainer) uiContainer.style.display = 'flex';

                if (controlsContainer) {
                    controlsContainer.style.opacity = '1';
                    controlsContainer.style.pointerEvents = 'auto';
                }

                try {
                    createInteractionPrompt();
                    player = new Player();
                    window.player = player;
                    doorIMap.enableOptions();
                    let previewEntry;
                    if (terrainPreview || isLiveMode) {
                        currentLevelId = 'room_1';
                        Object.assign(doorIFixtures, { lever: true, doorOpen: true, returnOpen: true });
                        const module = new URLSearchParams(location.search).get('module') || '';
                        if (/^(0?[1-9]|1[0-9]|20)$/.test(module)) {
                            previewEntry = DOOR_I_MODULES[Number(module) - 1];
                        }
                        firstFlameTriggered = true;
                        completedRooms.room_1 = true;
                        window.firstKillHappened = true;
                        doorIMap.acquire({ announce: false });
                    } else {
                        const saved=readDoorIBook(window.LumenfallAuth?.userData?.progress);
                        if(saved){
                            currentDoorIBook=saved.spawn;
                            previewEntry=saved.spawn;
                            Object.assign(doorIFixtures,{lever:saved.flags.lever,doorOpen:saved.flags.doorOpen,returnOpen:saved.flags.returnOpen});
                            firstFlameTriggered=saved.flags.firstFlame;
                            completedRooms.room_1=saved.flags.roomCleared;
                            doorICipher.restore(saved.cipherSolved);
                            doorIEncounters.restore(saved.defeated);
                            if(saved.flags.oldMap){doorIMapFound=true;doorIMap.acquire({announce:false});}
                        }
                    }
                    loadLevelById(previewEntry?.level ?? currentLevelId, previewEntry?.x);
                    animate();
                    const status=document.getElementById('terrain-preview-status'); if(status)status.hidden=true;
                } catch(error) { reportPreviewError(error); console.error(error); isGameStarting=false; }
            };
            if (menuScreen && getComputedStyle(menuScreen).display !== 'none') {
                menuScreen.addEventListener('transitionend', onTransitionEnd, { once: true });
                setTimeout(() => {menuScreen.removeEventListener('transitionend', onTransitionEnd);onTransitionEnd();},1000);
            } else {
                onTransitionEnd();
            }
        }

        function pauseGame() {
            if (isPaused || !player || window.isCinematic || isTransitioning) return;
            isPaused = true;
            pauseOrigin = document.activeElement;
            doorIAction.hidden = true;
            if (player) clearHeldControls();
            stopAudio('ambiente');
            stopAudio('door_i_wind');
            if (doorIAtmosphere) stopDoorIStormAudio();
            stopAudio('door_i_bat');
            stopAudio('door_i_monster_cue');
            DOOR_I_MOANS.forEach(stopAudio);
            stopAudio('pasos');
            stopAudio('door_i_lift_chain');
            stopAudio('door_i_lift_stop');
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
            pauseMenu.classList.add('active');
            updateUIText();
            resumeButton.focus();
            if (isGamepadModeActive) pausedGamepadFrame = requestAnimationFrame(pollPausedGamepad);
        }

        function stopDoorIStormAudio() {
            ['door_i_rain', 'door_i_drip', 'thunder_distant', 'thunder_strike'].forEach(stopAudio);
        }

        function resumeGame() {
            if (!isPaused || doorIMap.open || player?.health <= 0) return;
            isPaused = false;
            playAudio('ambiente', true);
            if (doorIInterior?.riding) {
                playAudio('door_i_lift_chain', false, 1, .72, doorIInterior.rideElapsed);
            }
            pauseMenu.classList.remove('active');
            cancelAnimationFrame(pausedGamepadFrame);
            pausedGamepadFrame = 0;
            pauseOrigin?.focus?.();
            animate();
        }

        function setLanguage(language) {
            currentLanguage = language;
            gameSettings.language = currentLanguage;
            saveGameSettings(gameSettings);
            updateUIText();
            doorIMap.refresh();
        }

        function setVibrationStatus(message) {
            vibrationStatus.textContent = translations[currentLanguage][message];
        }

        function toggleGamepadMode() {
            if (!isGamepadModeActive && !connectedGamepad()) {
                setVibrationStatus('connectGamepad');
                return;
            }
            isGamepadModeActive = !isGamepadModeActive;
            resetJoystick();
            controlsContainer.style.opacity = isGamepadModeActive ? '0' : '1';
            controlsContainer.style.pointerEvents = isGamepadModeActive ? 'none' : 'auto';
            if (isPaused && isGamepadModeActive && !pausedGamepadFrame) {
                pausedGamepadFrame = requestAnimationFrame(pollPausedGamepad);
            }
            updateUIText();
        }

        function pollPausedGamepad() {
            pausedGamepadFrame = 0;
            if (!isPaused || !isGamepadModeActive) return;
            const pressed = !!connectedGamepad()?.buttons[9]?.pressed;
            const resumePressed = pressed && !prevGamepadButtons[9];
            prevGamepadButtons[9] = pressed;
            if (resumePressed) resumeGame();
            if (isPaused) pausedGamepadFrame = requestAnimationFrame(pollPausedGamepad);
        }

        function updateAudioSettings() {
            ambienceAudioBus.gain.setTargetAtTime(gameSettings.ambienceMuted ? 0 : .72 * gameSettings.ambience,
                audioContext.currentTime, .03);
            setSfxMixVolume(gameSettings.effectsMuted ? 0 : gameSettings.effects);
        }

        languageSelect?.addEventListener('change', e => setLanguage(e.target.value));
        pauseLanguageSelect.addEventListener('click', e => {
            const value = e.target.closest('button')?.dataset.value;
            if (value) setLanguage(value);
        });
        function refreshGameSettings() {
            renderer.domElement.style.filter = gameSettings.brightness === 1
                ? '' : `brightness(${gameSettings.brightness})`;
            brightnessSlider.value = String(gameSettings.brightness);
            musicVolumeSlider.value = String(gameSettings.ambience);
            sfxVolumeSlider.value = String(gameSettings.effects);
        }
        brightnessSlider.addEventListener('input', () => {
            gameSettings.brightness = Number(brightnessSlider.value);
            saveGameSettings(gameSettings);
            refreshGameSettings();
        });
        window.addEventListener('lumenfall:settings-change', () => {
            Object.assign(gameSettings, readGameSettings());
            refreshGameSettings();
            setLanguage(gameSettings.language);
            updateAudioSettings();
        });
        refreshGameSettings();

        if (playButton) {
            playButton.addEventListener('click', (e) => {
                // Ensure audio context is resumed inside user interaction
                if (audioContext.state === 'suspended') {
                    audioContext.resume();
                }
                startGame();
            });
            playButton.addEventListener('touchstart', (e) => {
                e.preventDefault(); // Prevent double firing
                // Ensure audio context is resumed inside user interaction
                if (audioContext.state === 'suspended') {
                    audioContext.resume();
                }
                startGame();
            }, { passive: false });
        }
        if (resumeButton) resumeButton.addEventListener('click', resumeGame);
        doorIAction.addEventListener('click', () => {
            if (!isPaused && !isTransitioning && !window.isCinematic && !doorIInterior?.riding) attemptInteraction();
        });
        if (gamepadToggleButton) gamepadToggleButton.addEventListener('click', toggleGamepadMode);
        vibrationSelect.addEventListener('click', e => {
            const value = e.target.closest('button')?.dataset.value;
            if (value === undefined) return;
            gameSettings.vibration = Number(value);
            if (gameSettings.vibration === 0) stopHaptics();
            saveGameSettings(gameSettings);
            updateUIText();
        });
        vibrationTest.addEventListener('click', async () => {
            const result = await pulseHaptics(gameSettings.vibration, isGamepadModeActive, 170);
            const message = result === 'unavailable' ? 'hapticUnavailable' : result === 'off' ? 'hapticOff' : 'hapticSent';
            setVibrationStatus(message);
        });
        [[musicVolumeSlider, 'ambience'], [sfxVolumeSlider, 'effects']].forEach(([slider, field]) => {
            slider.addEventListener('input', () => {
                gameSettings[field] = Number(slider.value);
                updateAudioSettings();
                saveGameSettings(gameSettings);
            });
        });
        [[musicToggleButton, 'ambienceMuted'], [sfxToggleButton, 'effectsMuted']].forEach(([button, field]) => {
            button.addEventListener('click', () => {
                gameSettings[field] = !gameSettings[field];
                updateAudioSettings();
                saveGameSettings(gameSettings);
                updateUIText();
            });
        });

        if (continueButton) continueButton.addEventListener('click', restartLevel);
        if (quitButton) quitButton.addEventListener('click', () => location.reload());

        // ... (Joystick logic - Kept as is)
        const joystickContainer = document.getElementById('joystick-container');
        const joystickKnob = document.getElementById('joystick-knob');
        let isDraggingJoystick = false;
        let joystickTouchId = null;
        let joystickRect;
        let joystickRadius;

        function updateJoystickDimensions() {
            if (joystickContainer) {
                joystickRect = joystickContainer.getBoundingClientRect();
                joystickRadius = joystickContainer.clientWidth / 2 - joystickKnob.clientWidth / 2;
            }
        }

        function moveJoystick(clientX, clientY) {
            let deltaX = clientX - (joystickRect.left + joystickRect.width / 2);
            let deltaY = clientY - (joystickRect.top + joystickRect.height / 2);
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            if (distance > joystickRadius) {
                const angle = Math.atan2(deltaY, deltaX);
                deltaX = joystickRadius * Math.cos(angle);
                deltaY = joystickRadius * Math.sin(angle);
            }
            joystickKnob.style.transform = `translate(-50%, -50%) translate(${deltaX}px, ${deltaY}px)`;
            const deadZone = 10;
            if (joystickRadius > 0) {
                joyVector.x = Math.abs(deltaX) > deadZone ? deltaX / joystickRadius : 0;
                joyVector.y = Math.abs(deltaY) > deadZone ? -deltaY / joystickRadius : 0;
            } else {
                joyVector.x = 0;
                joyVector.y = 0;
            }
        }

        function resetJoystick() {
            joystickKnob.style.transition = 'transform 0.1s ease-out';
            joystickKnob.style.transform = 'translate(-50%, -50%)';
            joyVector.set(0, 0);
        }

        if (joystickContainer) {
            joystickContainer.addEventListener('mousedown', (e) => {
                if (!isPaused && !isGamepadModeActive) {
                    isDraggingJoystick = true;
                    joystickKnob.style.transition = 'none';
                    updateJoystickDimensions();
                    moveJoystick(e.clientX, e.clientY);
                }
            });
        }

        document.addEventListener('mousemove', (e) => {
            if (isDraggingJoystick && joystickTouchId === null && !isGamepadModeActive) {
                moveJoystick(e.clientX, e.clientY);
            }
        });

        document.addEventListener('mouseup', () => {
            if (isDraggingJoystick && joystickTouchId === null && !isGamepadModeActive) {
                isDraggingJoystick = false;
                resetJoystick();
            }
        });

        if (joystickContainer) {
            joystickContainer.addEventListener('touchstart', (e) => {
                if (!isPaused && !isGamepadModeActive && joystickTouchId === null) {
                    e.preventDefault();
                    const touch = e.changedTouches[0];
                    joystickTouchId = touch.identifier;
                    isDraggingJoystick = true;
                    joystickKnob.style.transition = 'none';
                    updateJoystickDimensions();
                    moveJoystick(touch.clientX, touch.clientY);
                }
            }, { passive: false });
        }

        document.addEventListener('touchmove', (e) => {
            if (isDraggingJoystick && joystickTouchId !== null && !isGamepadModeActive) {
                e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const touch = e.changedTouches[i];
                    if (touch.identifier === joystickTouchId) {
                        moveJoystick(touch.clientX, touch.clientY);
                        break;
                    }
                }
            }
        });

        document.addEventListener('touchend', (e) => {
            if (isDraggingJoystick && joystickTouchId !== null && !isGamepadModeActive) {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const touch = e.changedTouches[i];
                    if (touch.identifier === joystickTouchId) {
                        isDraggingJoystick = false;
                        joystickTouchId = null;
                        resetJoystick();
                        break;
                    }
                }
            }
        });

        document.addEventListener('touchcancel', (e) => {
             if (isDraggingJoystick && joystickTouchId !== null && !isGamepadModeActive) {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const touch = e.changedTouches[i];
                    if (touch.identifier === joystickTouchId) {
                        isDraggingJoystick = false;
                        joystickTouchId = null;
                        resetJoystick();
                        break;
                    }
                }
            }
        });

        function handleAttackPressStart() {
            if (isPaused) return;
            isAttackButtonPressed = true;
            if (btnAttack) {
                btnAttack.classList.add('button-active-aura');
                btnAttack.classList.add('pressed');
            }
            vibrateGamepad(75);
        }
        function handleAttackPressEnd() {
            isAttackButtonPressed = false;
            if (btnAttack) {
                btnAttack.classList.remove('button-active-aura');
                btnAttack.classList.remove('pressed');
            }
        }

        let chargePointer = null;
        const actionControls = document.querySelector('.right-controls');
        actionControls?.addEventListener('contextmenu', event => event.preventDefault());
        actionControls?.addEventListener('dragstart', event => event.preventDefault());
        btnAttack?.addEventListener('pointerdown', event => {
            if (isGamepadModeActive || isPaused || event.button !== 0 || chargePointer !== null) return;
            event.preventDefault();
            chargePointer = event.pointerId;
            btnAttack.setPointerCapture(event.pointerId);
            handleAttackPressStart();
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            btnAttack?.addEventListener(type, event => {
                if (event.pointerId !== chargePointer) return;
                chargePointer = null;
                handleAttackPressEnd();
            });
        }
        btnAttack?.addEventListener('keydown', event => {
            if (event.code !== 'Space' && event.code !== 'Enter') return;
            event.preventDefault();
            if (!event.repeat && !isGamepadModeActive && chargePointer === null) handleAttackPressStart();
        });
        btnAttack?.addEventListener('keyup', event => {
            if (event.code !== 'Space' && event.code !== 'Enter') return;
            event.preventDefault();
            if (!isGamepadModeActive && chargePointer === null) handleAttackPressEnd();
        });
        btnAttack?.addEventListener('blur', () => {
            if (!isGamepadModeActive && chargePointer === null) handleAttackPressEnd();
        });
        function clearHeldControls() {
            keysHeld.clear();
            chargePointer = null;
            handleAttackPressEnd();
            player?.interruptCharge();
            resetJoystick();
        }
        window.addEventListener('blur', clearHeldControls);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) clearHeldControls();
        });
        let meleePulseTimer;
        function strikeFromControl() {
            if (isGamepadModeActive || !player?.startAction('melee')) return;
            btnMelee.classList.add('pressed');
            clearTimeout(meleePulseTimer);
            meleePulseTimer = setTimeout(() => btnMelee.classList.remove('pressed'), 140);
        }
        btnMelee?.addEventListener('pointerdown', event => {
            if (event.button === 0) {
                event.preventDefault();
                strikeFromControl();
            }
        });
        btnMelee?.addEventListener('click', event => {
            if (event.detail === 0) strikeFromControl();
        });
        function fireFromControl() {
            if (isPaused || isGamepadModeActive || !player) return;
            player.shoot(joyVector);
            btnShoot.classList.add('button-active-aura', 'pressed');
            setTimeout(() => btnShoot.classList.remove('button-active-aura', 'pressed'), 200);
        }

        btnShoot?.addEventListener('pointerdown', event => {
            if (event.button === 0) fireFromControl();
        });
        btnShoot?.addEventListener('click', event => {
            if (event.detail === 0) fireFromControl();
        });

        if (startButton) {
            startButton.addEventListener('click', () => {
                // FORCE FULLSCREEN ON START
                try {
                    document.documentElement.requestFullscreen().catch(() => {
                        // El navegador puede bloquear fullscreen; no mostramos mensajes nativos.
                    });
                } catch (e) {
                    // Fullscreen es opcional y no debe interrumpir el inicio del juego.
                }

                if (audioContext.state === 'suspended') {
                    audioContext.resume();
                }
                (async () => {
                    try {
                        if (screen.orientation && typeof screen.orientation.lock === 'function') {
                            await screen.orientation.lock('landscape');
                        }
                    } catch (err) {
                        // Algunos navegadores de escritorio no permiten bloquear la orientación.
                        if (err?.name !== 'NotSupportedError') {
                            console.warn('Could not lock orientation:', err);
                        }
                    }
                })();

                if (startButtonContainer) startButtonContainer.style.display = 'none';
                if (introImage) introImage.src = assetUrls.introImage;
                if (introScreen) {
                    introScreen.style.opacity = 0;
                    introScreen.style.pointerEvents = 'none'; // Prevent blocking

                    const onIntroTransitionEnd = () => {
                        introScreen.style.display = 'none';
                        if (menuScreen) {
                            menuScreen.style.backgroundImage = `url('${assetUrls.menuBackgroundImage}')`;
                            menuScreen.style.display = 'flex';
                            setTimeout(() => menuScreen.style.opacity = 1, 10);
                        }
                    };

                    introScreen.addEventListener('transitionend', onIntroTransitionEnd, { once: true });

                    // Fallback in case transitionend fails
                    setTimeout(() => {
                        if (introScreen.style.display !== 'none') {
                            introScreen.removeEventListener('transitionend', onIntroTransitionEnd);
                            onIntroTransitionEnd();
                        }
                    }, 1100);
                }
            });
        }

        function handleResize() {
            updateJoystickDimensions();
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
            camera.aspect = window.innerWidth / window.innerHeight;

            if (camera.aspect < 1) {
                camera.zoom = 1.2;
            } else {
                camera.zoom = 1.0;
            }

            camera.updateProjectionMatrix();
        }

        window.addEventListener('load', () => {
            updateUIText();
            handleResize();
        });
        window.addEventListener('resize', handleResize);

        // --- NEW INPUT HANDLERS FOR INTERACTION ---
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && player?.health > 0 && !doorIMap.open && !isTransitioning && !window.isCinematic) {
                e.preventDefault();
                isPaused ? resumeGame() : pauseGame();
                return;
            }
            if ((e.code === 'Space' || e.code === 'Enter') && e.target?.closest?.('.control-btn')) return;
            if (player && !isPaused && !window.isCinematic && !isTransitioning && !doorIMap.open
                && !e.target?.matches?.('input, select, textarea, [contenteditable]')) {
                if (movementKeys.has(e.code) || e.code === 'KeyC') {
                    e.preventDefault();
                    keysHeld.add(e.code);
                }
                if (!e.repeat && e.code === 'KeyF') player.startAction('melee');
                if (!e.repeat && e.code === 'KeyX') player.shoot(keyboardVector);
            }
            if (!isPaused && (e.key.toLowerCase() === 'e' || e.key === 'Enter')) {
                attemptInteraction();
            }
        });

        window.addEventListener('keyup', event => keysHeld.delete(event.code));

        function onPointerDown(event) {
            if (isPaused) return;

            // Calculate pointer position in normalized device coordinates (-1 to +1) for both components
            let clientX, clientY;

            if (event.changedTouches) {
                clientX = event.changedTouches[0].clientX;
                clientY = event.changedTouches[0].clientY;
            } else {
                clientX = event.clientX;
                clientY = event.clientY;
            }

            pointer.x = (clientX / window.innerWidth) * 2 - 1;
            pointer.y = -(clientY / window.innerHeight) * 2 + 1;

            raycaster.setFromCamera(pointer, camera);

            if (interactPromptMesh && interactPromptMesh.visible) {
                const intersects = raycaster.intersectObject(interactPromptMesh);
                if (intersects.length > 0) {
                    attemptInteraction();
                }
            }
        }

        const bgCanvas = document.getElementById('bg-canvas');
        if (bgCanvas) {
            bgCanvas.addEventListener('mousedown', onPointerDown);
            bgCanvas.addEventListener('touchstart', (e) => {
                // e.preventDefault(); // Don't block other touch behaviors yet
                onPointerDown(e);
            }, { passive: false });
        }
        // ------------------------------------------

        window.addEventListener("gamepadconnected", (e) => {
            gamepadStatus.style.display = 'block';
            updateUIText();
        });
        window.addEventListener("gamepaddisconnected", () => {
            if (connectedGamepad()) return;
            gamepadStatus.style.display = 'none';
            if (isGamepadModeActive) toggleGamepadMode();
            else updateUIText();
        });

        function vibrateGamepad(duration = 50, strong = .8, weak = .8) {
            void pulseHaptics(gameSettings.vibration, isGamepadModeActive, duration, strong, weak);
        }

        function restartLevel() {
            if (!player) return;
            deathVideoContainer.style.display = 'none';
            deathVideoContainer.innerHTML = '';
            agonyOverlay.style.display = 'none';
            agonyOverlay.style.backgroundColor = 'transparent';
            player.health = player.maxHealth;
            player.energyBarFill.style.width = '100%';
            player.checkHealthStatus();
            player.mesh.position.set(0, GAMEPLAY_LANE_FOOT_Y, GAMEPLAY_LANE_Z); // Reset to the shared gameplay lane
            player.mesh.scale.set(PLAYER_SCALE, PLAYER_SCALE, 1);
            player.mesh.visible = true;
            gameOverScreen.style.display = 'none';
            isPaused = false;
            if (audioContext.state === 'suspended') audioContext.resume();
            playAudio('ambiente', true);
            updateAudioSettings();
            loadLevelById(currentDoorIBook?.level ?? currentLevelId,currentDoorIBook?.x ?? null);
            animate();
        }

        function triggerDeathSequence() {
            doorIAction.hidden = true;
            isPaused = true;
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
            for (let key in audioSources) {
                stopAudio(key);
            }
            for (let key in gainNodes) {
                try {
                    gainNodes[key].gain.cancelScheduledValues(audioContext.currentTime);
                    gainNodes[key].gain.setValueAtTime(0, audioContext.currentTime);
                } catch(e) {}
            }

            agonyOverlay.style.display = 'block';
            let startTime = null;
            const duration = 2000;
            const initialScale = player.mesh.scale.clone();

            function animateDeath(timestamp) {
                if (!startTime) startTime = timestamp;
                const elapsed = timestamp - startTime;
                const progress = Math.min(elapsed / duration, 1.0);
                const currentScale = 1.0 - progress;
                player.mesh.scale.set(
                    initialScale.x * currentScale,
                    initialScale.y * currentScale,
                    initialScale.z * currentScale
                );
                if (elapsed < duration - 100) {
                     const flicker = Math.floor(elapsed / 50) % 4;
                     switch(flicker) {
                         case 0: agonyOverlay.style.backgroundColor = 'transparent'; break;
                         case 1: agonyOverlay.style.backgroundColor = 'white'; break;
                         case 2: agonyOverlay.style.backgroundColor = 'transparent'; break;
                         case 3: agonyOverlay.style.backgroundColor = 'black'; break;
                     }
                } else {
                     agonyOverlay.style.backgroundColor = 'white';
                }
                renderer.render(scene, camera);
                if (progress < 1.0) {
                    requestAnimationFrame(animateDeath);
                } else {
                    player.mesh.visible = false;
                    agonyOverlay.style.backgroundColor = 'black';
                    deathVideoContainer.style.display = 'flex';
                    agonyOverlay.style.display = 'none';
                    const video = document.createElement('video');
                    video.id = 'death-video-element';
                    video.src = 'assets/video/muerte-joziel.mp4';
                    video.autoplay = true;
                    video.playsInline = true;
                    video.controls = false;
                    video.style.width = '100%';
                    video.style.height = '100%';
                    video.style.objectFit = 'contain';
                    video.style.position = 'relative';
                    video.style.zIndex = '10001';
                    video.onended = () => {
                        deathVideoContainer.style.display = 'none';
                        deathVideoContainer.innerHTML = '';
                        gameOverScreen.style.display = 'flex';
                    };
                    deathVideoContainer.appendChild(video);
                    video.play().catch(e => {
                        console.error("Error playing death video:", e);
                        video.onended();
                    });
                }
            }
            requestAnimationFrame(animateDeath);
        }

        function handleGamepadInput() {
            const gp = connectedGamepad();
            if (!gp) {
                if (prevGamepadButtons[2]) handleAttackPressEnd();
                prevGamepadButtons = {};
                resetJoystick();
                return;
            }
            const deadzone = 0.2;
            const axisX = gp.axes[0] || 0;
            const axisY = gp.axes[1] || 0;
            joyVector.x = Math.abs(axisX) > deadzone ? axisX : 0;
            joyVector.y = Math.abs(axisY) > deadzone ? -axisY : 0;
            const shootNow = !!gp.buttons[0]?.pressed;
            if (shootNow && !prevGamepadButtons[0]) {
                player.shoot(joyVector);
            }
            prevGamepadButtons[0] = shootNow;
            const attackNow = !!gp.buttons[2]?.pressed;
            if (attackNow && !prevGamepadButtons[2]) {
                handleAttackPressStart();
            } else if (!attackNow && prevGamepadButtons[2]) {
                handleAttackPressEnd();
            }
            prevGamepadButtons[2] = attackNow;
            const meleeNow = !!gp.buttons[1]?.pressed;
            if (meleeNow && !prevGamepadButtons[1]) player?.startAction('melee');
            prevGamepadButtons[1] = meleeNow;
            const interactNow = !!gp.buttons[3]?.pressed;
            if (interactNow && !prevGamepadButtons[3]) {
                interactPressed = true;
            }
            prevGamepadButtons[3] = interactNow;
            const pauseNow = !!gp.buttons[9]?.pressed;
            if (pauseNow && !prevGamepadButtons[9]) {
                isPaused ? resumeGame() : pauseGame();
            }
            prevGamepadButtons[9] = pauseNow;
        }

        // ... (Player Class - Kept as is)
        const auraVertexShader = `
            varying vec2 vUv;
            varying vec3 vViewNormal;
            varying vec3 vViewPosition;
            void main() {
                vUv = uv;
                vViewNormal = normalMatrix * normal;
                vec4 view = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = view.xyz;
                gl_Position = projectionMatrix * view;
            }
        `;

        const auraFragmentShader = `
            uniform sampler2D uTexture;
            uniform vec2 uOffset;
            uniform vec2 uRepeat;
            uniform float uIntensity;
            varying vec2 vUv;
            varying vec3 vViewNormal;
            varying vec3 vViewPosition;

            void main() {
                // Map UVs to Grid
                vec2 uv = vUv * uRepeat + uOffset;
                vec4 color = texture2D(uTexture, uv);

                // Gentle vertical gradient fade at top and bottom ends to eliminate harsh flat square cut-offs
                float fadeBottom = smoothstep(0.0, 0.38, vUv.y);
                float fadeTop = 1.0 - smoothstep(0.62, 1.0, vUv.y);
                float facing = abs(dot(normalize(vViewNormal), normalize(vViewPosition)));
                float fade = pow(fadeBottom * fadeTop, 1.25) * smoothstep(.18, .78, facing);

                gl_FragColor = vec4(color.rgb, color.a * fade * uIntensity);
            }
        `;

        class Player {
             constructor() {
                this.runningTexture = textureLoader.load(assetUrls.runningSprite);
                this.runningBackTexture = textureLoader.load(assetUrls.runningBackSprite);
                this.attackTexture = textureLoader.load(assetUrls.attackSprite);
                this.attackBackTexture = textureLoader.load(assetUrls.attackBackSprite);
                this.jumpTexture = textureLoader.load(assetUrls.jumpSprite);
                this.jumpBackTexture = textureLoader.load(assetUrls.jumpBackSprite);
                this.actionTextures = loadActionTextures(THREE, textureLoader);

                // Configuración de Filtros (Pixel Art)
                [this.runningTexture, this.runningBackTexture, this.attackTexture,
                 this.jumpTexture, this.jumpBackTexture].forEach(tex => {
                    tex.magFilter = THREE.NearestFilter;
                    tex.minFilter = THREE.NearestFilter;
                });

                // Configuración de Repetición (Grid/Strip)
                // Both directional run atlases use an 8×2 grid of 192 px cells.
                this.runningTexture.repeat.set(0.125, 0.5);
                this.runningBackTexture.repeat.set(0.125, 0.5);
                this.runDistance = 0;
                this.runStopTime = null;

                // 5. Jump (Right): 3x2 Grid (664x1014)
                this.jumpTexture.repeat.set(1/3, 0.5);
                // 6. Jump (Left): 8x1 Strip (1600x297)
                this.jumpBackTexture.repeat.set(0.125, 1);

                // 7. Attack (Right): 4x2 Grid (943x490)
                this.attackTexture.repeat.set(0.25, 0.5);
                // 8. Attack (Left): 6x1 Strip (Horizontal) - 1 Row Confirmed
                this.attackBackTexture.magFilter = THREE.NearestFilter;
                this.attackBackTexture.minFilter = THREE.NearestFilter;
                this.attackBackTexture.repeat.set(1/6, 1);

                const playerHeight = CHARACTER_SPRITE_HEIGHT;
                const playerWidth = CHARACTER_SPRITE_WIDTH;

                const playerGeometry = new THREE.PlaneGeometry(playerWidth, playerHeight);
                // El borde inferior del plano es el pivote: escalar o cambiar de
                // animación nunca puede desplazar los pies fuera del carril.
                playerGeometry.translate(0, playerHeight / 2 - GAMEPLAY_LANE_FOOT_Y / PLAYER_SCALE, 0);

                const playerMaterial = new THREE.MeshBasicMaterial({
                    map: this.runningTexture,
                    transparent: true,
                    side: THREE.DoubleSide,
                    alphaTest: 0.5,
                    depthWrite: false
                });
                this.standardMaterial = playerMaterial;

                this.mesh = new THREE.Mesh(playerGeometry, playerMaterial);
                this.slideEffects = createSlideEffects(THREE, this.mesh);
                this.combatEffects = createCombatEffects(THREE, this.mesh);
                this.action = null;
                this.slideHeld = false;
                this.airJumpAvailable = false;
                this.crouchFrame = 0;
                this.crawlTime = 0;
                this.airFlipTime = null;
                this.pendingKnockdown = null;
                this.chargeTime = 0;
                this.chargePose = 0;
                this.chargeExitFrom = 0;
                this.chargeAura = 0;
                this.abilities = { doubleJump: true, energy: true };
                this.idleGestureDelay = firstIdleGestureDelay();
                this.mesh.position.y = GAMEPLAY_LANE_FOOT_Y;
                this.mesh.position.z = GAMEPLAY_LANE_Z; // Forward lane
                this.mesh.scale.set(PLAYER_SCALE, PLAYER_SCALE, 1);
                this.mesh.castShadow = true;
                this.mesh.frustumCulled = false;
                this.mesh.renderOrder = 10;
                scene.add(this.mesh);

                this.playerLight = new THREE.PointLight(0x00FFFF, 1.2, 12);
                scene.add(this.playerLight);

                this.floorLight = new THREE.PointLight(0x00FFFF, 2.0, 15);
        this.floorLight.position.set(0, 0.1, 0);
                this.mesh.add(this.floorLight);

                // --- NEW AURA VFX ---
                this.auraTexture = textureLoader.load(assetUrls.chargingAura);
                this.auraTexture.magFilter = THREE.NearestFilter;
                this.auraTexture.minFilter = THREE.NearestFilter;

                this.auraGeometry = new THREE.CylinderGeometry(1.85, 1.85, 4.8, 24, 1, true);
                this.auraMaterial = new THREE.ShaderMaterial({
                    uniforms: {
                        uTexture: { value: this.auraTexture },
                        uRepeat: { value: new THREE.Vector2(1/6, 1/2) },
                        uIntensity: { value: 0 },
                        uOffset: { value: new THREE.Vector2(0, 0) }
                    },
                    vertexShader: auraVertexShader,
                    fragmentShader: auraFragmentShader,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                this.auraMesh = new THREE.Mesh(this.auraGeometry, this.auraMaterial);
                this.auraMesh.visible = false;
                this.auraMesh.position.y = 1.3; // Center cylinder around player body/feet
                this.auraMesh.position.z = 0.0; // Perfectly centered on Joziel's 3D plane
                this.mesh.add(this.auraMesh);

                this.auraCurrentFrame = 0;
                this.auraFrameTimer = 0;

                this.create3DProxy();

            // Charging State Variables
            this.chargingState = 'none'; // 'none', 'start', 'loop', 'end'

            // Idle State Variables
            this.idleTimer = 0;
            this.idleGestureIndex = 0;
            this.pendingShot = null;

            // Suction Particles for Loop Phase
            this.suctionParticles = new ImpactParticleSystem(scene, this.mesh.position); // Reusing logic or creating simplified?
            // Actually ImpactParticleSystem is an explosion. We need implosion.
            // Let's create a custom particle group for suction using the spark texture.
            this.createSuctionParticles();

                this.currentState = 'idle';
                this.currentFrame = 0;
                this.lastFrameTime = 0;
                this.isFacingLeft = false;
                this.isGrounded = true;
                this.velocity = new THREE.Vector3();
                this.jumpPower = 0.5;
                this.gravity = -0.025;
                this.isJumping = false;
                this.minPlayerX = -playableAreaWidth/2 + 1.5;
                this.maxPlayerX = playableAreaWidth/2 - 1.5;
                this.jumpInputReceived = false;
                this.shootCooldown = 0;
                this.shootCooldownDuration = 0.5;


                this.maxHealth = 100;
                this.health = this.maxHealth;
                this.energyBarFill = document.getElementById('energy-fill');

                // Initialize Plasma Classes
                if(this.energyBarFill) {
                    this.energyBarFill.classList.add('plasma-fill', 'plasma-green');
                }

                this.isInvincible = false;
                this.invincibilityDuration = 3;
                this.invincibilityTimer = 0;
                this.isAbsorbing = false;
                this.hasPlayedIdleIntro = false;

                this.maxPower = 100;
                this.power = this.maxPower;
                this.powerBarFill = document.getElementById('power-fill');

                if(this.powerBarFill) {
                    this.powerBarFill.classList.add('plasma-fill', 'plasma-blue');
                }

                // Also initialize Spectral Bar if found
                this.spectralBarFill = document.getElementById('spectral-fill');
                if(this.spectralBarFill) {
                    this.spectralBarFill.classList.add('plasma-fill', 'plasma-purple');
                }

                // Soul System Initialization
                this.currentSouls = 0;
                this.soulCharges = 0;
                this.soulChargesDisplay = document.getElementById('soul-charges-count');

            }

            addSouls(amount) {
                this.currentSouls += amount;
                if (this.currentSouls >= 100) {
                    this.currentSouls -= 100;
                    this.soulCharges++;

                    // Visual/Audio Feedback for Level Up
                    this.triggerSwell('spectral-bar');
                    // Optional: Play a special sound?
                }

                // Update UI
                if (this.spectralBarFill) {
                    // Update HEIGHT because CSS uses height for vertical fill
                    this.spectralBarFill.style.height = `${this.currentSouls}%`;
                }

                if (this.soulChargesDisplay) {
                    this.soulChargesDisplay.textContent = this.soulCharges;
                    // Pop animation
                    this.soulChargesDisplay.style.transform = "scale(1.5)";
                    setTimeout(() => {
                        if(this.soulChargesDisplay) this.soulChargesDisplay.style.transform = "scale(1)";
                    }, 200);
                }
            }

            triggerImpactFlash(type) {
                this.combatEffects.collect(type === 'health' ? 0x54ff7c : type === 'power' ? 0x55cfff : 0xb064ff);
            }

        createSuctionParticles() {
            const count = 20;
            const geo = new THREE.BufferGeometry();
            const positions = new Float32Array(count * 3);
            for(let i=0; i<count * 3; i++) positions[i] = 0;
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            const mat = new THREE.PointsMaterial({
                map: sparkMap,
                color: 0x00FFFF,
                size: 0.5,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            this.suctionPoints = new THREE.Points(geo, mat);
            this.suctionPoints.visible = false;
            this.mesh.add(this.suctionPoints); // Attach to player

            this.suctionData = [];
            for(let i=0; i<count; i++) {
                this.suctionData.push({
                    x: 0, y: 0, z: 0,
                    speed: 0,
                    angle: 0,
                    radius: 0
                });
            }
        }

        updateSuctionParticles(deltaTime) {
            if (this.chargingState !== 'loop') {
                this.suctionPoints.visible = false;
                return;
            }
            this.suctionPoints.visible = true;
            this.suctionPoints.material.opacity = 1.0;

            const positions = this.suctionPoints.geometry.attributes.position.array;

            for(let i=0; i<this.suctionData.length; i++) {
                let p = this.suctionData[i];
                if (p.radius <= 0.1) {
                    // Reset to outer rim
                    p.radius = 2.0 + Math.random() * 1.5;
                    p.angle = Math.random() * Math.PI * 2;
                    p.speed = 3.0 + Math.random() * 2.0;
                    // Random height relative to player center
                    p.y = (Math.random() - 0.5) * 3.0;
                }

                p.radius -= p.speed * deltaTime;

                const x = Math.cos(p.angle) * p.radius;
                const z = Math.sin(p.angle) * p.radius;

                positions[i*3] = x;
                positions[i*3+1] = p.y; // Keep Y relatively stable or spiral?
                positions[i*3+2] = z;
            }
            this.suctionPoints.geometry.attributes.position.needsUpdate = true;
            this.suctionPoints.rotation.y += 5.0 * deltaTime; // Rotate whole system
        }

            checkHealthStatus() {
                const pct = this.health / this.maxHealth;
                if (pct <= 0.2 && this.health > 0) {
                    // Critical Plasma State (Red)
                    this.energyBarFill.classList.remove('plasma-green');
                    this.energyBarFill.classList.add('plasma-red');

                    energyBarContainer.classList.add('low-health-pulse');
                    playerProfileImage.classList.add('hud-shake');
                } else {
                    // Normal Plasma State (Green)
                    this.energyBarFill.classList.remove('plasma-red');
                    this.energyBarFill.classList.add('plasma-green');

                    energyBarContainer.classList.remove('low-health-pulse');
                    playerProfileImage.classList.remove('hud-shake');
                }
            }

            triggerSwell(elementId) {
                const container = document.getElementById(elementId);
                if (container) {
                    container.classList.remove('swell-active');
                    void container.offsetWidth; // Trigger reflow
                    container.classList.add('swell-active');

                    // Auto-remove after animation (300ms)
                    setTimeout(() => {
                        if (container) container.classList.remove('swell-active');
                    }, 300);
                }
            }

            restoreHealth(amount) {
                this.health = Math.min(this.maxHealth, this.health + amount);
                this.energyBarFill.style.width = `${(this.health / this.maxHealth) * 100}%`;
                this.checkHealthStatus();
                this.triggerSwell('energy-bar');
            }

            restorePower(amount) {
                this.power = Math.min(this.maxPower, this.power + amount);
                this.powerBarFill.style.width = `${(this.power / this.maxPower) * 100}%`;
                this.triggerSwell('power-bar');
            }

            restorePowerAndHealth() {
                this.restoreHealth(this.maxHealth * 0.05);
                this.restorePower(this.maxPower * 0.05);
            }

            applyKnockback(enemy, force) {
                const direction = this.mesh.position.x > enemy.mesh.position.x ? 1 : -1;
                this.velocity.x = direction * force;
            }

            takeDamage(amount, enemy) {
                if (this.isInvincible || this.health <= 0) return;
                this.health -= amount;
                this.isInvincible = true;
                this.invincibilityTimer = this.invincibilityDuration;
                playAudio('hurt', false, 0.9 + Math.random() * 0.2);
                if (gainNodes['hurt'] && audioSources['hurt']) {
                    const now = audioContext.currentTime;
                    gainNodes['hurt'].gain.setValueAtTime(0.5, now);
                    gainNodes['hurt'].gain.linearRampToValueAtTime(0, now + 1.0);
                    audioSources['hurt'].stop(now + 1.0);
                }
                const airborne = !this.isGrounded;
                const strong = amount >= this.maxHealth * .1;
                const fromFront = (enemy.mesh.position.x < this.mesh.position.x) === this.isFacingLeft;
                const knockdown = fromFront ? 'hurt-back' : 'hurt-front';
                this.applyKnockback(enemy, strong ? .4 : .15);
                this.airJumpAvailable = false;
                this.airFlipTime = null;
                this.pendingShot = null;
                this.pendingKnockdown = null;
                this.cancelAction();
                if (this.health > 0) {
                    if (airborne) {
                        this.pendingKnockdown = strong ? knockdown : null;
                        this.setAction('hurt-air');
                    } else {
                        this.setAction(strong ? knockdown : 'hurt-light');
                    }
                }
                this.energyBarFill.style.width = `${(this.health / this.maxHealth) * 100}%`;
                this.checkHealthStatus();
                if (this.health <= 0) {
                    this.health = 0;
                    triggerDeathSequence();
                }
            }

            setAction(name, onContact) {
                this.interruptCharge();
                this.currentState = name;
                this.action = { name, time: 0, frame: -1, onContact };
            }

            startAction(name, onContact) {
                if (name === 'melee' && this.action?.name === 'melee' && !isPaused) {
                    if (this.action.stage >= MELEE_STAGES.length - 1 || this.action.queued) return false;
                    this.action.queued = true;
                    return true;
                }
                if (isPaused || window.isCinematic || isTransitioning || doorIInterior?.riding
                    || this.health <= 0 || this.action || !this.isGrounded || this.currentState === 'shooting') return false;
                this.setAction(name, onContact);
                if (name === 'melee') this.action.stage = 0;
                if (name === 'slide') {
                    this.action.damaged = new Set();
                    startSlideSound();
                }
                return true;
            }

            cancelAction() {
                this.interruptCharge();
                this.action = null;
                this.slideEffects.reset();
                this.combatEffects.reset();
                this.resetIdleAnimation();
                this.currentFrame = -1;
                this.lastFrameTime = 0;
                this.currentState = this.isGrounded ? 'idle' : 'jumping';
            }

            hitWithMelee({ damage, reach, height = 1.45, hitEnemies = null }) {
                const position = this.mesh.position;
                const direction = this.isFacingLeft ? -1 : 1;
                const layout = modularLayout();
                let closest = reach;
                let enemy = null;
                for (const enemies of [allSimpleEnemies, allEnemiesX1]) {
                    for (const candidate of enemies) {
                        if (!candidate.isAlive || candidate.isDying || hitEnemies?.has(candidate)) continue;
                        const target = candidate.mesh.position;
                        const distance = (target.x - position.x) * direction;
                        if (distance < -.12 || distance > closest
                            || Math.abs(target.y - position.y) > height || Math.abs(target.z - position.z) > 1.5) continue;
                        if (layout && traceDoorITerrain(position.x, position.y, target.x, target.y, 0, layout) !== null) continue;
                        closest = distance;
                        enemy = candidate;
                    }
                }
                if (!enemy) return;
                hitEnemies?.add(enemy);
                enemy.takeHit(damage);
                showDoorIStrike(enemy, {x:position.x, y:position.y + (height < 1 ? .55 : 1.9), z:position.z}, direction, 0);
                playAudio('melee_impact', false, damage >= .6 ? .91 : 1.06, .66);
                vibrateGamepad(55, .35, .35);
            }

            launchMeleeWave(stage) {
                const facing = this.isFacingLeft ? -1 : 1;
                const [x, y] = this.isFacingLeft ? stage.left : stage.right;
                this.combatEffects.strike((x / 192 - .5) * CHARACTER_SPRITE_WIDTH,
                    (1 - y / 192) * CHARACTER_SPRITE_HEIGHT - GAMEPLAY_LANE_FOOT_Y / PLAYER_SCALE, facing);
                playAudio('attack_voice', false, stage.damage >= .6 ? .92 : 1.05, .26);
                this.hitWithMelee(stage);
            }

            resetIdleAnimation() {
                if (!this.idleTimer) return;
                this.idleTimer = 0;
                this.idleGestureDelay = firstIdleGestureDelay();
            }

            updateIdleAnimation(deltaTime) {
                this.idleTimer += deltaTime;
                const elapsed = this.idleTimer - this.idleGestureDelay;
                let frame = IDLE_REST_FRAME;
                if (elapsed >= 0) {
                    const pose = idleGestureFrame(this.idleGestureIndex, elapsed);
                    if (pose === null) {
                        this.idleGestureIndex = (this.idleGestureIndex + 1) % IDLE_GESTURES.length;
                        this.idleGestureDelay = this.idleTimer + idleGestureInterval();
                    } else {
                        frame = pose;
                    }
                }
                if (frame === IDLE_REST_FRAME) {
                    const ease = Math.min(1, this.idleTimer * 2);
                    this.mesh.scale.y = PLAYER_SCALE * (1 + .005 * ease * Math.sin(this.idleTimer * 1.7));
                }
                this.showActionFrame('idle-gesture', frame);
            }

            showActionFrame(name, frame) {
                const texture = actionTexture(this.actionTextures, name, this.isFacingLeft, frame);
                this.standardMaterial.map = texture;
            }

            updateAction(deltaTime) {
                const action = this.action;
                if (action.name === 'hurt-air') {
                    this.showActionFrame('hurt-front', 1);
                    return;
                }
                if (action.name === 'hurt-light') {
                    this.showActionFrame('hurt-front', action.time < .18 ? 1 : 0);
                    action.time += deltaTime;
                    if (action.time >= .27) this.cancelAction();
                    return;
                }
                const { first: clipFirst = 0, cols, rows = 1, fps } = ACTION_CLIPS[action.name];
                const stage = action.name === 'melee' ? MELEE_STAGES[action.stage] : null;
                const first = stage?.first ?? clipFirst;
                const last = stage?.last ?? cols * rows - 1;
                const frame = Math.min(last, first + Math.floor(action.time * fps));
                if (frame !== action.frame) {
                    this.showActionFrame(action.name, frame);
                    if (action.name === 'lever' && action.frame < 4 && frame >= 4) action.onContact?.();
                    if (stage && action.frame < stage.impact && frame >= stage.impact) this.launchMeleeWave(stage);
                    action.frame = frame;
                }
                action.time += deltaTime;
                if (frame < last || action.time < (last - first + 1) / fps) return;
                if (stage && action.queued) {
                    action.stage++;
                    action.frame = -1;
                    action.time = 0;
                    action.queued = false;
                } else {
                    this.action = null;
                    this.currentFrame = -1;
                    this.currentState = this.isGrounded ? 'idle' : 'jumping';
                }
            }

            interruptCharge() {
                this.chargingState = 'none';
                this.isAbsorbing = false;
                fadeAudio('charge', .12);
                fadeAudio('charge_voice', .13);
                fadeAudio('charge_voice_release', .10);
            }

            updateCharge(deltaTime, held, canFinish) {
                if (held) {
                    if (this.chargingState === 'none' || this.chargingState === 'end') {
                        this.chargingState = 'start';
                        this.chargeTime = 0;
                        fadeAudio('charge_voice_release', .13);
                        // The original energy loop is mastered low compared with the voices.
                        playAudio('charge', true, .96, 6.8);
                        // The opening plays once. Only the sustained part of the same voice loops.
                        playAudio('charge_voice', true, 1, .84, 0, chargeVoiceLoop);
                        vibrateGamepad(100, .55, .55);
                    }
                    this.chargeTime += deltaTime;
                    this.chargePose = chargeFrame(this.chargeTime);
                    if (this.chargePose === CHARGE_POSE) this.chargingState = 'loop';
                    this.power = Math.min(this.maxPower, this.power + 10 * deltaTime);
                    this.powerBarFill.style.width = `${this.power / this.maxPower * 100}%`;
                    return true;
                }
                if (this.chargingState === 'none') return false;
                if (this.chargingState !== 'end') {
                    const voiceLevel = Math.min(1, this.chargeTime / .7);
                    this.chargingState = 'end';
                    this.chargeExitFrom = this.chargePose;
                    this.chargeTime = 0;
                    fadeAudio('charge', .16);
                    fadeAudio('charge_voice', .23);
                    if (canFinish && voiceLevel >= .32) {
                        playAudio('charge_voice_release', false, 1, .66 * voiceLevel);
                    }
                }
                this.chargeTime += deltaTime;
                this.chargePose = chargeFrame(this.chargeTime, this.chargeExitFrom);
                if (this.chargeTime < .33) return true;
                this.chargingState = 'none';
                return false;
            }

            shoot(aimVector) {
                if (!this.abilities.energy || doorIInterior?.riding || isTransitioning || this.action || this.health <= 0) return;
                const powerCost = this.maxPower * 0.05;
                if (this.power < powerCost || this.shootCooldown > 0) return;
                this.interruptCharge();
                this.power -= powerCost;
                this.powerBarFill.style.width = `${(this.power / this.maxPower) * 100}%`;
                vibrateGamepad(50, 0.5, 0.5);
                playAudio('attack_voice', false, 0.9 + Math.random() * 0.2);

                const direction = new THREE.Vector2(this.isFacingLeft ? -1 : 1, 0);
                if (aimVector && Math.abs(aimVector.y) > 0.3) direction.y = aimVector.y;
                const release = this.isFacingLeft ? SHOT_RELEASE.left : SHOT_RELEASE.right;
                this.pendingShot = { direction: direction.normalize(), release };
                this.shootCooldown = this.shootCooldownDuration;
                this.currentState = 'shooting';
                this.currentFrame = release.frame - 2;
                this.lastFrameTime = 0;
            }

            releaseShot() {
                const { direction, release } = this.pendingShot;
                const position = this.mesh.position.clone();
                position.x += (release.x / 192 - .5) * CHARACTER_SPRITE_WIDTH * PLAYER_SCALE;
                position.y += (1 - release.y / 192) * CHARACTER_SPRITE_HEIGHT * PLAYER_SCALE
                    - GAMEPLAY_LANE_FOOT_Y;
                currentDoorIBlueFire()?.cast(position, Math.atan2(direction.y,direction.x));
                allProjectiles.push(new Projectile(scene, position, direction));
                this.pendingShot = null;
                playAudio('fireball_cast', false, 0.9 + Math.random() * 0.2, 0.5, 0.4);
            }

            create3DProxy() {
                this.proxyGroup = new THREE.Group();
                const material = new THREE.MeshStandardMaterial({
                    color: 0x000000,
                    roughness: 0.2,
                    metalness: 1.0,
                    transparent: true,
                    opacity: 0.1,
                    blending: THREE.AdditiveBlending,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });
                const shadowMaterial = new THREE.MeshDepthMaterial({
                    depthPacking: THREE.RGBADepthPacking
                });
                const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.0, 8), material);
        torso.position.y = 1.9; // Shifted +2.1
                torso.castShadow = true;
                torso.customDepthMaterial = shadowMaterial;
                this.proxyGroup.add(torso);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), material);
        head.position.y = 3.3; // Shifted +2.1
                head.castShadow = true;
                head.customDepthMaterial = shadowMaterial;
                this.proxyGroup.add(head);
                const armGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8);
                const leftArm = new THREE.Mesh(armGeo, material);
        leftArm.position.set(-0.35, 2.5, 0); // Shifted +2.1
                leftArm.rotation.z = Math.PI / 6;
                leftArm.castShadow = true;
                leftArm.customDepthMaterial = shadowMaterial;
                this.proxyGroup.add(leftArm);
                const rightArm = new THREE.Mesh(armGeo, material);
        rightArm.position.set(0.35, 2.5, 0); // Shifted +2.1
                rightArm.rotation.z = -Math.PI / 6;
                rightArm.castShadow = true;
                rightArm.customDepthMaterial = shadowMaterial;
                this.proxyGroup.add(rightArm);
                this.proxyGroup.position.z = -0.2;
                this.mesh.add(this.proxyGroup);
            }


            update(deltaTime, controls) {
                const wasFacingLeft = this.isFacingLeft;
                this.isAbsorbing = controls.attackHeld && this.abilities.energy;

                if (this.isInvincible) {
                    const recovering = this.action?.name.startsWith('hurt-');
                    if (!recovering) this.invincibilityTimer = Math.max(0, this.invincibilityTimer - deltaTime);
                    this.isInvincible = this.invincibilityTimer > 0;
                    const blink = recovering || this.invincibilityTimer > this.invincibilityDuration - .42;
                    this.mesh.material.opacity = blink && Math.floor(performance.now() / 90) % 2 ? .56 : 1;
                }

                this.combatEffects.update(deltaTime);
                if (this.shootCooldown > 0) {
                    this.shootCooldown -= deltaTime;
                }

                const joyX = controls.joyVector.x;
                const joyY = controls.joyVector.y;
                const isMoving = Math.abs(joyX) > 0.1;
                const previousState = this.currentState;

                const jumpHeld = joyY > .5;
                const jumpPressed = jumpHeld && !this.jumpInputReceived;
                const down = joyY < -.5;
                const downPressed = down && !this.slideHeld;
                const modular = modularLayout();
                const bodyHeight = CHARACTER_SPRITE_HEIGHT * PLAYER_SCALE * .88;
                const bodyRadius = JOZIEL_WALL_RADIUS;
                this.lowClearance = this.isGrounded && !hasHeadroom(modular, this.mesh.position.x,
                    this.mesh.position.y, bodyHeight, bodyRadius);
                this.jumpInputReceived = jumpHeld;
                this.slideHeld = down;

                if (downPressed && isMoving && previousState === 'running' && this.startAction('slide')) {
                    this.isFacingLeft = joyX < 0;
                }
                if (this.action) {
                    if (this.action.name === 'slide') {
                        const t = this.action.time;
                        const impulse = Math.min(1, t / .11);
                        const coast = Math.max(0, 1 - Math.max(0, t - .11) / .52);
                        const speed = moveSpeed * (.88 + .52 * impulse) * coast;
                        this.velocity.x = this.isFacingLeft ? -speed : speed;
                    } else if (this.action.name.startsWith('hurt-')) {
                        this.velocity.x *= .85;
                    } else {
                        this.velocity.x = 0;
                    }
                } else {
                    if (isMoving) {
                        this.velocity.x = moveSpeed * joyX;
                        if (this.currentState !== 'shooting') this.isFacingLeft = joyX < 0;
                    } else {
                        this.velocity.x *= .9;
                    }

                    if (jumpPressed && !this.lowClearance && (this.isGrounded || this.airJumpAvailable)
                        && this.currentState !== 'shooting') {
                        const second = !this.isGrounded;
                        this.airJumpAvailable = !second && (terrainPreview || this.abilities.doubleJump);
                        if (second) this.airFlipTime = 0;
                        this.isJumping = true;
                        this.isGrounded = false;
                        this.velocity.y = this.jumpPower * (second ? .78 : 1);
                        this.interruptCharge();
                        this.currentState = 'jumping';
                        this.currentFrame = -1;
                        playAudio('jump', false, second ? 1.14 : 1, .5, .1);
                        vibrateGamepad(100, .5, .5);
                    }

                    const canCharge = this.isGrounded && !isMoving && !jumpHeld && !down && !this.lowClearance
                        && this.currentState !== 'shooting';
                    const chargeAllowed = canCharge && this.abilities.energy;
                    const chargeActive = this.updateCharge(deltaTime, chargeAllowed && controls.attackHeld, chargeAllowed);
                    if (this.currentState !== 'shooting') {
                        if (canCharge && chargeActive) {
                            this.velocity.x = 0;
                            this.currentState = 'charging';
                        } else if (!this.isGrounded) this.currentState = 'jumping';
                        else if (down || this.lowClearance) {
                            this.currentState = isMoving ? 'crawl' : 'crouch';
                            this.velocity.x = isMoving ? moveSpeed * joyX * .36 * Math.min(1, this.crawlTime / .34) : 0;
                        } else if (isMoving) {
                            this.currentState = 'running';
                            if (Math.random() < .3) {
                                allFootstepParticles.push(new FootstepParticle(scene, this.mesh.position.x,
                                    modularLayout() ? this.mesh.position.y - GAMEPLAY_LANE_FOOT_Y + .2 : .2,
                                    this.mesh.position.z));
                            }
                        } else if (this.currentState !== 'landing') this.currentState = 'idle';
                    }
                }
                if (this.action) this.isAbsorbing = false;
                if (this.currentState === 'crouch') this.velocity.x = 0;

                const oldX=this.mesh.position.x, oldY=this.mesh.position.y;
                const wasGrounded=this.isGrounded;
                if (!this.isGrounded) this.velocity.y += this.gravity;
                this.mesh.position.y += this.velocity.y;
                this.mesh.position.x += this.velocity.x;
                this.mesh.position.z = GAMEPLAY_LANE_Z;
                if (modular?.ceilings?.length) {
                    const low = this.currentState === 'crawl' || this.currentState === 'crouch'
                        || this.action?.name === 'slide';
                    const height = low ? bodyHeight * .54 : bodyHeight;
                    const proposed = this.mesh.position;
                    if (!hasHeadroom(modular, proposed.x, oldY, height, bodyRadius, oldX)) {
                        proposed.x = oldX;
                        this.velocity.x = 0;
                    }
                    if (this.velocity.y > 0 && !hasHeadroom(modular, proposed.x, proposed.y, height, bodyRadius)) {
                        proposed.y = oldY;
                        this.velocity.y = 0;
                    }
                }
                if (currentLevelId === 'room_1') {
                    const limit = DOOR_I_ROUTE.woodDoorX - .85;
                    if (this.mesh.position.x > limit) this.velocity.x = Math.min(0, this.velocity.x);
                    this.mesh.position.x = Math.max(this.minPlayerX, Math.min(limit, this.mesh.position.x));
                }
                const support=modular ? resolveFeet({oldX,oldY,x:this.mesh.position.x,y:this.mesh.position.y,grounded:wasGrounded,velocityY:this.velocity.y,radius:JOZIEL_WALL_RADIUS}, modular) : {y:GAMEPLAY_LANE_FOOT_Y,landed:this.mesh.position.y<=GAMEPLAY_LANE_FOOT_Y};
                if (modular) {
                    this.mesh.position.x=support.x;
                    this.mesh.position.y=support.y;
                    if (support.blocked) {
                        this.velocity.x = 0;
                        if (this.action?.name === 'slide') this.cancelAction();
                    }
                }
                if (modular && !support.landed && wasGrounded) {
                    this.isGrounded = false;
                    this.isJumping = true;
                    this.velocity.y = 0;
                    if (this.action?.name === 'slide') this.cancelAction();
                    if (this.currentState !== 'shooting' && !this.action) {
                        this.currentState = 'jumping';
                        this.currentFrame = -1;
                    }
                }
                if (support.landed) {
                    this.mesh.position.y = support.y;
                    if (!this.isGrounded) {
                        this.isGrounded = true;
                        this.isJumping = false;
                        this.velocity.y = 0;
                        this.airJumpAvailable = false;
                        this.airFlipTime = null;
                        if (this.action?.name === 'hurt-air') {
                            if (this.pendingKnockdown) this.setAction(this.pendingKnockdown);
                            else this.cancelAction();
                            this.pendingKnockdown = null;
                        }
                        const isMovingInput = Math.abs(controls.joyVector.x) > 0.1;
                        const isJumpingInput = controls.joyVector.y > 0.5;
                        if (this.currentState !== 'shooting' && !this.action) {
                            this.currentState = isMovingInput || isJumpingInput ? 'idle' : 'landing';
                            this.currentFrame = -1;
                        }
                    }
                }
                this.mesh.position.x = Math.max(this.minPlayerX, Math.min(this.maxPlayerX, this.mesh.position.x));

                // Directional sprites are already authored for the corresponding side.
                this.mesh.rotation.y = 0;

                cameraDirector.update(deltaTime, this);
                this.playerLight.position.set(this.mesh.position.x, this.mesh.position.y + 1, this.mesh.position.z + 2);

            // Update Suction Particles
            this.updateSuctionParticles(deltaTime);

            // --- AURA UPDATE LOGIC ---
            const chargeTarget = this.currentState === 'charging' && this.chargingState !== 'end' ? .56 : 0;
            this.chargeAura += (chargeTarget - this.chargeAura) * (1 - Math.exp(-deltaTime * 9));
            this.auraMaterial.uniforms.uIntensity.value = this.chargeAura * (.94 + .06 * Math.sin(this.chargeTime * 8));
            currentDoorIBlueFire()?.charge(this.mesh.position, Math.min(1, this.chargeAura * 1.75));
            this.floorLight.intensity = 2 + (doorIAtmosphere || doorIInterior ? this.chargeAura * 1.25 : 0);
            if (this.chargeAura > .008) {
                this.auraMesh.visible = true;
                // Rotate aura mesh continuously on Y axis to simulate 3D rotation surrounding the player
                this.auraMesh.rotation.y += deltaTime * 2.5;

                this.auraFrameTimer += deltaTime;
                if (this.auraFrameTimer > 0.08) { // ~12 FPS
                    this.auraFrameTimer = 0;
                    this.auraCurrentFrame = (this.auraCurrentFrame + 1) % 12; // 12 frames total (6x2)

                    const col = this.auraCurrentFrame % 6;
                    const row = Math.floor(this.auraCurrentFrame / 6);

                    const uOff = col * (1/6);
                    const vOff = (1 - row) * 0.5;

                    this.auraMaterial.uniforms.uOffset.value.set(uOff, vOff);
                }
            } else {
                this.auraMesh.visible = false;
            }
            // -------------------------

                const action = this.action;
                if (action) this.updateAction(deltaTime);
                const side = this.isFacingLeft ? 'left' : 'right';
                const boot = action?.name === 'slide' && this.isGrounded ? SLIDE_BOOT[side][action.frame - 5] : null;
                const groundY = -GAMEPLAY_LANE_FOOT_Y / PLAYER_SCALE;
                this.slideEffects.update(deltaTime, boot && {
                    x: (boot[0] / 192 - .5) * CHARACTER_SPRITE_WIDTH,
                    y: groundY + (1 - boot[1] / 192) * CHARACTER_SPRITE_HEIGHT,
                    direction: this.isFacingLeft ? -1 : 1,
                    groundY,
                });
                if (boot) {
                    const facing = this.isFacingLeft ? -1 : 1;
                    if (!action.bootWave) {
                        action.bootWave = true;
                        this.combatEffects.strike((boot[0] / 192 - .5) * CHARACTER_SPRITE_WIDTH,
                            groundY + (1 - boot[1] / 192) * CHARACTER_SPRITE_HEIGHT, facing, true);
                    }
                    this.hitWithMelee({ damage: .3125, reach: 2.55, height: .9, hitEnemies: action.damaged });
                }
                const breathing = this.currentState === 'charging' && this.chargingState === 'loop';
                this.mesh.scale.y = PLAYER_SCALE * (breathing ? 1 + .009 * Math.sin(this.chargeTime * 6) : 1);
                const idle = !action && this.currentState === 'idle' && this.isGrounded && !isMoving
                    && !jumpHeld && !down && !controls.attackHeld && Math.abs(this.velocity.x) < .012
                    && this.crouchFrame === 0;
                if (!idle) this.resetIdleAnimation();
                const canSettle = !action && this.currentState === 'idle' && this.isGrounded
                    && !isMoving && !jumpHeld && !down && !controls.attackHeld && this.crouchFrame === 0;
                if (!canSettle) this.runStopTime = null;
                else if (previousState === 'running') this.runStopTime = 0;
                if (action) return;
                if (this.currentState === 'charging') {
                    this.showActionFrame('charge', this.chargePose);
                    return;
                }
                if (this.airFlipTime !== null) {
                    const flipFrame = Math.floor(this.airFlipTime * ACTION_CLIPS['double-jump'].fps);
                    if (flipFrame < ACTION_CLIPS['double-jump'].cols) {
                        this.showActionFrame('double-jump', flipFrame);
                        this.airFlipTime += deltaTime;
                        return;
                    }
                    this.airFlipTime = null;
                }
                if (this.currentState === 'crawl' || (this.currentState === 'crouch' && this.crawlTime >= .45)) {
                    if (this.currentState === 'crawl') {
                        if (this.crawlTime === 0 && this.crouchFrame >= 3) this.crawlTime = .26;
                        this.crawlTime += deltaTime;
                    }
                    const frame = this.crawlTime < .45
                        ? Math.min(4, Math.floor(this.crawlTime * 11))
                        : this.currentState === 'crawl' ? 5 + Math.floor((this.crawlTime - .45) * 9) % 4 : 6;
                    this.showActionFrame('crawl', frame);
                    this.crouchFrame = 4;
                    this.lastFrameTime = 0;
                    return;
                }
                this.crawlTime = 0;
                if (this.currentState === 'crouch'  || this.crouchFrame > 0) {
                    this.crouchFrame = this.currentState === 'crouch'
                        ? Math.min(4, this.crouchFrame + deltaTime * 14)
                        : Math.max(0, this.crouchFrame - deltaTime * 19);
                    if (this.currentState === 'crouch' || this.currentState === 'idle') {
                        this.showActionFrame('crouch', Math.floor(this.crouchFrame));
                        this.lastFrameTime = 0;
                        return;
                    }
                    this.crouchFrame = 0;
                }
                if (this.currentState === 'idle') {
                    if (this.runStopTime !== null) {
                        const frame = runStopFrame(this.runStopTime);
                        const sheet = this.actionTextures.runstop[Number(this.isFacingLeft)];
                        if (frame !== null && sheet.image) {
                            this.runStopTime += deltaTime;
                            this.showActionFrame('runstop',frame);
                            this.lastFrameTime = 0;
                            return;
                        }
                        this.runStopTime = null;
                    }
                    if (idle) this.updateIdleAnimation(deltaTime);
                    else this.showActionFrame('idle-gesture', IDLE_REST_FRAME);
                    return;
                }

                if (this.currentState === 'running') {
                    const left = this.isFacingLeft;
                    const texture = left ? this.runningBackTexture : this.runningTexture;
                    const cycle = left ? JOZIEL_RUN_CYCLE.left : JOZIEL_RUN_CYCLE.right;
                    if (previousState !== 'running') this.runDistance = 0;
                    this.runDistance = (this.runDistance + Math.abs(this.mesh.position.x - oldX))
                        % (cycle.length * RUN_DISTANCE_PER_FRAME);
                    const [frame, correction] = cycle[Math.floor(this.runDistance / RUN_DISTANCE_PER_FRAME)];
                    this.currentFrame = frame;
                    const column = Math.max(0, Math.min(7, frame % 8 + correction / 192));
                    texture.offset.set(column / 8, (1 - Math.floor(frame / 8)) / 2);
                    this.mesh.material = this.standardMaterial;
                    this.standardMaterial.map = texture;
                    return;
                }

                const currentAnimSpeed = this.currentState === 'jumping' || this.currentState === 'landing' ? 70
                    : this.currentState === 'shooting' ? 55 : animationSpeed;

                const stateChanged = this.currentState !== previousState;
                const directionChanged = this.isFacingLeft !== wasFacingLeft;
                if (stateChanged || (directionChanged && this.currentState !== 'charging')) {
                    this.currentFrame = -1;
                    this.lastFrameTime = 0;
                }

                const now = Date.now();
                if (now - this.lastFrameTime < currentAnimSpeed && this.currentFrame >= 0) return;
                this.lastFrameTime = now;
                const left = this.isFacingLeft;
                let texture;
                let cols;
                let rows = 1;
                let finished = false;

                switch (this.currentState) {
                    case 'jumping':
                    case 'landing': {
                        const landing = this.currentState === 'landing';
                        const clip = landing ? 'landing' : 'jump-keys';
                        if (landing) {
                            this.currentFrame = Math.min(3,this.currentFrame + 1);
                            finished=this.currentFrame===3;
                        } else {
                            // Tunkay's key poses; Lumenfall still decides velocity and contact.
                            this.currentFrame = this.velocity.y > .11 ? 0 : 1;
                        }
                        texture = actionTexture(this.actionTextures,clip,left,this.currentFrame);
                        cols = ACTION_CLIPS[clip].cols;
                        break;
                    }
                    case 'shooting':
                        texture = left ? this.attackBackTexture : this.attackTexture;
                        cols = left ? 6 : 4;
                        rows = left ? 1 : 2;
                        this.currentFrame++;
                        if (this.pendingShot && this.currentFrame === this.pendingShot.release.frame) this.releaseShot();
                        finished = this.currentFrame === cols * rows - 1;
                        break;
                    default:
                        this.showActionFrame('idle-gesture', IDLE_REST_FRAME);
                        return;
                }

                texture.offset.set((this.currentFrame % cols) / cols,
                    (rows - 1 - Math.floor(this.currentFrame / cols)) / rows);
                this.mesh.material = this.standardMaterial;
                this.standardMaterial.map = texture;
                if (finished) {
                    this.currentState = this.isGrounded ? 'idle' : 'jumping';
                    this.currentFrame = -1;
                }
            }
        }

        class HUDProjectile {
            constructor(scene, startPosition, type) {
                this.scene = scene;
                this.type = type;
                this.life = 0;
                this.duration = 0.8; // Time to reach target
                playFragmentCue('fragment_travel', type);

                // Determine Target
                if (type === 'health') {
                    this.targetElement = document.getElementById('energy-bar');
                } else if (type === 'power') {
                    this.targetElement = document.getElementById('power-bar');
                } else {
                    this.targetElement = document.getElementById('spectral-bar');
                    if (!this.targetElement) this.targetElement = document.getElementById('souls-container');
                }

                // Calculate Screen Positions
                const vector = startPosition.clone();
                vector.project(camera);
                this.startScreen = {
                    x: (vector.x * 0.5 + 0.5) * window.innerWidth,
                    y: (-(vector.y * 0.5) + 0.5) * window.innerHeight
                };

                if (this.targetElement) {
                    const rect = this.targetElement.getBoundingClientRect();
                    this.targetScreen = {
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2
                    };
                } else {
                    // Fallback target
                    this.targetScreen = { x: window.innerWidth/2, y: window.innerHeight/2 };
                }

                // Control Point for Curve (Random arc)
                const dx = this.targetScreen.x - this.startScreen.x;
                const dy = this.targetScreen.y - this.startScreen.y;
                const dist = Math.hypot(dx, dy) || 1;

                // Normal vector (-dy, dx)
                const nx = -dy / dist;
                const ny = dx / dist;

                // Curve "height" varies
                const curveHeight = 100 + Math.random() * 100;
                const side = Math.random() > 0.5 ? 1 : -1;

                this.controlPoint = {
                    x: this.startScreen.x + dx * 0.5 + nx * curveHeight * side,
                    y: this.startScreen.y + dy * 0.5 + ny * curveHeight * side
                };

                // --- NEW VISUALS (Container + Glow + Sprite) ---
                this.container = document.createElement('div');
                this.container.style.position = 'fixed';
                this.container.style.width = '0px';
                this.container.style.height = '0px'; // Pivot point
                this.container.style.zIndex = '10002';
                this.container.style.pointerEvents = 'none';
                this.container.style.transform = 'translate(-50%, -50%)'; // Center pivot

                // Colors & Assets
                let glowColor = '#ffffff';
                let spriteUrl = '';
                if (type === 'health') {
                    glowColor = '#00ff00';
                    spriteUrl = assetUrls.healthEssence;
                } else if (type === 'power') {
                    glowColor = '#00aaff';
                    spriteUrl = assetUrls.energyEssence;
                } else {
                    glowColor = '#aa00ff';
                    spriteUrl = assetUrls.soulFragment;
                }
                this.glowColor = glowColor;

                // 1. Glow Background (The "Sphere")
                this.glow = document.createElement('div');
                this.glow.style.position = 'absolute';
                this.glow.style.left = '50%';
                this.glow.style.top = '50%';
                this.glow.style.transform = 'translate(-50%, -50%)';
                this.glow.style.width = '32px';
                this.glow.style.height = '32px';
                this.glow.style.borderRadius = '50%';
                this.glow.style.background = `radial-gradient(circle, ${glowColor}75 0%, ${glowColor}35 33%, transparent 73%)`;
                this.container.appendChild(this.glow);

                // 2. Animated Sprite Foreground
                this.sprite = document.createElement('div');
                this.sprite.style.position = 'absolute';
                this.sprite.style.left = '50%';
                this.sprite.style.top = '50%';
                this.sprite.style.transform = 'translate(-50%, -50%)';
                this.sprite.style.width = '38px';
                this.sprite.style.height = '38px';
                this.sprite.style.backgroundImage = `url('${spriteUrl}')`;
                this.sprite.style.backgroundSize = '600% 200%'; // 6 cols, 2 rows
                this.sprite.style.backgroundRepeat = 'no-repeat';
                this.sprite.style.imageRendering = 'pixelated'; // Keep retro feel
                this.container.appendChild(this.sprite);

                document.body.appendChild(this.container);

                // Animation State
                this.frameTimer = 0;
                this.currentFrame = 0;
                this.totalFrames = 10;
                this.cols = 6;
                this.rows = 2;
                this.updateSpriteFrame();

                this.trailTimer = 0;

                // Dummy Mesh to satisfy main loop 'scene.remove(projectile.mesh)'
                this.mesh = new THREE.Object3D();
                this.scene.add(this.mesh);
            }

            cleanup() {
                this.container.remove();
                this.scene.remove(this.mesh);
            }

            updateSpriteFrame() {
                const col = this.currentFrame % this.cols;
                const row = Math.floor(this.currentFrame / this.cols);
                const xPos = (col / (this.cols - 1)) * 100;
                const yPos = (row / (this.rows - 1)) * 100;
                // CSS background-position uses percentages differently than UVs
                // For a sprite sheet, x% means "align x% point of image with x% point of container"
                // 6 cols -> 0%, 20%, 40%, 60%, 80%, 100%
                this.sprite.style.backgroundPosition = `${xPos}% ${yPos}%`;
            }

            update(deltaTime) {
                this.life += deltaTime;
                const t = Math.min(this.life / this.duration, 1.0);

                // Quadratic Bezier
                const u = 1 - t;
                const tt = t * t;
                const uu = u * u;

                const x = uu * this.startScreen.x + 2 * u * t * this.controlPoint.x + tt * this.targetScreen.x;
                const y = uu * this.startScreen.y + 2 * u * t * this.controlPoint.y + tt * this.targetScreen.y;

                this.container.style.left = `${x}px`;
                this.container.style.top = `${y}px`;

                // Update Animation (10 FPS)
                this.frameTimer += deltaTime;
                if (this.frameTimer > 0.1) {
                    this.frameTimer = 0;
                    this.currentFrame = (this.currentFrame + 1) % this.totalFrames;
                    this.updateSpriteFrame();
                }

                // Spawn Trail
                this.trailTimer += deltaTime;
                if (this.trailTimer > 0.02) { // Every 20ms
                    this.trailTimer = 0;
                    this.createTrailParticle(x, y);
                }

                if (t >= 1.0) {
                    // Arrived
                    if (this.container.parentNode) this.container.parentNode.removeChild(this.container);
                    this.applyEffect();
                    return false; // Remove from game loop
                }

                return true; // Keep updating
            }

            createTrailParticle(x, y) {
                const p = document.createElement('div');
                p.style.position = 'fixed';
                p.style.left = `${x}px`;
                p.style.top = `${y}px`;
                p.style.width = '8px';
                p.style.height = '8px';
                p.style.borderRadius = '50%';
                p.style.backgroundColor = this.glowColor;
                p.style.opacity = '0.8';
                p.style.zIndex = '10001';
                p.style.pointerEvents = 'none';
                p.style.transform = 'translate(-50%, -50%) scale(1)';
                p.style.transition = 'all 0.4s ease-out';

                document.body.appendChild(p);

                // Animate Fade Out
                requestAnimationFrame(() => {
                    p.style.transform = 'translate(-50%, -50%) scale(0)';
                    p.style.opacity = '0';
                });

                setTimeout(() => {
                    if(p.parentNode) p.parentNode.removeChild(p);
                }, 400);
            }

            applyEffect() {
                if (!player) return;
                playFragmentCue('fragment_arrival', this.type);
                if (this.type === 'health') player.restoreHealth(10);
                else if (this.type === 'power') player.restorePower(15);
                else if (this.type === 'soul') player.addSouls(10);

                // For Spectral or generic fallback logic not handled by restore functions
                if (this.type !== 'health' && this.type !== 'power' && this.targetElement) {
                     // Manually trigger swell for Spectral Bar
                     this.targetElement.classList.remove('swell-active');
                     void this.targetElement.offsetWidth;
                     this.targetElement.classList.add('swell-active');
                     setTimeout(() => this.targetElement.classList.remove('swell-active'), 300);
                }

                // Note: filter brightness logic removed in favor of CSS Swell animation
            }
        }

        function spawnLoot(targetScene, position, type) {
             const s = targetScene || scene; // Fallback to global scene if not provided
             allPowerUps.push(new LootItem(s, position, type));
        }

        // Expose classes to global scope for testing/verification
        window.spawnLoot = spawnLoot;
        window.HUDProjectile = HUDProjectile;

        // ... (Environment & Decor - Kept as is)
        function createShadowTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 128;
            canvas.height = 128;
            const ctx = canvas.getContext('2d');
            const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
            gradient.addColorStop(0, 'rgba(0,0,0,0.8)');
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 128, 128);
            return new THREE.CanvasTexture(canvas);
        }
        const doorShadowTexture = createShadowTexture();
        const doorShadowMaterial = new THREE.MeshBasicMaterial({
            map: doorShadowTexture,
            transparent: true,
            depthWrite: false
        });

        const floorGeometry = new THREE.PlaneGeometry(playableAreaWidth, roomDepth);
        const floorMaterial = new THREE.MeshStandardMaterial({
            roughness: 0.55,
            metalness: 0.08,
            emissive: 0x071422,
            emissiveIntensity: 0.12,
            color: 0x888888,
            side: THREE.DoubleSide
        });
        const wallMaterial = new THREE.MeshStandardMaterial({
            roughness: 0.9,
            color: 0x888888,
            side: THREE.DoubleSide
        });
        const doorMaterial = new THREE.MeshStandardMaterial({
            map: textureLoader.load(assetUrls.doorTexture),
            transparent: true,
            alphaTest: 0.5,
            side: THREE.DoubleSide
        });

        function generateNoiseTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#000000'; ctx.fillRect(0,0,64,64);
            for(let i=0; i<200; i++) {
                ctx.fillStyle = `rgba(255,255,255,${Math.random()*0.1})`;
                ctx.beginPath();
                ctx.arc(Math.random()*64, Math.random()*64, Math.random()*2, 0, Math.PI*2);
                ctx.fill();
            }
            return new THREE.CanvasTexture(canvas);
        }

        function generateElectricTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            const cx = 32; const cy = 32;

            // Clear
            ctx.clearRect(0, 0, 64, 64);

            // Glow Gradient
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 32);
            grad.addColorStop(0, 'rgba(255, 255, 255, 1)'); // Core White
            grad.addColorStop(0.3, 'rgba(0, 255, 255, 0.8)'); // Cyan Inner
            grad.addColorStop(0.6, 'rgba(0, 200, 255, 0.2)'); // Blueish Outer
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)'); // Transparent

            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 64, 64);

            // "Lightning" Starburst lines
            ctx.strokeStyle = 'rgba(200, 255, 255, 0.8)';
            ctx.lineWidth = 1.5;
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const len = 10 + Math.random() * 15;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
                ctx.stroke();
            }

            return new THREE.CanvasTexture(canvas);
        }

        class FootstepParticle {
            constructor(scene, x, y, z) {
                this.scene = scene;
                this.life = 1.0;
                const geo = new THREE.PlaneGeometry(0.3, 0.3);
                const mat = new THREE.MeshBasicMaterial({
                    color: 0x00ffff,
                    transparent: true,
                    opacity: 0.5,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });
                this.mesh = new THREE.Mesh(geo, mat);
                this.mesh.position.set(x, y + 0.05, z);
                this.mesh.rotation.x = -Math.PI/2;
                scene.add(this.mesh);
            }
            update(dt) {
                this.life -= dt;
                if (this.life <= 0) {
                    this.dispose();
                    return false;
                }
                this.mesh.visible = isObjectNearActiveView(this, 1);
                if (this.mesh.visible) {
                    this.mesh.material.opacity = this.life * .5;
                    this.mesh.scale.multiplyScalar(1.02);
                }
                return true;
            }

            dispose() {
                this.scene.remove(this.mesh);
                this.mesh.geometry.dispose();
                this.mesh.material.dispose();
            }
        }

        class AmbientTorchFlame {
            constructor(scene, pos) {
                this.scene = scene;
                this.texture = textureLoader.load(assetUrls.blueFire);
                this.texture.repeat.set(1/8, 0.5); // 8 cols, 2 rows

                // Additive Blending to remove black background
                const mat = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    color: 0x00aaff,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                // Use Mesh (Plane) instead of Sprite for correct UV Grid Animation
                this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
                this.mesh.position.copy(pos);
                // Adjust scale slightly to match visual
                this.mesh.scale.set(3.6, 3.6, 1);

                scene.add(this.mesh);
                allFlames.push(this);

                this.currentFrame = Math.floor(Math.random() * 16);
                this.frameTimer = 0;
                this.totalFrames = 16;
                this.cols = 8;
                this.rows = 2;
            }
            update(dt) {
                // Optimization: Sleep if off-screen
                if (Math.abs(this.mesh.position.x - camera.position.x) > 35) return true;

                // Face camera (Billboarding)
                this.mesh.lookAt(camera.position);

                this.frameTimer += dt;
                if(this.frameTimer > 0.05) { // ~20 FPS
                    this.frameTimer = 0;
                    this.currentFrame = (this.currentFrame + 1) % this.totalFrames;

                    const col = this.currentFrame % this.cols;
                    const row = Math.floor(this.currentFrame / this.cols); // 0 (top) or 1 (bottom)

                    // Grid 8x2 Calculation
                    // Row 0 (Top): v=0.5
                    // Row 1 (Bottom): v=0.0
                    this.texture.offset.x = col / this.cols;
                    this.texture.offset.y = (this.rows - 1 - row) * 0.5;
                }
                return true;
            }
        }

        class RealisticFlame {
            constructor(scene, pos, scale=1) {
                this.scene = scene;
                this.life = 0.5;

                this.texture = textureLoader.load(assetUrls.blueFire);
                this.texture.repeat.set(1/8, 0.5);

                const mat = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    color: 0x00aaff,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
                this.mesh.position.copy(pos);
                this.mesh.scale.setScalar(scale);
                scene.add(this.mesh);

                this.currentFrame = 0;
                this.frameTimer = 0;
            }
            update(dt) {
                this.life -= dt;

                // Fade out
                this.mesh.material.opacity = Math.max(0, this.life * 2);

                // Face camera
                this.mesh.lookAt(camera.position);

                // Animate
                this.frameTimer += dt;
                if(this.frameTimer > 0.05) {
                    this.frameTimer = 0;
                    this.currentFrame = (this.currentFrame + 1) % 16;

                    const col = this.currentFrame % 8;
                    const row = Math.floor(this.currentFrame / 8);

                    this.texture.offset.x = col / 8;
                    this.texture.offset.y = (1 - row) * 0.5;
                }

                if(this.life <= 0) {
                    this.scene.remove(this.mesh);
                    return false;
                }
                return true;
            }
        }

        class DustSystem {
            constructor(scene) {
                this.scene = scene;
                this.particles = [];
                const tex = textureLoader.load(assetUrls.dustParticle);
                const mat = new THREE.SpriteMaterial({
                    map: tex, color: 0xffffff, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false
                });
                for(let i=0; i<60; i++) {
                    const p = new THREE.Sprite(mat);
                    p.position.set(
                        (Math.random()-0.5)*120,
                        Math.random()*15,
                        camera.position.z - Math.random()*roomDepth
                    );
                    p.scale.setScalar(0.2 + Math.random()*0.3);
                    p.userData = { speed: 0.2 + Math.random()*0.3 };
                    scene.add(p);
                    this.particles.push(p);
                }
            }
            update() {
                this.particles.forEach(p => {
                    p.position.y -= p.userData.speed * 0.05;
                    if(p.position.y < 0) p.position.y = 15;
                });
            }
            setLightningState(val) {
                this.particles.forEach(p => {
                     p.material.opacity = 0.4 + (val > 0 ? 0.4 : 0);
                     if(val > 0) p.material.color.setHex(0xaaddff);
                     else p.material.color.setHex(0xffffff);
                });
            }
        }

        function createTorch(x, y, z, isLit) {
            const mat = new THREE.SpriteMaterial({ map: textureLoader.load(assetUrls.torchTexture), depthWrite: false });
            const mesh = new THREE.Sprite(mat);
            mesh.position.set(x, y, z);
            mesh.scale.set(1, 2, 1);
            scene.add(mesh);
            if(isLit) {
                new AmbientTorchFlame(scene, new THREE.Vector3(x, y+1.8, z+0.1));
                const light = new THREE.PointLight(0x00aaff, 1, 8);
                light.position.set(x, y, z+0.5);
                scene.add(light);
            }
        }

        function createGodRays(scene) {
             const geo = new THREE.PlaneGeometry(10, 30);
             const mat = new THREE.MeshBasicMaterial({
                 color: 0x00aaff,
                 transparent: true,
                 opacity: 0.05,
                 side: THREE.DoubleSide,
                 blending: THREE.AdditiveBlending,
                 depthWrite: false
             });
             for(let i=0; i<4; i++) {
                 const ray = new THREE.Mesh(geo, mat);
                 ray.position.set((Math.random()-0.5)*80, 10, -5);
                 ray.rotation.z = 0.2 + Math.random()*0.2;
                 scene.add(ray);
             }
        }

        function addDecals(scene, levelData) {
            const decalMat = new THREE.MeshBasicMaterial({
                map: generateNoiseTexture(),
                transparent: true,
                opacity: 0.3,
                blending: THREE.MultiplyBlending,
                depthWrite: false,
                polygonOffset: true, polygonOffsetFactor: -1
            });
            for(let i=0; i<10; i++) {
                const dirt = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), decalMat);
                dirt.position.set((Math.random()-0.5)*80, Math.random()*10, -14.9);
                scene.add(dirt);
            }
        }
        function areAllRoomsComplete() {
            return completedRooms.room_1 && completedRooms.room_2 && completedRooms.room_3 && completedRooms.room_4 && completedRooms.room_5;
        }

        function disposeEnemyRenderResources(enemy) {
            if (!enemy) return;

            if (enemy.mesh) {
                scene.remove(enemy.mesh);
                if (enemy.mesh.geometry?.dispose) enemy.mesh.geometry.dispose();
                if (enemy.mesh.material?.dispose) enemy.mesh.material.dispose();
            }

            const textures = new Set([
                enemy.texture,
                enemy.runTexture,
                enemy.attackTexture,
                enemy.deathTexture,
                ...(enemy.mirrorSheets || [])
            ]);
            textures.forEach(texture => {
                if (texture?.dispose) texture.dispose();
            });
        }

        function clearSceneForLevelLoad() {
            doorIBlueFire?.reset();
            for (let i = scene.children.length - 1; i >= 0; i--) {
                const obj = scene.children[i];
                if (obj !== player.mesh && obj !== player.playerLight && !(obj instanceof THREE.Camera) && !(obj instanceof THREE.Light) && obj !== interactPromptMesh) {
                    scene.remove(obj);
                }
            }
            for (const flame of allFlames) {
                if (flame instanceof ImpactParticleSystem) flame.dispose();
            }
            allFlames.length = 0;
            allFootstepParticles.forEach(particle => particle.dispose());
            allFootstepParticles.length = 0;
            // Removed allSpecters.length = 0
            allSimpleEnemies.forEach(enemy => {
                 if (enemy.stopAudio) enemy.stopAudio();
                 disposeEnemyRenderResources(enemy);
            });
            allSimpleEnemies.length = 0;
            allEnemiesX1.forEach(enemy => {
                 if (enemy.stopAudio) enemy.stopAudio();
                 disposeEnemyRenderResources(enemy);
            });
            allEnemiesX1.length = 0;
            // Removed allWalkingMonsters cleanup
            allDecorGhosts.forEach(ghost => {
                 if (ghost.stopAudio) ghost.stopAudio();
                 scene.remove(ghost.mesh);
            });
            allDecorGhosts.length = 0;
            for (const gate of allGates) {
                gate.mesh.traverse(part => {
                    part.geometry?.dispose();
                    if (part.material && part.material !== doorShadowMaterial) part.material.dispose();
                });
                gate.numeralMesh?.material.map?.dispose();
            }
            allGates.length = 0;
            allStatues.length = 0;
            allOrbs.length = 0;
            allPuzzles.length = 0;
            // numeralsContainer.innerHTML = ''; // REMOVED
            if (interactPromptMesh) interactPromptMesh.visible = false;
        }

        function loadLevel(levelData, liftDock) {
            const interior = DOOR_I_INTERIORS[levelData.id];
            if (interior) {
                ambientLight.intensity = .81;
                directionalLight.intensity = .56;
                doorIInterior = buildDoorIInterior(THREE, scene, {
                    id: levelData.id, layout: interior, laneZ: GAMEPLAY_LANE_Z,
                    loader: textureLoader, fireUrl: assetUrls.blueFire, initialDock: liftDock
                });
                const decks = [interior.terrain, interior.lowerTerrain].filter(Boolean).map(layout =>
                    buildTerrain(THREE, scene, {
                        ...doorIInterior.maps, laneZ: GAMEPLAY_LANE_Z, layout, sheen: false
                    })
                );
                modularTerrain = {
                    update(left, right) { decks.forEach(deck => deck.update(left, right)); },
                    dispose() { decks.forEach(deck => deck.dispose()); }
                };
                visitedDoorIModules.add(levelData.id);
                dustSystem = null;
                return;
            }
            if (levelData.id === 'room_1') {
                doorIMoanTimer = 1.45;
                ambientLight.intensity = terrainPreview ? .91 : .59;
                directionalLight.intensity = terrainPreview ? .85 : .53;
                doorIAtmosphere = buildDoorIAtmosphere(THREE, scene, {
                    laneZ: GAMEPLAY_LANE_Z, fireUrl: assetUrls.blueFire, loader: textureLoader, fixtures: doorIFixtures,
                    compactEffects: window.matchMedia('(pointer: coarse)').matches
                        || detectedCpuCores <= 4 || detectedDeviceMemory <= 4,
                    onDrip: distance => {
                        if (!isPaused && !window.isCinematic && audioContext.state === 'running') {
                            playAudio('door_i_drip', false, .91 + Math.random() * .18, .16 + .2 * (1 - distance / 11));
                        }
                    },
                    onThunder: strong => {
                        if (!isPaused && !window.isCinematic && audioContext.state === 'running') {
                            playAudio(strong ? 'thunder_strike' : 'thunder_distant', false, 1, strong ? .62 : .46);
                        }
                    },
                    onBatPass: () => {
                        if (!isPaused && audioContext.state === 'running') {
                            playAudio('door_i_bat', false, .89 + Math.random() * .19, .26);
                        }
                    }
                });
                modularTerrain = buildTerrain(THREE, scene, {
                    ...doorIAtmosphere.maps, laneZ: GAMEPLAY_LANE_Z
                });
                dustSystem=null;
            } else {
            floorMaterial.map ??= textureLoader.load(assetUrls.floorTexture);
            wallMaterial.map ??= textureLoader.load(assetUrls.wallTexture);
            const floor = new THREE.Mesh(floorGeometry, floorMaterial);
            floor.rotation.x = -Math.PI / 2;
            floor.position.z = camera.position.z - (roomDepth / 2);
            floor.receiveShadow = true;
            scene.add(floor);

            const wall = new THREE.Mesh(new THREE.PlaneGeometry(playableAreaWidth, 20), wallMaterial);
            wall.position.set(0, 10, camera.position.z - roomDepth);
            scene.add(wall);

            const sideWallGeometry = new THREE.PlaneGeometry(roomDepth, 20);
            const leftSideWall = new THREE.Mesh(sideWallGeometry, wallMaterial);
            leftSideWall.rotation.y = Math.PI / 2;
            leftSideWall.position.set(-playableAreaWidth / 2, 10, camera.position.z - roomDepth / 2);
            scene.add(leftSideWall);
            const rightSideWall = new THREE.Mesh(sideWallGeometry, wallMaterial);
            rightSideWall.rotation.y = -Math.PI / 2;
            rightSideWall.position.set(playableAreaWidth / 2, 10, camera.position.z - roomDepth / 2);
            scene.add(rightSideWall);
            }

            levelData.gates.forEach(gateData => {
                if (gateData.id === 'gate_boss' && !areAllRoomsComplete()) {
                    return;
                }
                const gateGroup = new THREE.Group();
                const gateMesh = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), doorMaterial.clone());
                gateMesh.position.set(0, 4, 0.3);
                gateGroup.add(gateMesh);
                const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), doorShadowMaterial);
                shadowMesh.rotation.x = -Math.PI / 2;
                shadowMesh.position.set(0, 0.1, 1.0);
                gateGroup.add(shadowMesh);
                gateGroup.position.x = gateData.x;
                const gateY = levelData.id === 'room_1' ? groundAt(gateData.x)-GAMEPLAY_LANE_FOOT_Y : 0;
                gateGroup.position.y = gateY;
                gateGroup.position.z = levelData.id === 'room_1' ? GAMEPLAY_LANE_Z + DOOR_I_GATE_DEPTH : camera.position.z - roomDepth;
                scene.add(gateGroup);

                // One source of truth for visuals + interaction.
                // In the hall, each gate lights only when that gate is actually unlocked:
                // I after the gatekeeper, II after room I, III after room II, etc.
                let isLit = levelData.id === 'dungeon_1'
                    ? isGateUnlocked({ id: gateData.id }, 'dungeon_1')
                    : Boolean(completedRooms[levelData.id]);

                // During the unlock cinematic the next gate starts dark, then ignites on cue.
                if (levelData.id === 'dungeon_1' && gateData.id === cinematicGateRevealId) {
                    isLit = false;
                }

                // 3D Numeral Mesh
                const numeralTexture = createRomanNumeralTexture(gateData.numeral, isLit);
                const numeralMat = new THREE.MeshBasicMaterial({
                    map: numeralTexture,
                    transparent: true,
                    depthWrite: false, // Ensure transparency works but position handles Z-sorting
                    side: THREE.DoubleSide
                });
                const numeralMesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), numeralMat);
                // Position relative to gate group (local coords)
                // gateGroup is at x, 4, 0.3. Wait, gateGroup is at WORLD position.
                // gateMesh is at 0, 4, 0.3 relative to Group.
                // We want numeral above gate.
                // Let's add it to the GROUP so it moves with it.
                numeralMesh.position.set(0, 9.0, levelData.id === 'room_1' ? .98 : .3);
                gateGroup.add(numeralMesh);

                allGates.push({ mesh: gateGroup, id: gateData.id, destination: gateData.destination, numeral: gateData.numeral, numeralMesh: numeralMesh, numeralLit: isLit });
                if (levelData.id !== 'room_1') {
                    createTorch(gateData.x - 6, 3.2 + gateY, camera.position.z - roomDepth + 0.5, isLit);
                    createTorch(gateData.x + 6, 3.2 + gateY, camera.position.z - roomDepth + 0.5, isLit);
                }
            });

            // Removed specters loading loop
            if (levelData.puzzles) {
                levelData.puzzles.forEach(puzzleData => {
                    allPuzzles.push(new Puzzle(scene, puzzleData.x, levelData.id));
                });
            }
            if (levelData.statues) {
                levelData.statues.forEach(statueData => {
                    allStatues.push(new Statue(
                        scene,
                        statueData.x,
                        statueData.y,
                        camera.position.z - roomDepth + 2,
                        statueData.textureUrl,
                        statueData.dialogueKey
                    ));
                });
            }
            if (levelData.id !== 'room_1') {
                addDecals(scene, levelData);
                createGodRays(scene);
                dustSystem = new DustSystem(scene);
            }
        }

        function loadLevelById(levelId, spawnX = null) {
            const levelData = MAPS[levelId];
            if (!levelData) return;
            const returningToLowerDock = levelId === 'door_i_shaft'
                && (currentLevelId === 'door_i_vestibule'
                    || (currentLevelId === levelId && doorIInterior?.dock === 'lower'));
            const liftDock = returningToLowerDock ? 'lower' : 'upper';
            const layout = returningToLowerDock ? DOOR_I_INTERIORS.door_i_shaft.lowerTerrain : modularLayout(levelId);
            const touchingModular = Boolean(modularLayout() || layout);
            if (modularTerrain) {
                modularTerrain.dispose();
                modularTerrain = null;
                doorIAtmosphere?.dispose();
                doorIAtmosphere = null;
                doorIInterior?.dispose();
                doorIInterior = null;
                stopDoorIStormAudio();
                stopAudio('door_i_wind');
                stopAudio('door_i_bat');
                stopAudio('door_i_lift_chain');
                stopAudio('door_i_lift_stop');
                DOOR_I_MOANS.forEach(stopAudio);
                setAudioVolume('ambiente', .8);
                directionalLight.intensity = .5;
            }
            if (touchingModular) {
                allPowerUps.forEach(item=>scene.remove(item.mesh)); allPowerUps.length=0;
                allProjectiles.forEach(item => item.cleanup());
                allProjectiles.length = 0;
            }
            roomEncounterCuePlayed = false;
            stopAudio('door_i_monster_cue');
            currentLevelId = levelId;
            scene.background = layout ? new THREE.Color(0x000000) : null;
            clearSceneForLevelLoad();

            // --- NIGHTMARE LOGIC START ---
            // If room_1 to room_5 (Nightmare Mode)
            const isNightmareRoom = dungeonRoomIds.includes(levelId);

            if (isNightmareRoom) {
                // Penumbra
                ambientLight.intensity = 0.3; // Darker

                // Update UI with REAL USER DATA
                if (window.currentUserData) {
                     const profileImg = document.getElementById('player-profile-image');
                     const nameLabel = document.querySelector('.stat-label');

                     if (profileImg && window.currentUserData.photoURL) {
                         profileImg.src = window.currentUserData.photoURL;
                     }
                     if (nameLabel && window.currentUserData.displayName && !window.currentUserData.guest) {
                         nameLabel.textContent = window.currentUserData.displayName.toUpperCase();
                     }
                }

            } else {
                ambientLight.intensity = 0.8; // Normal
            }
            // --- NIGHTMARE LOGIC END ---

            loadLevel(levelData, liftDock);

            if (isNightmareRoom) {
                // Remove the default lit torches at the exit (x=0) if not cleared.
                if (!completedRooms[levelId] && levelId !== 'room_1') {
                    // We need to find and remove flames near x=0
                    // Exit gate is at x=0. Torches at +/- 6.
                    for (let i = allFlames.length - 1; i >= 0; i--) {
                        if (Math.abs(allFlames[i].mesh.position.x) < 10) {
                             scene.remove(allFlames[i].mesh);
                             allFlames.splice(i, 1);
                        }
                    }
                    // Also remove point lights?
                    scene.children.forEach(child => {
                        if (child instanceof THREE.PointLight && Math.abs(child.position.x) < 10 && child.position.z < 0) {
                            child.intensity = 0; // Turn off
                        }
                    });
                }
            }

            for (const encounter of doorIEncounters.spawns(levelId)) {
                const enemy = new EnemyX1(scene,encounter.x,encounter);
                enemy.mesh.position.y=groundAt(encounter.x,modularLayout(levelId));
                allEnemiesX1.push(enemy);
            }

            // --- SPAWN LOGIC: escalating enemy waves for the endless-room prototype ---
            if (dungeonRoomIds.includes(levelId) && !completedRooms[levelId]) {
                const enemyCount = levelId === 'room_1' ? 1 : (roomEnemyCounts[levelId] || 3);
                const spacing = Math.min(8, 36 / Math.max(1, enemyCount - 1));
                const startX = -((enemyCount - 1) * spacing) / 2;
                for (let i = 0; i < enemyCount; i++) {
                    const stagger = (i % 2 === 0 ? 1 : -1) * 1.5;
                    const enemy = new EnemyX1(scene, levelId === 'room_1' ? 8 : startX + (i * spacing) + stagger);
                    if(levelId === 'room_1') { enemy.mesh.position.x=0; enemy.mesh.position.y=groundAt(0); enemy.patrolRange={min:-20,max:3.8}; }
                    allEnemiesX1.push(enemy);
                }
            }

            if (levelId === 'dungeon_1') {
                 // --- VISUAL TEST: SPAWN LOOT ITEMS ---
                 // X: -5 (Health), 0 (Power), 5 (Soul)
                 if (allPowerUps.length === 0) {
                     spawnLoot(scene, new THREE.Vector3(-5, 2.0, 0), 'health');
                     spawnLoot(scene, new THREE.Vector3(0, 2.0, 0), 'power');
                     spawnLoot(scene, new THREE.Vector3(5, 2.0, 0), 'soul');
                 }
                 // -------------------------------------

                 if (!firstFlameTriggered && allEnemiesX1.length === 0) {
                    const gateKeeper = new EnemyX1(scene, 12);
                    gateKeeper.isGatekeeper = true;
                    gateKeeper.mesh.position.z = GAMEPLAY_LANE_Z;
                    allEnemiesX1.push(gateKeeper);
                 }

                // Intro Logic: If First Flame not triggered, force Gate 1 torches OFF.
                if (!firstFlameTriggered) {
                     // Gate 1 is at x=-50. Torches at -56, -44.
                     for (let i = allFlames.length - 1; i >= 0; i--) {
                        if (Math.abs(allFlames[i].mesh.position.x - (-50)) < 10) {
                             scene.remove(allFlames[i].mesh);
                             allFlames.splice(i, 1);
                        }
                    }
                    // Remove lights
                    scene.children.forEach(child => {
                        if (child instanceof THREE.PointLight && Math.abs(child.position.x - (-50)) < 10) {
                            child.intensity = 0;
                        }
                    });
                }

                if (allDecorGhosts.length === 0) {
                    allDecorGhosts.push(new DecorGhost(scene, 0));
                }
            }

            if (player) {
                player.cancelAction();
                player.airJumpAvailable = false;
                player.airFlipTime = null;
                player.pendingKnockdown = null;
                player.crouchFrame = 0;
                player.crawlTime = 0;
                player.floorLight.intensity = layout ? .77 : 2;
                player.minPlayerX = layout?.minX ?? -playableAreaWidth/2+1.5;
                player.maxPlayerX = layout?.maxX ?? playableAreaWidth/2-1.5;
                player.mesh.position.x = spawnX ?? layout?.entryX ?? 0;
                player.mesh.position.y = layout ? groundAt(player.mesh.position.x, layout) : GAMEPLAY_LANE_FOOT_Y;
                if (touchingModular) {
                    player.velocity.set(0,0,0);
                    player.isGrounded=true;
                    player.isJumping=false;
                    player.jumpInputReceived=false;
                    player.pendingShot=null;
                    player.currentState='idle';
                }
                player.mesh.position.z = GAMEPLAY_LANE_Z;
                cameraDirector.snapToPlayer(player);
            }
        }

        const MAPS = {
            ...Object.fromEntries(Object.keys(DOOR_I_INTERIORS).map(id => [id, { id }])),
            dungeon_1: {
                id: 'dungeon_1',
                name: 'El Salón Principal',
                gates: [
                    { id: 'gate_1', x: -50, destination: 'room_1', numeral: 'I' },
                    { id: 'gate_2', x: -30, destination: 'room_2', numeral: 'II' },
                    { id: 'gate_3', x: -10, destination: 'room_3', numeral: 'III' },
                    { id: 'gate_4', x: 10, destination: 'room_4', numeral: 'IV' },
                    { id: 'gate_5', x: 30, destination: 'room_5', numeral: 'V' },
                    { id: 'gate_boss', x: 55, destination: 'boss_room', numeral: 'VI' },
                ],
                specters: [], // Cleared
            },
            room_1: { id: 'room_1', name: 'El calabozo', gates: [{ id: 'return_1', x: DOOR_I_GATE_X, destination: 'dungeon_1', numeral: 'I' }], specters: [] },
            room_2: { id: 'room_2', name: 'Habitación 2', gates: [{ id: 'return_2', x: 0, destination: 'dungeon_1', numeral: 'II' }], specters: [] },
            room_3: { id: 'room_3', name: 'Habitación 3', gates: [{ id: 'return_3', x: 0, destination: 'dungeon_1', numeral: 'III' }], specters: [] },
            room_4: { id: 'room_4', name: 'Habitación 4', gates: [{ id: 'return_4', x: 0, destination: 'dungeon_1', numeral: 'IV' }], specters: [] },
            room_5: {
                id: 'room_5',
                name: 'Habitación 5',
                gates: [{ id: 'return_5', x: 0, destination: 'dungeon_1', numeral: 'V' }],
                specters: []
            },
            boss_room: { id: 'boss_room', name: 'Sala del Jefe', gates: [{ id: 'return_boss', x: 0, destination: 'dungeon_1', numeral: 'VI' }], specters: [] },
        };


        class SimpleEnemy {
             constructor(scene, initialX) {
                this.scene = scene;
                this.texture = getCachedTexture(assetUrls.enemySprite);
                this.texture.repeat.x = 1 / totalEnemyFrames;
                const enemyHeight = CHARACTER_SPRITE_HEIGHT;
                const enemyWidth = CHARACTER_SPRITE_WIDTH;
                const enemyMaterial = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    transparent: true,
                    alphaTest: 0.1,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });
                const enemyGeometry = new THREE.PlaneGeometry(enemyWidth, enemyHeight);
                enemyGeometry.translate(0, enemyHeight / 2 - GAMEPLAY_LANE_FOOT_Y / getScaleFromPath(assetUrls.enemyX1Run), 0);
                this.mesh = new THREE.Mesh(enemyGeometry, enemyMaterial);

                // Scale Logic
                const scale = getScaleFromPath(assetUrls.enemySprite);
                this.mesh.scale.set(scale, scale, 1);

                this.mesh.position.set(initialX, GAMEPLAY_LANE_FOOT_Y, GAMEPLAY_LANE_Z);
                this.mesh.castShadow = true;
                this.mesh.renderOrder = 10;
                this.mesh.material.opacity = 1;
                this.mesh.visible = true;
                this.scene.add(this.mesh);
                this.hitCount = 0;
                this.isAlive = true;
                this.state = 'PATROL';
                this.detectionRange = 6.0;
                // Units/second: lazy scheduling can skip frames without changing speed.
                this.patrolSpeed = 1.8;
                this.pursueSpeed = 2.7;
                this.currentFrame = 0;
                this.lastFrameTime = 0;
                this.direction = -1;
                this.patrolRange = { min: -playableAreaWidth / 2 + 5, max: playableAreaWidth / 2 - 5 };
                this.mesh.position.x = this.patrolRange.max;
                // Random phase prevents a wave from stepping in perfect unison.
                this.stepTimer = 0.25 + Math.random() * 0.9;
                this.growlSource = null;
                this.growlGain = null;
                this.growlPanner = null;
                this.isSleeping = false;
            }

            startGrowl() {
                if (this.growlSource || !audioBuffers['enemy1_growl']) return;
                const source = audioContext.createBufferSource();
                source.buffer = audioBuffers['enemy1_growl'];
                source.loop = true;
                source.playbackRate.value = 0.94 + Math.random() * 0.10;

                const gain = audioContext.createGain();
                gain.gain.value = 0;

                let panner = null;
                if (typeof audioContext.createStereoPanner === 'function') {
                    panner = audioContext.createStereoPanner();
                    panner.pan.value = getEnemyPan(this.mesh.position.x);
                    source.connect(gain).connect(panner).connect(enemyAudioBus);
                } else {
                    source.connect(gain).connect(enemyAudioBus);
                }

                source.onended = () => {
                    if (this.growlSource === source) {
                        this.growlSource = null;
                        this.growlGain = null;
                        this.growlPanner = null;
                    }
                };
                this.growlSource = source;
                this.growlGain = gain;
                this.growlPanner = panner;
                source.start();
            }

            stopAudio(fadeOutDuration = 0) {
                if (this.growlSource) {
                    if (fadeOutDuration > 0 && this.growlGain) {
                        try {
                            const now = audioContext.currentTime;
                            this.growlGain.gain.setValueAtTime(this.growlGain.gain.value, now);
                            this.growlGain.gain.linearRampToValueAtTime(0, now + fadeOutDuration);
                            this.growlSource.stop(now + fadeOutDuration);
                        } catch(e) {
                             this.growlSource.stop();
                        }
                    } else {
                        try { this.growlSource.stop(); } catch(e) {}
                    }
                    this.growlSource = null;
                    this.growlGain = null;
                    this.growlPanner = null;
                }
            }

            setSleeping(isSleeping) {
                this.isSleeping = isSleeping;
                if (isSleeping && this.growlSource) {
                    this.stopAudio(0.08);
                }
            }

            playScopedSound(name, rate, baseVolume, distance, delay = 0) {
                return playEnemyOneShot(name, {
                    sourceX: this.mesh.position.x,
                    distance,
                    playbackRate: rate,
                    volume: baseVolume,
                    delay
                });
            }

            update(deltaTime) {
                // Hard-lock the enemy to Joziel's 2.5D lane so camera movement can
                // never make it read as a background character.
                this.mesh.position.z = GAMEPLAY_LANE_Z;

                this.visualHitTime = Math.max(0,(this.visualHitTime || 0) - deltaTime);
                this.mesh.rotation.z = recoilTilt(this.visualHitTime,this.visualHitSide || 1);

                // Sleep Mode
                if (Math.abs(this.mesh.position.x - camera.position.x) > 35) return;

                if (!this.isAlive || !player) return;
                const distanceToPlayer = Math.abs(this.mesh.position.x - player.mesh.position.x);
                this.stepTimer -= deltaTime;
                if (this.stepTimer <= 0) {
                    this.playScopedSound('enemy1_step', 0.92 + Math.random() * 0.08, 0.72, distanceToPlayer);
                    this.stepTimer = 0.95 + Math.random() * 0.55;
                }
                if (distanceToPlayer < this.detectionRange) {
                    this.state = 'PURSUE';
                } else {
                    this.state = 'PATROL';
                }
                let currentSpeed = this.patrolSpeed;
                if (this.state === 'PURSUE') {
                    currentSpeed = this.pursueSpeed;
                    this.direction = (player.mesh.position.x > this.mesh.position.x) ? 1 : -1;
                } else {
                    if (this.mesh.position.x <= this.patrolRange.min) {
                        this.direction = 1;
                    } else if (this.mesh.position.x >= this.patrolRange.max) {
                        this.direction = -1;
                    }
                }
                this.mesh.position.x += currentSpeed * this.direction * Math.min(deltaTime, 0.10);
                const isFacingLeft = (player.mesh.position.x < this.mesh.position.x);
                this.mesh.rotation.y = isFacingLeft ? Math.PI : 0;
                if (Date.now() - this.lastFrameTime > animationSpeed) {
                    this.lastFrameTime = Date.now();
                    this.currentFrame = (this.currentFrame + 1) % totalEnemyFrames;
                    this.texture.offset.x = this.currentFrame / totalEnemyFrames;
                }
            }

            takeHit(damage = 1) {
                if (!this.isAlive) return;
                this.hitCount += damage;
                const dist = player ? Math.abs(this.mesh.position.x - player.mesh.position.x) : 10;
                this.playScopedSound('enemy1_impact', 0.96 + Math.random() * 0.08, 0.55, dist);

                if (this.hitCount >= 6) {
                    this.isAlive = false;
                    this.stopAudio(0.1);
                    this.playScopedSound(getRandomEnemyDeathSound(), 0.90 + Math.random() * 0.14, 0.95, dist, 0.035);
                    disposeEnemyRenderResources(this);

                    if (!window.firstKillHappened) {
                        window.firstKillHappened = true;
                        // Garantizar los 3 items
                        allPowerUps.push(new LootItem(this.scene, this.mesh.position.clone(), 'health'));
                        allPowerUps.push(new LootItem(this.scene, this.mesh.position.clone(), 'power'));
                        allPowerUps.push(new LootItem(this.scene, this.mesh.position.clone(), 'soul'));
                    } else if (Math.random() < 0.5) {
                        const dropPosition = this.mesh.position.clone();
                        const type = Math.random() < 0.5 ? 'health' : 'power';
                        allPowerUps.push(new PowerUp(this.scene, dropPosition, type));
                    }
                    const index = allSimpleEnemies.indexOf(this);
                    if (index > -1) {
                        allSimpleEnemies.splice(index, 1);
                    }
                } else {
                    this.playScopedSound(getRandomEnemyHurtSound(), 0.92 + Math.random() * 0.12, 0.82, dist, 0.045);
                }
            }
        }

        class EnemyX1 {
            constructor(scene, initialX, encounter = null) {
                this.scene = scene;
                // Textures with NearestFilter
                this.runTexture = getCachedTexture('assets/sprites/aligned/enemy-run.webp', (texture) => {
                    texture.magFilter = THREE.NearestFilter;
                    texture.minFilter = THREE.NearestFilter;
                });

                this.attackTexture = getCachedTexture('assets/sprites/aligned/enemy-attack.webp', (texture) => {
                    texture.magFilter = THREE.NearestFilter;
                    texture.minFilter = THREE.NearestFilter;
                });

                this.deathTexture = getCachedTexture('assets/sprites/aligned/enemy-death.webp', (texture) => {
                    texture.magFilter = THREE.NearestFilter;
                    texture.minFilter = THREE.NearestFilter;
                });

                this.runTexture.repeat.set(0.125, 0.5);
                this.runTexture.offset.set(0, 0.5);
                this.attackTexture.repeat.set(0.125, 0.5);
                this.attackTexture.offset.set(0, 0.5);
                this.deathTexture.repeat.set(0.125, 0.5);
                this.deathTexture.offset.set(0, 0.5);

                const enemyHeight = CHARACTER_SPRITE_HEIGHT;
                const enemyWidth = CHARACTER_SPRITE_WIDTH;

                const enemyMaterial = new THREE.MeshBasicMaterial({
                    map: this.runTexture,
                    transparent: true,
                    alphaTest: 0.5,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });
                const enemyGeometry = new THREE.PlaneGeometry(enemyWidth, enemyHeight);
                // Igual que el jugador: la base del frame es el punto de apoyo.
                // Esto cubre también la animación de muerte, que usa otra hoja.
                enemyGeometry.translate(0, enemyHeight / 2 - GAMEPLAY_LANE_FOOT_Y / getScaleFromPath(assetUrls.enemyX1Run), 0);
                this.mesh = new THREE.Mesh(enemyGeometry, enemyMaterial);

                // Scale Logic (Using Run texture as reference)
                const scale = getScaleFromPath(assetUrls.enemyX1Run);
                this.mesh.scale.set(scale, scale, 1);

                this.mesh.position.set(initialX, GAMEPLAY_LANE_FOOT_Y, GAMEPLAY_LANE_Z);
                this.mesh.castShadow = true;
                this.mesh.renderOrder = 10;
                this.mesh.material.opacity = 1;
                this.mesh.visible = true;
                this.scene.add(this.mesh);

                this.maxHealth = 8;
                this.health = this.maxHealth;
                this.isAlive = true;
                this.isDying = false;

                this.state = 'PATROL';
                this.hasDetectedPlayer = false;
                this.detectionRange = 15.0;
                this.attackRange = 3.5;

                // Units/second for frame-rate independent lazy updates.
                this.patrolSpeed = 1.8;
                this.pursueSpeed = 3.0;

                this.currentFrame = 0;
                this.lastFrameTime = 0;
                this.direction = -1;
                this.patrolRange = { min: initialX - 10, max: initialX + 10 };

                this.attackCooldown = 0;

                // Audio: each enemy begins at a different phase.
                this.stepTimer = 0.18 + Math.random() * 0.65;
                this.growlSource = null;
                this.growlGain = null;
                this.growlPanner = null;
                this.isSleeping = false;
                if (encounter) {
                    this.encounter = encounter;
                    this.health = this.maxHealth = encounter.hp;
                    this.detectionRange = encounter.range;
                    this.patrolRange = { min:encounter.min,max:encounter.max };
                    if (encounter.boss) {
                        this.mirror = createMirrorShadow(encounter.hp);
                        this.mirrorSheets = ['right','left'].map(dir => getCachedTexture('assets/sprites/aligned/joziel-run-'+dir+'.webp',tex=>{
                            tex.repeat.set(1/8,.5); tex.magFilter=tex.minFilter=THREE.NearestFilter;
                        }));
                        this.fadeTime=0;
                    }
                }
            }

            startGrowl() {
                if (this.growlSource || !audioBuffers['enemy1_growl']) return;
                const source = audioContext.createBufferSource();
                source.buffer = audioBuffers['enemy1_growl'];
                source.loop = true;
                source.playbackRate.value = 0.94 + Math.random() * 0.10;

                const gain = audioContext.createGain();
                gain.gain.value = 0;

                let panner = null;
                if (typeof audioContext.createStereoPanner === 'function') {
                    panner = audioContext.createStereoPanner();
                    panner.pan.value = getEnemyPan(this.mesh.position.x);
                    source.connect(gain).connect(panner).connect(enemyAudioBus);
                } else {
                    source.connect(gain).connect(enemyAudioBus);
                }

                source.onended = () => {
                    if (this.growlSource === source) {
                        this.growlSource = null;
                        this.growlGain = null;
                        this.growlPanner = null;
                    }
                };
                this.growlSource = source;
                this.growlGain = gain;
                this.growlPanner = panner;
                source.start();
            }

            stopAudio(fadeOutDuration = 0) {
                if (this.growlSource) {
                    if (fadeOutDuration > 0 && this.growlGain) {
                        try {
                            const now = audioContext.currentTime;
                            this.growlGain.gain.setValueAtTime(this.growlGain.gain.value, now);
                            this.growlGain.gain.linearRampToValueAtTime(0, now + fadeOutDuration);
                            this.growlSource.stop(now + fadeOutDuration);
                        } catch(e) {
                             try { this.growlSource.stop(); } catch(e) {}
                        }
                    } else {
                        try { this.growlSource.stop(); } catch(e) {}
                    }
                    this.growlSource = null;
                    this.growlGain = null;
                    this.growlPanner = null;
                }
            }

            setSleeping(isSleeping) {
                this.isSleeping = isSleeping;
                if (isSleeping && this.growlSource) {
                    this.stopAudio(0.08);
                }
            }

            playScopedSound(name, rate, baseVolume, distance, delay = 0) {
                return playEnemyOneShot(name, {
                    sourceX: this.mesh.position.x,
                    distance,
                    playbackRate: rate,
                    volume: baseVolume,
                    delay
                });
            }

            update(deltaTime) {
                // Same physical lane as Joziel, including death/attack frames.
                this.mesh.position.z = GAMEPLAY_LANE_Z;

                this.visualHitTime = Math.max(0,(this.visualHitTime || 0) - deltaTime);
                this.mesh.rotation.z = this.isDying ? 0 : recoilTilt(this.visualHitTime,this.visualHitSide || 1);

                // Optimization: Sleep if off-screen (and not already dead/static)
                if (this.isAlive && Math.abs(this.mesh.position.x - camera.position.x) > 35) return;

                if (!this.isAlive && !this.isDying) return;

                if (!player) return;

                if (this.mirror) {
                    const material=this.mesh.material;
                    if (this.isDying) {
                        this.fadeTime+=deltaTime;
                        material.opacity=Math.max(0,1-this.fadeTime/.42);
                        if(this.fadeTime>=.42) this.finalizeDeath();
                        return;
                    }
                    const pos=this.mesh.position, target=player.mesh.position;
                    const act=this.mirror(deltaTime,target.x-pos.x,target.y-pos.y,this.health);
                    const board=modularLayout();
                    if (act.move) {
                        const x=THREE.MathUtils.clamp(pos.x+act.move*Math.min(deltaTime,.08),this.patrolRange.min,this.patrolRange.max);
                        const next=resolveFeet({oldX:pos.x,oldY:pos.y,x,y:pos.y,grounded:true,velocityY:0,radius:1.1},board);
                        const floor=groundAt(next.x,board);
                        if(Number.isFinite(floor)){pos.x=next.x;pos.y=floor;}
                    }
                    this.mesh.rotation.y=0;
                    const sheet=this.mirrorSheets[Number(act.direction<0)];
                    const frame=act.move ? Math.floor(performance.now()/92)%8 : 1;
                    sheet.offset.set(frame/8,.5);
                    material.map=sheet;
                    material.color.setHex(act.state==='windup' ? (act.urgent?0x8196ff:0x779ed0) : act.state==='recover'?0x263650:0x354865);
                    if(act.strike&&!player.isInvincible) player.takeDamage(player.maxHealth*(act.urgent?.16:.11),this);
                    return;
                }

                // --- ANIMATION LOGIC (8 Columns) ---
                const updateAnimation = (totalFrames, texture, isDeath = false) => {
                    let loopFinished = false;
                    if (this.mesh.material.map !== texture) {
                        this.mesh.material.map = texture;
                    }

                    if (Date.now() - this.lastFrameTime > animationSpeed) {
                        this.lastFrameTime = Date.now();

                        if (isDeath) {
                            if (this.currentFrame < totalFrames - 1) {
                                this.currentFrame++; // 0 to 8
                            } else {
                                this.finalizeDeath();
                                return true;
                            }
                        } else {
                            this.currentFrame = (this.currentFrame + 1) % totalFrames;
                            if (this.currentFrame === 0) loopFinished = true;
                        }

                        let col = this.currentFrame % 8;
                        let rowY = (this.currentFrame < 8) ? 0.5 : 0.0;

                        texture.offset.set(col * 0.125, rowY);
                    }
                    return loopFinished;
                };

                // --- DEATH STATE ---
                if (this.isDying) {
                    updateAnimation(9, this.deathTexture, true);
                    return;
                }

                // Si está muerto (ya finalizado), no hacemos nada
                if (!this.isAlive) return;

                const distanceToPlayer = modularLayout() ? Math.hypot(this.mesh.position.x-player.mesh.position.x,this.mesh.position.y-player.mesh.position.y) : Math.abs(this.mesh.position.x - player.mesh.position.x);

                // Continuous growls are handled globally: only the two nearest
                // visible enemies are allowed to own loop voices.

                // --- ATTACK STATE ---
                if (this.state === 'ATTACK') {
                    const finished = updateAnimation(10, this.attackTexture);
                    if (finished) {
                        this.state = 'PURSUE';
                        this.attackCooldown = 1.0;
                    }
                    return;
                }

                if (this.attackCooldown > 0) this.attackCooldown -= deltaTime;

                // --- AI LOGIC ---
                if (!this.hasDetectedPlayer) {
                    if (distanceToPlayer < this.detectionRange) {
                        this.hasDetectedPlayer = true;
                        if (!roomEncounterCuePlayed && dungeonRoomIds.includes(currentLevelId)) {
                            roomEncounterCuePlayed = true;
                            playAudio('door_i_monster_cue', false, 1, .73);
                        }
                        this.playScopedSound('enemy1_roar', 0.95 + Math.random() * 0.1, 0.8, distanceToPlayer);
                        this.state = 'PURSUE';
                    } else {
                        this.state = 'PATROL';
                    }
                } else {
                    this.state = 'PURSUE';
                }

                // Check Attack Trigger (Interrupt Move)
                if (this.state === 'PURSUE' && distanceToPlayer < this.attackRange && this.attackCooldown <= 0) {
                    this.state = 'ATTACK';
                    this.currentFrame = -1; // Reset anim
                    return;
                }

                // Movement
                let currentSpeed = this.patrolSpeed;
                if (this.state === 'PURSUE') {
                    currentSpeed = this.pursueSpeed;
                    this.direction = (player.mesh.position.x > this.mesh.position.x) ? 1 : -1;
                } else {
                    if (this.mesh.position.x <= this.patrolRange.min) this.direction = 1;
                    else if (this.mesh.position.x >= this.patrolRange.max) this.direction = -1;
                }

                const previousEnemyX=this.mesh.position.x;
                this.mesh.position.x += currentSpeed * this.direction * Math.min(deltaTime, 0.10);
                const board=modularLayout();
                if(board) {
                    const min=this.encounter ? this.patrolRange.min : board.minX;
                    const max=this.encounter ? this.patrolRange.max : board.maxX;
                    const targetX=THREE.MathUtils.clamp(this.mesh.position.x,min,max);
                    const result=resolveFeet({oldX:previousEnemyX,oldY:this.mesh.position.y,x:targetX,y:this.mesh.position.y,grounded:true,velocityY:0,radius:1.1},board);
                    const floor=groundAt(result.x,board);
                    this.mesh.position.x=Number.isFinite(floor)?result.x:previousEnemyX;
                    if(Number.isFinite(floor))this.mesh.position.y=floor;
                    if(result.blocked && this.state==='PATROL')this.direction*=-1;
                }
                const isMovingLeft = this.direction < 0;
                this.mesh.rotation.y = isMovingLeft ? Math.PI : 0;

                // Footsteps
                this.stepTimer -= deltaTime;
                if (this.stepTimer <= 0) {
                    this.playScopedSound('enemy1_step', 0.94 + Math.random() * 0.10, 0.78, distanceToPlayer);
                    this.stepTimer = 0.48 + Math.random() * 0.30;
                }

                updateAnimation(10, this.runTexture);
            }

            takeHit(damage = 1) {
                if (!this.isAlive || this.isDying) return;
                this.health -= damage;

                const dist = player ? Math.abs(this.mesh.position.x - player.mesh.position.x) : 10;
                this.playScopedSound('enemy1_impact', 0.96 + Math.random() * 0.08, 0.55, dist);

                if (this.health <= 0) {
                    this.isAlive = false;
                    this.isDying = true;
                    this.currentFrame = -1;
                    this.stopAudio(0.1);
                    this.playScopedSound(getRandomEnemyDeathSound(), 0.90 + Math.random() * 0.14, 0.95, dist, 0.035);
                } else {
                    this.playScopedSound(getRandomEnemyHurtSound(), 0.92 + Math.random() * 0.12, 0.82, dist, 0.045);
                }
            }

            finalizeDeath() {
                this.isDying = false;
                if (this.encounter) {
                    doorIEncounters.defeated(this.encounter.id);
                    if(this.mirror)showDialogue('shadowDefeated',4300);
                }
                this.stopAudio(0);

                // Remove finished death sprites and their GPU resources.
                disposeEnemyRenderResources(this);

                if (!window.firstKillHappened) {
                    window.firstKillHappened = true;
                    // Garantizar los 3 items: Vida, Energía y Alma
                    allPowerUps.push(new LootItem(this.scene, this.mesh.position.clone(), 'health'));
                    allPowerUps.push(new LootItem(this.scene, this.mesh.position.clone(), 'power'));
                    allPowerUps.push(new LootItem(this.scene, this.mesh.position.clone(), 'soul'));
                } else if (Math.random() < 0.6) {
                    const dropPosition = this.mesh.position.clone();
                    const type = Math.random() < 0.5 ? 'health' : 'power';
                    allPowerUps.push(new PowerUp(this.scene, dropPosition, type));
                }
                const index = allEnemiesX1.indexOf(this);
                if (index > -1) {
                    allEnemiesX1.splice(index, 1);
                }
                if (currentLevelId === 'room_1') {doorIMapFound=true;doorIMap.acquire();}
            }
        }

        class DecorGhost {
            constructor(scene, x) {
                this.scene = scene;
                this.initialY = 3.5;
                this.texture = textureLoader.load(assetUrls.specterTexture);
                // NearestFilter
                this.texture.magFilter = THREE.NearestFilter;
                this.texture.minFilter = THREE.NearestFilter;
                this.texture.repeat.x = 1 / totalSpecterFrames;

                const material = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    transparent: true,
                    opacity: 0.8,
                    blending: THREE.AdditiveBlending,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });

                const geometry = new THREE.PlaneGeometry(4.2, 4.2);
                this.mesh = new THREE.Mesh(geometry, material);
                this.mesh.position.set(x, this.initialY, 0);
                this.scene.add(this.mesh);

                this.currentFrame = 0;
                this.lastFrameTime = 0;

                // Wander AI Variables
                this.state = 'IDLE'; // 'IDLE' or 'MOVING'
                this.moveTargetX = x;
                this.waitTimer = Math.random() * 2 + 1; // Initial wait
                this.moveSpeed = 1.5; // Units per second
                this.startX = x;
                this.wanderRange = 15; // Move +/- 15 units

                this.voiceSource = null;
                this.voiceGain = null;
                this.startVoice();
            }

                        startVoice() {
                if (this.voiceSource || !audioBuffers['fantasma_lamento']) return;
                if (audioContext.state === 'suspended') audioContext.resume();
                const source = audioContext.createBufferSource();
                source.buffer = audioBuffers['fantasma_lamento'];
                source.loop = true;
                source.playbackRate.value = 0.9;
                const gain = audioContext.createGain();
                gain.gain.value = 0;
                source.connect(gain).connect(worldAudioBus);
                source.onended = () => {
                    if (this.voiceSource === source) {
                        this.voiceSource = null;
                        this.voiceGain = null;
                    }
                };
                this.voiceSource = source;
                this.voiceGain = gain;
                source.start();
            }

            stopAudio(fadeOutDuration = 0) {
                const source = this.voiceSource;
                const gain = this.voiceGain;
                this.voiceSource = null;
                this.voiceGain = null;

                if (!source) return;

                if (fadeOutDuration > 0 && gain) {
                    try {
                        const now = audioContext.currentTime;
                        gain.gain.cancelScheduledValues(now);
                        gain.gain.setValueAtTime(gain.gain.value, now);
                        gain.gain.linearRampToValueAtTime(0, now + fadeOutDuration);
                        source.stop(now + fadeOutDuration);
                    } catch(e) {
                        try { source.stop(); } catch(e2) {}
                    }
                    return;
                }

                try { source.stop(); } catch(e) {}
            }

            updateAudio() {
                // Keep the "nightmare" ghost voice alive independently from
                // off-screen visual optimization. This is intentionally 1D
                // distance because gameplay movement is horizontal.
                if (!this.voiceSource) this.startVoice();
                if (!player || !this.voiceGain) return;

                const dist = Math.abs(this.mesh.position.x - player.mesh.position.x);
                const maxDist = 28.0;
                const proximity = calculateLogVolume(dist, maxDist);
                const targetVolume = proximity < 0.015 ? 0 : proximity * 0.95;

                this.voiceGain.gain.setTargetAtTime(
                    targetVolume,
                    audioContext.currentTime,
                    targetVolume > this.voiceGain.gain.value ? 0.08 : 0.18
                );
            }

            update(deltaTime) {
                // Optimization: Sleep if off-screen (skip update but keep alive)
                // Increased range to 60 to ensure it stays active/visible longer
                if (Math.abs(this.mesh.position.x - camera.position.x) > 60) return;

                // --- AI LOGIC (WANDER) ---
                if (this.state === 'IDLE') {
                    this.waitTimer -= deltaTime;
                    if (this.waitTimer <= 0) {
                        // Pick new target
                        const randomOffset = (Math.random() - 0.5) * 2 * this.wanderRange;
                        this.moveTargetX = this.startX + randomOffset;
                        // Clamp to level bounds roughly (-55 to 55)
                        this.moveTargetX = Math.max(-50, Math.min(50, this.moveTargetX));
                        this.state = 'MOVING';
                    }
                } else if (this.state === 'MOVING') {
                    const direction = this.moveTargetX > this.mesh.position.x ? 1 : -1;
                    const dist = Math.abs(this.moveTargetX - this.mesh.position.x);

                    if (dist < 0.2) {
                        // Arrived
                        this.state = 'IDLE';
                        this.waitTimer = Math.random() * 3 + 2; // Wait 2-5 seconds
                    } else {
                        // Move
                        this.mesh.position.x += direction * this.moveSpeed * deltaTime;
                        // Face Direction (Ghost logic: Face movement)
                        this.mesh.rotation.y = direction > 0 ? 0 : Math.PI;
                    }
                }

                // --- ANIMATION & BOBBING ---
                if (Date.now() - this.lastFrameTime > specterAnimationSpeed) {
                    this.lastFrameTime = Date.now();
                    this.currentFrame = (this.currentFrame + 1) % totalSpecterFrames;
                    this.texture.offset.x = this.currentFrame / totalSpecterFrames;
                }

                this.mesh.position.y = this.initialY + Math.sin(Date.now() * 0.002) * 0.5;

                // Proximity audio is updated separately every frame by updateAudio(),
                // even when this visual/wander update is culled off-screen.
            }
        }

        class Puzzle {
            constructor(scene, x, roomId) {
                this.scene = scene;
                this.roomId = roomId;
                this.isSolved = completedRooms[roomId];
                this.pieces = [];
                this.init(x);
                this.mesh = this.table;
            }

            init(x) {
                const tableGeometry = new THREE.BoxGeometry(8, 2, 4);
                const tableMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
                this.table = new THREE.Mesh(tableGeometry, tableMaterial);
                this.table.position.set(x, 1, camera.position.z - roomDepth + 2); // Positioned further back (-3 vs player's 0.15)
                this.table.renderOrder = 0;
                this.scene.add(this.table);

                if (this.isSolved) {
                    this.createOrb();
                    this.orb.activate();
                    return;
                }

                const texture = textureLoader.load(assetUrls.wallTexture);
                const pieceSize = 3;

                const correctPositions = [
                    new THREE.Vector3(-pieceSize/2, pieceSize/2, 0),
                    new THREE.Vector3(pieceSize/2, pieceSize/2, 0),
                    new THREE.Vector3(-pieceSize/2, -pieceSize/2, 0),
                    new THREE.Vector3(pieceSize/2, -pieceSize/2, 0),
                ];

                let initialPositions = [...correctPositions].sort(() => Math.random() - 0.5);

                for (let i = 0; i < 4; i++) {
                    const material = new THREE.MeshStandardMaterial({
                        map: texture.clone(),
                        transparent: true,
                        alphaTest: 0.1
                    });
                    material.map.repeat.set(0.5, 0.5);
                    material.map.offset.set((i % 2) * 0.5, (i < 2 ? 0.5 : 0));

                    const piece = new THREE.Mesh(new THREE.PlaneGeometry(pieceSize, pieceSize), material);
                    const puzzleLayerZ = this.table.position.z + 0.2;
                    piece.position.copy(initialPositions[i]).add(new THREE.Vector3(x, 4, puzzleLayerZ));
                    piece.userData.targetPosition = correctPositions[i].clone().add(new THREE.Vector3(x, 4, puzzleLayerZ));
                    piece.renderOrder = 1;
                    this.pieces.push(piece);
                    this.scene.add(piece);
                }
            }

            solve() {
                if (this.isSolved) return;
                this.isSolved = true;

                this.pieces.forEach(piece => {
                    const startPos = piece.position.clone();
                    const endPos = piece.userData.targetPosition;
                    let t = 0;
                    const duration = 1;
                    const animatePiece = () => {
                        t += 0.05;
                        piece.position.lerpVectors(startPos, endPos, Math.min(t/duration, 1.0));
                        if (t < duration) requestAnimationFrame(animatePiece);
                    };
                    animatePiece();
                });

                setTimeout(() => {
                    this.createOrb();
                    this.orb.activate();
                }, 1200);
            }

            createOrb() {
                this.orb = new Orb(this.scene, this.mesh.position.x, this.mesh.position.y + 2.5, this.roomId);
                allOrbs.push(this.orb);
            }

            update(deltaTime) {}
        }

        class Orb {
            constructor(scene, x, y, roomId) {
                this.scene = scene;
                this.roomId = roomId;
                this.isActive = completedRooms[roomId];

                this.inactiveMaterial = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
                this.activeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2, roughness: 0.2 });

                const geometry = new THREE.SphereGeometry(0.5, 32, 32);
                this.mesh = new THREE.Mesh(geometry, this.isActive ? this.activeMaterial : this.inactiveMaterial);
                this.mesh.position.set(x, y, camera.position.z - roomDepth + 3);
                scene.add(this.mesh);

                this.light = new THREE.PointLight(0xffffff, 1, 10);
                this.light.position.copy(this.mesh.position);
                this.light.visible = this.isActive;
                scene.add(this.light);
            }

            activate() {
                if (this.isActive) return;
                this.isActive = true;
                this.mesh.material = this.activeMaterial;
                this.light.visible = true;
                completedRooms[this.roomId] = true;
            }
        }

        class ImpactParticleSystem {
            constructor(scene, position) {
                this.scene = scene;
                this.life = 1.0;
                const particleCount = 25;

                const geometry = new THREE.BufferGeometry();
                const positions = [];
                const velocities = [];

                for (let i = 0; i < particleCount; i++) {
                    positions.push(position.x, position.y, position.z);

                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const speed = 2.0 + Math.random() * 3.0;

                    velocities.push({
                        x: Math.sin(phi) * Math.cos(theta) * speed,
                        y: Math.sin(phi) * Math.sin(theta) * speed,
                        z: Math.cos(phi) * speed
                    });
                }

                geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

                const material = new THREE.PointsMaterial({
                    map: sparkMap,
                    color: 0x00FFFF,
                    size: 0.3,
                    transparent: true,
                    opacity: 1.0,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });

                this.mesh = new THREE.Points(geometry, material);
                this.velocities = velocities;
                this.scene.add(this.mesh);
            }

            update(deltaTime) {
                this.life -= deltaTime;
                if (this.life <= 0) {
                    this.dispose();
                    return false;
                }

                this.mesh.visible = Math.abs(this.mesh.geometry.attributes.position.array[0] - camera.position.x)
                    <= getCameraActiveXRange(4, GAMEPLAY_LANE_Z);
                if (!this.mesh.visible) return true;
                const positions = this.mesh.geometry.attributes.position.array;
                const gravity = 5.0;

                for (let i = 0; i < this.velocities.length; i++) {
                    this.velocities[i].y -= gravity * deltaTime;
                    positions[i * 3] += this.velocities[i].x * deltaTime;
                    positions[i * 3 + 1] += this.velocities[i].y * deltaTime;
                    positions[i * 3 + 2] += this.velocities[i].z * deltaTime;
                }

                this.mesh.geometry.attributes.position.needsUpdate = true;
                this.mesh.material.opacity = this.life;
                return true;
            }

            dispose() {
                this.scene.remove(this.mesh);
                this.mesh.geometry.dispose();
                this.mesh.material.dispose();
            }
        }

        class TrailRenderer {
            constructor(scene, width, length, maxAlpha = 0.6) {
                this.scene = scene;
                this.width = width;
                this.length = length;
                this.history = [];
                this.maxAlpha = maxAlpha;

                this.geometry = new THREE.BufferGeometry();
                const maxVertices = length * 2;
                const positions = new Float32Array(maxVertices * 3);
                const colors = new Float32Array(maxVertices * 4);

                this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));

                const indices = [];
                for (let i = 0; i < length - 1; i++) {
                    const v = i * 2;
                    indices.push(v, v + 1, v + 2);
                    indices.push(v + 1, v + 3, v + 2);
                }
                this.geometry.setIndex(indices);

                this.material = new THREE.MeshBasicMaterial({
                    vertexColors: true,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                this.mesh = new THREE.Mesh(this.geometry, this.material);
                this.mesh.frustumCulled = false;
                this.scene.add(this.mesh);
            }

            update(currentPos, angle) {
                this.history.unshift({ pos: currentPos.clone(), angle: angle });
                if (this.history.length > this.length) this.history.pop();

                if (this.history.length < 2) return;

                const positions = this.geometry.attributes.position.array;
                const colors = this.geometry.attributes.color.array;
                let vIdx = 0;
                let cIdx = 0;

                for (let i = 0; i < this.history.length; i++) {
                    const pt = this.history[i];
                    const pct = i / (this.history.length - 1); // 0 (Head) to 1 (Tail)
                    const nx = -Math.sin(pt.angle);
                    const ny = Math.cos(pt.angle);

                    // --- Tapering Logic ---
                    // Shape: Thin Head (0.2) -> Wide Middle (1.0) -> Thin Tail (0.0)
                    // Use sine wave for smooth expansion and contraction
                    const widthScale = 0.2 + 0.8 * Math.sin(pct * Math.PI);
                    const currentWidth = this.width * widthScale;

                    // Vertex 1 (Top/Left)
                    positions[vIdx++] = pt.pos.x + nx * currentWidth * 0.5;
                    positions[vIdx++] = pt.pos.y + ny * currentWidth * 0.5;
                    positions[vIdx++] = pt.pos.z;

                    // Vertex 2 (Bottom/Right)
                    positions[vIdx++] = pt.pos.x - nx * currentWidth * 0.5;
                    positions[vIdx++] = pt.pos.y - ny * currentWidth * 0.5;
                    positions[vIdx++] = pt.pos.z;

                    // --- Alpha Gradient & Color Mixing ---
                    // Alpha: Fade IN fast at head (0.0 -> 1.0), then Fade OUT to tail (1.0 -> 0.0)
                    let alpha = this.maxAlpha;
                    if (pct < 0.1) {
                         alpha *= (pct / 0.1); // Fade In
                    } else {
                         alpha *= (1.0 - pct); // Fade Out
                    }

                    // Color: Predominantly Cyan (R=0, G=1, B=1).
                    // Add White only at the very head/core (pct < 0.5)
                    const whiteAmt = Math.max(0, 0.5 - pct);
                    const r = whiteAmt * 0.5; // Reduced Red -> Mostly Cyan
                    const g = 1.0;
                    const b = 1.0;

                    colors[cIdx++] = r; colors[cIdx++] = g; colors[cIdx++] = b; colors[cIdx++] = alpha;
                    colors[cIdx++] = r; colors[cIdx++] = g; colors[cIdx++] = b; colors[cIdx++] = alpha;
                }

                this.geometry.setDrawRange(0, (this.history.length - 1) * 6);
                this.geometry.attributes.position.needsUpdate = true;
                this.geometry.attributes.color.needsUpdate = true;
            }

            dispose() {
                this.scene.remove(this.mesh);
                this.geometry.dispose();
                this.material.dispose();
            }
        }

        // Global variables for shared resources to improve performance
        let sharedElectricTexture = null;
        let sharedCoreMaterial = null;

        class Projectile {
            constructor(scene, startPosition, direction) {
                this.scene = scene;
                // Units/second. 30 preserves the old ~0.5 units/frame feel at 60 FPS
                // without changing speed when the device drops frames.
                this.speed = 30.0;
                this.firstUpdate = true;
                this.remainingFlight = 4;

                // Use getCachedTexture to guarantee correct loading and independent UV offsets
                this.texture = getCachedTexture(assetUrls.projectileSprite, (tex) => {
                    tex.wrapS = THREE.RepeatWrapping;
                    tex.wrapT = THREE.RepeatWrapping;
                    tex.magFilter = THREE.NearestFilter;
                    tex.minFilter = THREE.NearestFilter;
                });

                // The projectile spritesheet is arranged as 6 columns x 2 rows.
                this.cols = 6;
                this.rows = 2;
                this.texture.repeat.set(1 / this.cols, 1 / this.rows);
                this.texture.needsUpdate = true;

                const material = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    color: 0xffffff,
                    transparent: true,
                    alphaTest: 0.01,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                const frameAspectRatio = (1600 / this.cols) / (678 / this.rows);
                const geometry = new THREE.PlaneGeometry(2.55 * frameAspectRatio, 2.55);

                this.mesh = new THREE.Mesh(geometry, material);
                this.mesh.position.copy(startPosition);
                this.mesh.position.z += 0.02; // Aligned with light effect
                this.mesh.renderOrder = 20;

                this.angle = Math.atan2(direction.y, direction.x);
                this.mesh.rotation.z = this.angle;

                this.velocity = new THREE.Vector3(direction.x, direction.y, 0).multiplyScalar(this.speed);

                this.scene.add(this.mesh);

                this.state = 'SPAWN';
                this.frameTimer = 0;
                this.frameDurations = {
                    SPAWN: 0.045,
                    FLIGHT: 0.060,
                    IMPACT: 0.045
                };

                this.frames = {
                    SPAWN: [0, 1],
                    FLIGHT: [2, 3, 4, 5],
                    IMPACT: [6, 7, 8, 9, 10, 11]
                };

                this.currentSeqIndex = 0;
                this.isDead = false;

        this.mesh.scale.set(1.2, 1.2, 1.0); // Fixed Scale 1.2
                this.updateFrameUVs(this.frames.SPAWN[0]);

                // --- NEW ELEMENTS & VISUAL POLISH ---

                // 1. Plasma Core (Motor Interno)
                // Performance Optimization: Singleton Texture & Material
                if (!sharedElectricTexture) {
                    sharedElectricTexture = generateElectricTexture();
                }
                if (!sharedCoreMaterial) {
                    sharedCoreMaterial = new THREE.SpriteMaterial({
                        map: sharedElectricTexture,
                        color: 0x00FFFF,
                        transparent: true,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    });
                }

                // Clone only the lightweight material so each projectile can rotate
                // its procedural glow independently. The generated texture remains shared.
                this.plasmaCore = new THREE.Sprite(sharedCoreMaterial.clone());
                this.plasmaCore.renderOrder = 19;
                this.plasmaCore.scale.set(2.2, 2.2, 1);

                // Tiny depth separation: procedural glow directly behind authored sprite.
                this.zOffset = -0.01;
                this.plasmaCore.position.copy(this.mesh.position);
                this.plasmaCore.position.z += this.zOffset;
                this.scene.add(this.plasmaCore);

                // 2. Trail (Improved)
                // Width 0.5 (Base), Length 12, MaxAlpha 0.6
                this.trail = new TrailRenderer(this.scene, 0.5, 12, 0.6);
                this.trail.mesh.renderOrder = 2;

                // 3. Sparks (Legacy optimization)
                this.sparks = [];

                // 4. Flash
                this.flashMesh = null;
                this.impactBursts = [];
            }

            updateFrameUVs(frameIndex) {
                const col = frameIndex % this.cols;
                const row = Math.floor(frameIndex / this.cols);
                const u = col / this.cols;
                const v = (this.rows - 1 - row) * 0.5;
                this.texture.offset.set(u, v);
            }

            createFlash() {
                const geo = new THREE.SphereGeometry(1, 16, 16);
                const mat = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    transparent: true,
                    opacity: 0.8,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });
                this.flashMesh = new THREE.Mesh(geo, mat);
                this.flashMesh.renderOrder = 35;
                this.flashMesh.position.copy(this.mesh.position);
                this.flashMesh.scale.set(0, 0, 0);
                this.scene.add(this.flashMesh);
            }

            updateFlash(deltaTime) {
                if (!this.flashMesh) return;
                const expansionSpeed = 20.0 * deltaTime;
                this.flashMesh.scale.addScalar(expansionSpeed);
                this.flashMesh.material.opacity -= 5.0 * deltaTime;
                if (this.flashMesh.material.opacity <= 0) {
                    this.scene.remove(this.flashMesh);
                    this.flashMesh.geometry.dispose();
                    this.flashMesh.material.dispose();
                    this.flashMesh = null;
                }
            }

            createImpactBurst(hitType = 'enemy') {
                const impactColor = hitType === 'wall' ? 0x88ddff : 0x00ffff;
                const ringGeometry = new THREE.RingGeometry(0.35, 0.55, 32);
                const ringMaterial = new THREE.MeshBasicMaterial({
                    color: impactColor,
                    transparent: true,
                    opacity: 0.9,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });
                const ring = new THREE.Mesh(ringGeometry, ringMaterial);
                ring.renderOrder = 30;
                ring.position.copy(this.mesh.position);
                ring.position.z += 0.04;
                ring.lookAt(camera.position);
                this.scene.add(ring);
                this.impactBursts.push({ mesh: ring, life: 0.28, maxLife: 0.28, type: 'ring' });

                for (let i = 0; i < 12; i++) {
                    const sparkMat = new THREE.SpriteMaterial({
                        map: sparkMap,
                        color: impactColor,
                        transparent: true,
                        opacity: 0.95,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    });
                    const shard = new THREE.Sprite(sparkMat);
                    shard.renderOrder = 31;
                    shard.position.copy(this.mesh.position);
                    shard.position.z += 0.08;
                    shard.scale.set(0.25, 0.25, 1);
                    const burstAngle = this.angle + Math.PI + (Math.random() - 0.5) * Math.PI;
                    const speed = 0.12 + Math.random() * 0.18;
                    const velocity = new THREE.Vector3(Math.cos(burstAngle), Math.sin(burstAngle), 0).multiplyScalar(speed);
                    this.scene.add(shard);
                    this.impactBursts.push({ mesh: shard, life: 0.35, maxLife: 0.35, velocity, type: 'spark' });
                }
            }

            updateImpactBursts(deltaTime) {
                for (let i = this.impactBursts.length - 1; i >= 0; i--) {
                    const burst = this.impactBursts[i];
                    burst.life -= deltaTime;
                    const progress = 1 - Math.max(burst.life, 0) / burst.maxLife;

                    if (burst.type === 'ring') {
                        burst.mesh.scale.setScalar(1 + progress * 4.2);
                        burst.mesh.material.opacity = (1 - progress) * 0.9;
                    } else {
                        burst.mesh.position.add(burst.velocity);
                        burst.mesh.material.opacity = (1 - progress) * 0.95;
                        burst.mesh.scale.multiplyScalar(0.985);
                    }

                    if (burst.life <= 0) {
                        this.scene.remove(burst.mesh);
                        if (burst.mesh.material) burst.mesh.material.dispose();
                        if (burst.type === 'ring') burst.mesh.geometry.dispose();
                        this.impactBursts.splice(i, 1);
                    }
                }
            }

            updateSparks(deltaTime) {
                for (let i = this.sparks.length - 1; i >= 0; i--) {
                    const s = this.sparks[i];
                    s.life -= deltaTime;
                    s.mesh.position.add(s.velocity);
                    s.mesh.material.opacity = s.life * 2.0;
                    if (s.life <= 0) {
                        this.scene.remove(s.mesh);
                        s.mesh.material.dispose();
                        this.sparks.splice(i, 1);
                    }
                }

                if (this.state !== 'FLIGHT' || !isObjectNearActiveView(this, 3)) return;

                if (this.sparks.length < 10) {
                    const dir = new THREE.Vector3(Math.cos(this.angle), Math.sin(this.angle), 0);
                    const spawnPos = this.mesh.position.clone().sub(dir.multiplyScalar(0.8));
                    spawnPos.x += (Math.random() - 0.5) * 0.2;
                    spawnPos.y += (Math.random() - 0.5) * 0.2;

                    const sparkMat = new THREE.SpriteMaterial({
                        map: sparkMap,
                        color: 0x00FFFF,
                        transparent: true,
                        opacity: 1.0,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    });
                    const spark = new THREE.Sprite(sparkMat);
                    spark.renderOrder = 8;
                    spark.position.copy(spawnPos);
                    spark.scale.set(0.3, 0.3, 1);
                    const drift = new THREE.Vector3((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1, 0);
                    this.scene.add(spark);
                    this.sparks.push({ mesh: spark, life: 0.4 + Math.random() * 0.2, velocity: drift });
                }
            }

            triggerImpact(hitType = 'enemy', enemy = null) {
                if (this.state === 'IMPACT') return;

                this.state = 'IMPACT';
                this.currentSeqIndex = 0;
                this.frameTimer = 0;
                this.updateFrameUVs(this.frames.IMPACT[0]);

                this.velocity.set(0, 0, 0);
                if (this.plasmaCore) this.plasmaCore.visible = false;
                const layered = showDoorIStrike(enemy, this.mesh.position, Math.cos(this.angle), Math.sin(this.angle), hitType === 'wall');
                if (layered) {
                    // Let the narrow contact layers lead the shot’s dissolving sprite.
                    this.mesh.material.opacity = hitType === 'wall' ? .78 : .48;
                } else {
                    allFlames.push(new ImpactParticleSystem(this.scene, this.mesh.position));
                    this.createFlash();
                    this.createImpactBurst(hitType);
                }

                playAudio('fireball_impact', false, 0.9 + Math.random() * 0.2);
            }

            syncVisualLayers(deltaTime) {
                // All authored/procedural layers use the FINAL physics position
                // of this frame, so neither one can lead the other.
                if (this.plasmaCore) {
                    this.plasmaCore.position.copy(this.mesh.position);
                    this.plasmaCore.position.z += this.zOffset;
                    this.plasmaCore.material.rotation += 6.0 * deltaTime;
                    this.plasmaCore.visible = this.state !== 'IMPACT';
                }

                if (this.state === 'FLIGHT' || this.state === 'SPAWN') {
                    const trailPos = this.mesh.position.clone();
                    trailPos.z += this.zOffset;
                    this.trail.update(trailPos, this.angle);
                }
            }

            advanceAnimation(deltaTime) {
                this.frameTimer += deltaTime;
                const frameDuration = this.frameDurations[this.state] || 0.06;
                if (this.frameTimer < frameDuration) return true;

                // Preserve the remainder instead of resetting to zero. This avoids
                // uneven frame cadence on 30/60/90/120 Hz displays.
                this.frameTimer -= frameDuration;
                let frameToSet = -1;

                if (this.state === 'SPAWN') {
                    this.currentSeqIndex++;
                    if (this.currentSeqIndex >= this.frames.SPAWN.length) {
                        this.state = 'FLIGHT';
                        this.currentSeqIndex = 0;
                        frameToSet = this.frames.FLIGHT[0];
                    } else {
                        frameToSet = this.frames.SPAWN[this.currentSeqIndex];
                    }
                } else if (this.state === 'FLIGHT') {
                    this.currentSeqIndex = (this.currentSeqIndex + 1) % this.frames.FLIGHT.length;
                    frameToSet = this.frames.FLIGHT[this.currentSeqIndex];
                } else if (this.state === 'IMPACT') {
                    this.currentSeqIndex++;
                    if (this.currentSeqIndex >= this.frames.IMPACT.length) {
                        this.cleanup();
                        this.isDead = true;
                        return false;
                    }
                    frameToSet = this.frames.IMPACT[this.currentSeqIndex];
                }

                if (frameToSet !== -1) this.updateFrameUVs(frameToSet);
                return true;
            }

            moveAndCollide(dt) {
                const start = this.mesh.position;
                const dx = this.velocity.x * dt;
                const dy = this.velocity.y * dt;
                const endX = start.x + dx;
                const endY = start.y + dy;
                const layout = modularLayout();
                let contact = layout
                    ? traceDoorITerrain(start.x, start.y, endX, endY, .22, layout)
                    : null;
                if (dx && currentLevelId === 'room_1' && !doorIFixtures.doorOpen) {
                    const doorX = DOOR_I_ROUTE.woodDoorX;
                    const time = (doorX - Math.sign(dx) * .22 - start.x) / dx;
                    const y = start.y + time * dy - (groundAt(doorX) - GAMEPLAY_LANE_FOOT_Y);
                    if (time >= 0 && time <= 1 && y >= -.22 && y <= 4.77) {
                        contact = Math.min(contact ?? 1, time);
                    }
                }
                if (dx && !layout) {
                    const boundary = dx < 0 ? player.minPlayerX : player.maxPlayerX;
                    const wallTime = (boundary - start.x) / dx;
                    if (wallTime <= 1) contact = Math.max(0, wallTime);
                }

                // Sweep the same hit volume used by enemies and take the first contact.
                const travelSquared = dx * dx + dy * dy;
                let hitEnemy = null;
                for (const enemies of [allSimpleEnemies, allEnemiesX1]) {
                    for (const enemy of enemies) {
                        if (!enemy.isAlive || enemy.isDying) continue;
                        const offsetX = start.x - enemy.mesh.position.x;
                        if (Math.abs(offsetX) > 2.5 + Math.abs(dx)) continue;
                        const offsetY = start.y - enemy.mesh.position.y - 2;
                        const offsetZ = start.z - enemy.mesh.position.z;
                        const c = offsetX * offsetX + offsetY * offsetY + offsetZ * offsetZ - 2.5 ** 2;
                        const b = offsetX * dx + offsetY * dy;
                        const discriminant = b * b - travelSquared * c;
                        const hit = c <= 0 ? 0 : discriminant < 0 || !travelSquared
                            ? Infinity : (-b - Math.sqrt(discriminant)) / travelSquared;
                        if (hit >= 0 && hit <= 1 && (contact === null || hit < contact)) {
                            contact = hit;
                            hitEnemy = enemy;
                        }
                    }
                }
                const fraction = contact ?? 1;
                start.x += dx * fraction;
                start.y += dy * fraction;
                if (contact !== null) {
                    hitEnemy?.takeHit();
                    this.triggerImpact(hitEnemy ? 'enemy' : 'wall',hitEnemy);
                }
            }

            update(deltaTime) {
                if (this.isDead) return false;

                const dt = Math.min(Math.max(deltaTime || 0, 0), 0.05);

                // PHYSICS FIRST. Previously the sprite moved after the procedural
                // core/trail were positioned, leaving the sprite ~0.5 units ahead.
                if (this.state !== 'IMPACT') {
                    this.remainingFlight -= dt;
                    if (this.remainingFlight <= 0) {
                        this.cleanup();
                        this.isDead = true;
                        return false;
                    }
                    // Draw the first frame from the palm before moving the shot.
                    this.moveAndCollide(this.firstUpdate ? 0 : dt);
                    this.firstUpdate = false;
                }

                // VISUALS SECOND: sprite, core, trail and collision point now share
                // exactly the same X/Y position for this rendered frame.
                this.syncVisualLayers(dt);
                this.updateSparks(dt);
                this.updateFlash(dt);
                this.updateImpactBursts(dt);

                this.mesh.lookAt(camera.position);
                this.mesh.rotation.z = this.angle;

                return this.advanceAnimation(dt);
            }

            cleanup() {
                this.scene.remove(this.mesh);
                this.mesh.geometry.dispose();
                this.mesh.material.dispose();
                this.texture.dispose();
                if (this.plasmaCore) {
                    this.scene.remove(this.plasmaCore);
                    if (this.plasmaCore.material && this.plasmaCore.material !== sharedCoreMaterial) {
                        this.plasmaCore.material.dispose();
                    }
                }
                this.trail.dispose();
                this.sparks.forEach(({ mesh }) => {
                    this.scene.remove(mesh);
                    mesh.material.dispose();
                });
                this.sparks = [];
                this.impactBursts.forEach(burst => {
                    this.scene.remove(burst.mesh);
                    if (burst.mesh.material) burst.mesh.material.dispose();
                    if (burst.type === 'ring') burst.mesh.geometry.dispose();
                });
                this.impactBursts = [];
                if (this.flashMesh) {
                    this.scene.remove(this.flashMesh);
                    this.flashMesh.geometry.dispose();
                    this.flashMesh.material.dispose();
                    this.flashMesh = null;
                }
            }
        }

        class Statue {
            constructor(scene, x, y, z, textureUrl, dialogueKey) {
                this.scene = scene;
                this.dialogueKey = dialogueKey; // Store the key
                this.texture = textureLoader.load(textureUrl);
                const material = new THREE.MeshStandardMaterial({
                    map: this.texture,
                    transparent: true,
                    alphaTest: 0.1,
                    side: THREE.DoubleSide
                });
                const geometry = new THREE.PlaneGeometry(6, 6);
                this.mesh = new THREE.Mesh(geometry, material);
                this.mesh.position.set(x, y, z);
                this.scene.add(this.mesh);
            }

            interact() {
                // Look up the translation when interacting
                showDialogue(this.dialogueKey, 4000);
            }
        }

        class ImpactBurst {
            constructor(scene, position, color) {
                this.scene = scene;
                this.life = 0.5;
                this.particles = [];
                const count = 15;

                const geo = new THREE.PlaneGeometry(0.15, 0.15);
                const mat = new THREE.MeshBasicMaterial({
                    color: color,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    side: THREE.DoubleSide,
                    depthWrite: false
                });

                for(let i=0; i<count; i++) {
                    const p = new THREE.Mesh(geo, mat.clone());
                    p.position.copy(position);
                    // Random spherical velocity
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const speed = 2.0 + Math.random() * 4.0;

                    p.userData = {
                        vel: new THREE.Vector3(
                            Math.sin(phi) * Math.cos(theta) * speed,
                            Math.sin(phi) * Math.sin(theta) * speed,
                            Math.cos(phi) * speed
                        ),
                        rotSpeed: (Math.random()-0.5) * 10
                    };
                    this.scene.add(p);
                    this.particles.push(p);
                }
            }
            update(dt) {
                this.life -= dt;
                if(this.life <= 0) {
                    this.particles.forEach(p => this.scene.remove(p));
                    return false;
                }

                this.particles.forEach(p => {
                    p.position.add(p.userData.vel.clone().multiplyScalar(dt));
                    p.rotation.z += p.userData.rotSpeed * dt;
                    p.scale.multiplyScalar(0.95); // Shrink
                    p.material.opacity = this.life * 2;
                });
                return true;
            }
        }

        function createImpactBurst(scene, position, type) {
            let color = 0xffffff;
            if(type === 'health') color = 0x00ff00;
            else if(type === 'power') color = 0x00aaff;
            else if(type === 'soul') color = 0xaa00ff;

            allFlames.push(new ImpactBurst(scene, position, color));
        }

        class LootItem {
            constructor(scene, position, type) {
                this.scene = scene;
                this.type = type; // 'soul', 'health', 'power'

                let textureUrl;
                if (type === 'health') textureUrl = assetUrls.healthEssence;
                else if (type === 'power') textureUrl = assetUrls.energyEssence;
                else textureUrl = assetUrls.soulFragment;

                this.texture = textureLoader.load(textureUrl);
                this.texture.magFilter = THREE.NearestFilter;
                this.texture.minFilter = THREE.NearestFilter;

                // 6 cols, 2 rows
                this.cols = 6;
                this.rows = 2;
                this.totalFrames = 10;
                this.texture.repeat.set(1 / this.cols, 1 / this.rows);

                const material = new THREE.MeshBasicMaterial({
                    map: this.texture,
                    transparent: true,
                    alphaTest: .025,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                const geometry = new THREE.PlaneGeometry(1.5, 1.5);

                this.mesh = new THREE.Mesh(geometry, material);
                this.mesh.position.copy(position);
                this.scene.add(this.mesh);

                // --- NEW PHYSICS PROPERTIES ---
                this.velocity = new THREE.Vector3(0, 0, 0);
                this.friction = 0.96; // Air resistance (Damping)
                this.anchorPos = position.clone(); // The tether point
                this.wanderTarget = position.clone(); // Current target for idle movement
                this.wanderTimer = 0;

                // Personality & Struggle Vars
                this.strugglePhase = Math.random() * Math.PI * 2;
                this.struggleFrequency = 5.0 + Math.random() * 5.0; // Frenetic shaking
                this.struggleAmplitude = 15.0 + Math.random() * 10.0; // How hard it pulls away
                this.orbitOffset = (Math.random() - 0.5) * 2.0; // "Por un lado o por otro"
                this.absorbTime = 0;

                // Animation
                this.currentFrame = Math.floor(Math.random() * this.totalFrames);
                this.frameTimer = 0;
            }

            update(deltaTime) {
                // Sleep optimization
                if (Math.abs(this.mesh.position.x - camera.position.x) > 35) return true;

                // 1. Animation Loop
                this.frameTimer += deltaTime;
                if (this.frameTimer > 0.1) { // 10 FPS
                    this.frameTimer = 0;
                    this.currentFrame = (this.currentFrame + 1) % this.totalFrames;

                    const col = this.currentFrame % this.cols;
                    const row = Math.floor(this.currentFrame / this.cols);
                    this.texture.offset.x = col / this.cols;
                    this.texture.offset.y = (this.rows - 1 - row) * 0.5;
                }

                // Face Camera
                this.mesh.lookAt(camera.position);

                // 2. Physics Logic
                if (!player) return true;

                const targetCenter = player.mesh.position.clone().add(new THREE.Vector3(0, 2.0, 0));
                const toPlayer = new THREE.Vector3().subVectors(targetCenter, this.mesh.position);
                const distToPlayer = toPlayer.length();
                const isAbsorbing = player.isAbsorbing;
                const absorptionRange = 15.0; // Extended range slightly for better feel

                // State Determination
                if (isAbsorbing && distToPlayer < absorptionRange) {
                    // --- ABSORPTION STATE ("The Struggle") ---
                    this.absorbTime += deltaTime;

                    // 1. Base Pull (Gradual acceleration)
                    // Adjusted for *10.0 position multiplier. We need effective speed ~3.3.
                    // Internal Velocity target ~0.33. Acceleration ~0.1 - 0.2.
                    const pullFactor = 0.5 + (this.absorbTime * 2.5); // Start 0.5, ramp up faster
                    const dirToPlayer = toPlayer.clone().normalize();
                    const pullForce = dirToPlayer.multiplyScalar(pullFactor * deltaTime);

                    // 2. Struggle Force (Perpendicular "Chaos")
                    const sideVec = new THREE.Vector3(-dirToPlayer.z, 0, dirToPlayer.x).normalize();
                    const upVec = new THREE.Vector3(0, 1, 0);

                    // Sine wave struggle + Orbital Bias
                    const struggleVal = Math.sin(this.absorbTime * this.struggleFrequency + this.strugglePhase) + this.orbitOffset;

                    // Amplitude decreases as it gets closer. Clamp dist influence to avoid explosion.
                    // Fade out struggle completely when very close to allow entry
                    const safeDist = Math.min(distToPlayer, 15.0);
                    const closeFade = Math.min(1.0, Math.max(0, (distToPlayer - 2.0) / 5.0)); // 0 at dist 2, 1 at dist 7

                    const currentAmp = (this.struggleAmplitude * 0.15) * (safeDist / 10.0) * closeFade;

                    const struggleForce = sideVec.multiplyScalar(struggleVal * currentAmp * deltaTime);

                    // Vertical struggle
                    const vertStruggle = upVec.multiplyScalar(Math.cos(this.absorbTime * this.struggleFrequency * 1.5) * currentAmp * 0.5 * deltaTime);

                    // 3. Apply Forces
                    this.velocity.add(pullForce);
                    this.velocity.add(struggleForce);
                    this.velocity.add(vertStruggle);

                    // 4. Friction & Z-Constraint
                    this.velocity.multiplyScalar(0.85); // High friction to prevent overshoot
                    this.velocity.z *= 0.8; // Dampen Z heavily to keep near 2D plane

                    // 5. Hard Capture (Event Horizon)
                    // Increased radius to catch fast movers
                    if (distToPlayer < 3.0) {
                         // Succumb to player (Zap!) - Steer aggressively
                         const snapSpeed = 8.0;
                         const targetVel = dirToPlayer.clone().multiplyScalar(snapSpeed);
                         // Lerp velocity towards target to smooth the snap but enforce it
                         this.velocity.lerp(targetVel, 0.5);

                         if (distToPlayer < 1.4) { // Larger pickup radius for reliable mobile absorption
                             this.collect();
                             return false;
                         }
                    }

                } else {
                    // --- IDLE STATE (Alive Wandering) ---
                    this.absorbTime = 0; // Reset struggle timer
                    this.wanderTimer -= deltaTime;

                    // "Breathing" / "Floating" movement
                    const hoverY = Math.sin(Date.now() * 0.003 + this.strugglePhase) * 0.005;
                    this.mesh.position.y += hoverY;

                    if (this.wanderTimer <= 0) {
                        // Pick new random target within 2m of Anchor
                        const offsetX = (Math.random() - 0.5) * 4.0;
                        const offsetY = (Math.random() - 0.5) * 2.0;
                        const offsetZ = (Math.random() - 0.5) * 4.0;

                        this.wanderTarget.copy(this.anchorPos).add(new THREE.Vector3(offsetX, offsetY, offsetZ));
                        if (this.wanderTarget.y < 1.0) this.wanderTarget.y = 1.0;

                        this.wanderTimer = 1.5 + Math.random() * 1.5;
                    }

                    const toTarget = new THREE.Vector3().subVectors(this.wanderTarget, this.mesh.position);
                    const distToTarget = toTarget.length();

                    if (distToTarget > 0.1) {
                         const steerForce = toTarget.normalize().multiplyScalar(3.0 * deltaTime);
                         this.velocity.add(steerForce);
                    }

                    // Higher friction in idle to keep it contained
                    this.velocity.multiplyScalar(0.90);
                }

                // 3. Apply Velocity
                this.mesh.position.add(this.velocity.clone().multiplyScalar(deltaTime * 10.0));

                return true;
            }

            collect() {
                // Trigger Player Reaction
                if (player) player.triggerImpactFlash(this.type);

                this.scene.remove(this.mesh);
                this.mesh.geometry.dispose();
                this.mesh.material.dispose();
                this.texture.dispose();
                const index = allPowerUps.indexOf(this);
                if (index > -1) allPowerUps.splice(index, 1);

                // Spawn Particles
                createImpactBurst(this.scene, this.mesh.position, this.type);

                if (typeof HUDProjectile !== 'undefined') {
                    allProjectiles.push(new HUDProjectile(this.scene, this.mesh.position, this.type));
                } else {
                    if (this.type === 'health') player.restoreHealth(10);
                    else if (this.type === 'power') player.restorePower(15);
                    else if (this.type === 'soul') player.addSouls(10);
                }
            }
        }

// Expose classes to global scope for testing/verification
window.LootItem = LootItem;
window.PowerUp = LootItem; // Alias for backward compatibility
window.EnemyX1 = EnemyX1;
window.SimpleEnemy = SimpleEnemy;
