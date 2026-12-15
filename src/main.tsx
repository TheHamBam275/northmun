import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LazyMotion, MotionConfig } from 'framer-motion';
import App from './App';
import './index.css';

// Motion features load after first paint so the hero never waits on them.
const features = () => import('./motionFeatures').then((m) => m.default);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </LazyMotion>
  </StrictMode>,
);
