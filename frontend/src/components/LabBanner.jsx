import { useEffect, useRef } from 'react';
import { ArrowRight, FlaskConical } from 'lucide-react';
import { Link } from 'react-router-dom';

function Atmosphere() {
  const canvas = useRef(null);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const node = canvas.current;
    const banner = node.closest('.lab-banner');
    let instance;
    let timer;
    let pending = 0;
    const stop = () => {
      pending += 1;
      clearTimeout(timer);
      instance?.destroy();
      instance = null;
    };
    function start() {
      stop();
      if (motion.matches || document.hidden) return;
      const sequence = pending;
      import('../vendor/canvas-ui/Clouds/CloudsVanilla.ts').then(({ createClouds }) => {
        if (sequence !== pending) return;
        instance = createClouds({ output: node }, {
          layer: 'background', color: [0.41, 0.67, 0.44], shadeColor: [0.12, 0.3, 0.20],
          lightColor: [0.66, 0.83, 0.44], cover: 0.65, opacity: 0.3, quality: 0.35,
          speed: 0.35, wind: 0.2, windRadius: 50, linger: 0.3, refraction: 0, shadow: 0,
        });
        timer = window.setTimeout(stop, 3600);
      }).catch(() => {});
    }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) start(); else stop(); });
    observer.observe(node);
    banner?.addEventListener('pointerenter', start);
    motion.addEventListener('change', start);
    document.addEventListener('visibilitychange', start);
    return () => {
      observer.disconnect();
      banner?.removeEventListener('pointerenter', start);
      motion.removeEventListener('change', start);
      document.removeEventListener('visibilitychange', start);
      stop();
    };
  }, []);
  return <canvas className="lab-canvas" ref={canvas} aria-hidden="true" />;
}

export function LabBanner() {
  return <section className="lab-banner" data-visual>
    <div className="lab-illustration" aria-hidden="true">
      <Atmosphere />
      <div className="plane-grid" />
      <div className="iso-tile tile-rear" /><div className="iso-tile tile-middle" /><div className="iso-tile tile-front"><FlaskConical size={37} strokeWidth={1.25} /></div>
      <i className="glint glint-first" /><i className="glint glint-second" /><i className="glint glint-third" />
    </div>
    <div className="lab-copy">
      <div className="lab-label"><FlaskConical size={15} aria-hidden="true" /> Decision Lab</div>
      <h2>Plan your next restock</h2>
      <p>Set a budget and see which products you can restock while protecting your cash reserve.</p>
      <Link className="button button-lime" to="/decision-lab">Open Decision Lab <ArrowRight size={17} aria-hidden="true" /></Link>
    </div>
  </section>;
}
