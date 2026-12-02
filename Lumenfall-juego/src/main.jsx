import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';

const preview=/^(?:[a-z0-9-]+\.)?lumenfall-puerta-i-pruebas\.pages\.dev$/.test(location.hostname)&&new URLSearchParams(location.search).get('guest')==='1';
if(!preview) {
  createRoot(document.getElementById('react-root')).render(<App />);
} else {
  const start=document.getElementById('start-button');
  const status=document.createElement('div');status.id='terrain-preview-status';
  status.style.cssText='position:fixed;z-index:20000;left:10px;top:10px;max-width:85vw;padding:10px;background:#14171c;color:white;font:14px sans-serif;pointer-events:none';
  status.textContent='Puerta I — prueba de terreno';document.body.appendChild(status);
  start.textContent='Probar Puerta I';
  start.addEventListener('click',event=>{
    event.stopImmediatePropagation();
    if(!window.LumenfallGame){status.textContent='El motor 3D no se ha inicializado. Recarga la página.';return;}
    status.textContent='Cargando Joziel y el terreno…';
    window.dispatchEvent(new CustomEvent('lumenfall:start-game',{detail:{guest:true}}));
  },true);
  window.addEventListener('error',e=>{status.hidden=false;status.textContent='Error: '+(e.message||'recurso no cargado');});
  window.addEventListener('unhandledrejection',e=>{status.hidden=false;status.textContent='Error: '+(e.reason?.message||String(e.reason));});
}
