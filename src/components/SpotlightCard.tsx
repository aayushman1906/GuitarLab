import { useEffect, useRef, useState, type ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
  delayMs?: number;
  onClick?: () => void;
  as?: 'div' | 'button';
}

export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(243, 192, 120, 0.16)',
  tilt = true,
  delayMs = 0,
  onClick,
  as = 'div',
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | HTMLButtonElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--spot-opacity', '1');

    if (tilt && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const px = (x / rect.width) - 0.5;
      const py = (y / rect.height) - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-py * 5.5).toFixed(2)}deg) rotateY(${(px * 6.5).toFixed(2)}deg) translateY(-4px)`;
    }
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--spot-opacity', '0');
    if (tilt) {
      el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    }
  };

  const style: React.CSSProperties = {
    ['--spot-color' as string]: spotlightColor,
    transitionDelay: visible ? '0ms' : `${delayMs}ms`,
  };

  const sharedClasses = `spotlight-card relative overflow-hidden ${
    visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
  } ${className}`;

  if (as === 'button') {
    return (
      <button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type="button"
        onClick={onClick}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={style}
        className={sharedClasses}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={style}
      className={sharedClasses}
    >
      {children}
    </div>
  );
}
