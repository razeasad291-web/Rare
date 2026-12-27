import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight IntersectionObserver hook that lets off-screen WebGL canvases
 * switch to frameloop="demand" and off-screen videos pause automatically,
 * eliminating competing GPU/decoder loops while keeping instant wake-up.
 */
export function useInViewport<T extends HTMLElement = HTMLDivElement>(
  rootMargin = '320px 0px',
  initial = false
) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(initial);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        setInView(visible);
      },
      { rootMargin, threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);

  return { ref, inView } as const;
}
