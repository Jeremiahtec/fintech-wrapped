import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/commissioner/latin-400.css';
import '@fontsource/commissioner/latin-600.css';
import '@fontsource/commissioner/latin-700.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './index.css';

// Preload every bundled @fontsource face on initial landing load so switching to
// Airplane Mode immediately after landing never triggers lazy .woff2 fetches.
if (typeof document !== 'undefined' && 'fonts' in document) {
  const sampleGlyphs = '₦0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz•';
  const fontSpecs = [
    '700 16px "Barlow Condensed"',
    '800 16px "Barlow Condensed"',
    '500 16px "Cormorant Garamond"',
    'italic 500 16px "Cormorant Garamond"',
    'italic 600 16px "Cormorant Garamond"',
    '400 16px "Commissioner"',
    '600 16px "Commissioner"',
    '700 16px "Commissioner"',
    '500 16px "JetBrains Mono"',
    '700 16px "JetBrains Mono"',
  ];
  for (const spec of fontSpecs) {
    void document.fonts.load(spec, sampleGlyphs);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
