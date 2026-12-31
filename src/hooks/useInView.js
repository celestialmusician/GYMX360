import { useEffect, useRef, useState } from 'react';

/** True while the element is on screen. Used to pause work nobody can see. */
export function useInView(options) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), options);
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
}
