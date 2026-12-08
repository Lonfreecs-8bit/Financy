import '@fontsource-variable/inter';
import './app.css';
import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import App from './App.svelte';
import { app } from './lib/state.svelte.js';

mount(App, { target: document.getElementById('app') });

const update = registerSW({
  onNeedRefresh() { app.updateReady = () => update(true); }
});
