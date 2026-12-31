import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import './components/brand/brand.css';
import './components/common/ui.css';
import App from './App.jsx';
import { detectPerf } from './utils/perf.js';
import { installTilt } from './utils/tilt.js';

detectPerf();
installTilt();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
