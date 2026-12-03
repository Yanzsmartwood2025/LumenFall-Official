import { useEffect, useRef, useState } from 'react';
import { emitToGame, LumenfallEvents } from '../lumenfallBridge';
import { pulseHaptics, readGameSettings, saveGameSettings } from '../../js/game-settings';
import './title-screen.css';

const art = './assets/ui/title/';
const backdrop = 'https://bunker-media-origin.tail6132e1.ts.net/v1/media/lumenfall/255dd3d1108a82e1c8ad01348f9d15b574e920983e7c420c30b44f294a58493b.mp4';
const copy = {
  es: {
    start: 'Empezar', skip: 'Saltar intro', play: 'Jugar', store: 'Tienda', settings: 'Ajustes',
    close: 'Cerrar', storeText: 'La tienda estará disponible más adelante.',
    language: 'Idioma', light: 'Iluminación', volume: 'Música', vibration: 'Vibración',
    levels: ['Apagada', 'Suave', 'Fuerte'], test: 'Probar vibración',
    accepted: 'El dispositivo aceptó la vibración.', unavailable: 'Este navegador o dispositivo no permite vibrar.',
  },
  en: {
    start: 'Start', skip: 'Skip intro', play: 'Play', store: 'Store', settings: 'Settings',
    close: 'Close', storeText: 'The store will open later.',
    language: 'Language', light: 'Brightness', volume: 'Music', vibration: 'Vibration',
    levels: ['Off', 'Soft', 'Strong'], test: 'Test vibration',
    accepted: 'The device accepted the vibration.', unavailable: 'Vibration is unavailable on this browser or device.',
  },
};

export default function MainMenu({ onStart }) {
  const [stage, setStage] = useState('start');
  const [settings, setSettings] = useState(readGameSettings);
  const [panel, setPanel] = useState('');
  const [hapticState, setHapticState] = useState('');
  const mark = useRef(null);
  const background = useRef(null);
  const music = useRef(null);
  const dialog = useRef(null);
  const labels = copy[settings.language];

  useEffect(() => {
    const next = { title: ['studio', 2100], studio: ['flame', 1550], flame: ['menu', 8000] }[stage];
    if (!next) return;
    const id = window.setTimeout(() => setStage(next[0]), next[1]);
    return () => window.clearTimeout(id);
  }, [stage]);

  useEffect(() => {
    if (stage === 'flame') {
      mark.current.play().catch(() => setStage(current => current === 'flame' ? 'menu' : current));
    }
    if (stage === 'menu') {
      background.current.play().catch(() => {});
    }
  }, [stage]);

  useEffect(() => {
    const element = music.current;
    element.volume = settings.ambience;
    element.muted = settings.ambienceMuted || settings.ambience === 0;
  }, [settings.ambience, settings.ambienceMuted]);

  useEffect(() => {
    if (panel && !dialog.current.open) dialog.current.showModal();
  }, [panel]);

  function startIntro() {
    setStage('title');
    try {
      music.current?.play()?.catch(() => {});
    } catch {
      // Audio availability must not block the intro.
    }
  }

  function changeSetting(name, value) {
    const updated = { ...settings, [name]: value };
    if (name === 'ambience') updated.ambienceMuted = false;
    setSettings(updated);
    saveGameSettings(updated);
    window.dispatchEvent(new CustomEvent('lumenfall:settings-change', { detail: updated }));
    if (name === 'vibration') setHapticState('');
  }

  function enterGame() {
    music.current.pause();
    background.current?.pause();
    emitToGame(LumenfallEvents.START_GAME, { guest: false });
    onStart?.();
  }

  return (
    <div className="title-screen" style={{ '--title-light': settings.brightness }}>
      <audio ref={music} src={art + 'menu-theme.mp3'} loop preload="none" />
      {stage === 'start' && (
        <div className="title-screen__card">
          <button className="title-screen__start" type="button" onClick={startIntro}>{labels.start}</button>
        </div>
      )}
      {stage === 'title' && (
        <div className="title-screen__card">
          <img className="title-screen__wordmark" src={art + 'lumenfall-logo.png'} alt="Lumenfall · A Light Divided" />
        </div>
      )}
      {stage === 'studio' && (
        <div className="title-screen__card">
          <img className="title-screen__studio" src={art + 'ajn-liq-128-logo.png'} alt="AJN-LIQ-128" />
        </div>
      )}
      {stage === 'flame' && (
        <video ref={mark} className="title-screen__flame" src={art + 'flame-mark.mp4'}
          muted playsInline onEnded={() => setStage('menu')} onError={() => setStage('menu')} />
      )}
      {stage !== 'start' && stage !== 'menu' && (
        <button className="title-screen__skip" type="button" onClick={() => setStage('menu')}>{labels.skip}</button>
      )}
      {stage === 'menu' && (
        <>
          <video ref={background} className="title-screen__background" src={backdrop}
            muted loop playsInline preload="none" aria-hidden="true" />
          <div className="title-screen__menu">
            <h1><img className="title-screen__wordmark" src={art + 'lumenfall-logo.png'} alt="Lumenfall · A Light Divided" /></h1>
            <nav aria-label="Lumenfall">
              <button type="button" onClick={enterGame}>{labels.play}</button>
              <button type="button" onClick={() => setPanel('store')}>{labels.store}</button>
            </nav>
          </div>
          <button className="title-screen__settings" type="button" aria-label={labels.settings}
            aria-haspopup="dialog" title={labels.settings} onClick={() => setPanel('settings')}>
            <span aria-hidden="true">⚙</span>
          </button>
        </>
      )}
      <dialog ref={dialog} className="title-screen__dialog" onClose={() => setPanel('')} aria-labelledby="title-panel-heading">
        <h2 id="title-panel-heading">{panel === 'store' ? labels.store : labels.settings}</h2>
        {panel === 'store' ? <p>{labels.storeText}</p> : panel === 'settings' && (
          <div className="title-screen__fields">
            <label>{labels.language}
              <select value={settings.language} onChange={e => changeSetting('language', e.target.value)}>
                <option value="es">Español</option><option value="en">English</option>
              </select>
            </label>
            <label>{labels.light}
              <input type="range" min=".75" max="1.35" step=".05" value={settings.brightness}
                onChange={e => changeSetting('brightness', Number(e.target.value))} />
            </label>
            <label>{labels.volume}
              <input type="range" min="0" max="1" step=".05" value={settings.ambience}
                onChange={e => changeSetting('ambience', Number(e.target.value))} />
            </label>
            <label>{labels.vibration}
              <select value={settings.vibration} onChange={e => changeSetting('vibration', Number(e.target.value))}>
                {labels.levels.map((label, index) => <option key={index} value={index}>{label}</option>)}
              </select>
            </label>
            <button type="button" disabled={!settings.vibration} onClick={async () => {
              const result = await pulseHaptics(settings.vibration, true, 200);
              setHapticState(result === 'device' || result === 'gamepad' ? 'accepted' : 'unavailable');
            }}>{labels.test}</button>
            {hapticState && <p role="status">{labels[hapticState]}</p>}
          </div>
        )}
        <form method="dialog"><button type="submit">{labels.close}</button></form>
      </dialog>
    </div>
  );
}
