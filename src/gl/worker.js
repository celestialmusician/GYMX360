import { createEngine } from './engine.js';

// 3D runs here, on its own thread. Scrolling and typing stay smooth even while it works hard.
const handle = createEngine((m) => postMessage(m));
onmessage = (e) => handle(e.data);
