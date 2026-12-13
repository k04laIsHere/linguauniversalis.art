import { useEffect, useState } from 'react';

export function useActiveSection(sectionIds: readonly string[]) {
  const [active, setActive] = useState('');
  useEffect(() => {
    const sections = sectionIds.map(id => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    let observer: IntersectionObserver;
    let height = 0;
    const refresh = () => {
      if (height === window.innerHeight) return;
      height = window.innerHeight;
      observer?.disconnect();
      // Pixel margins preserve a horizontal band on wide and tall viewports.
      const inside = new Set<Element>();
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) inside.add(entry.target);
          else inside.delete(entry.target);
        }
        setActive(sections.find(e => inside.has(e))?.id ?? '');
      }, { rootMargin: `-${Math.round(height * .3)}px 0px -${Math.round(height * .55)}px 0px` });
      sections.forEach(section => observer.observe(section));
    };
    refresh();
    window.addEventListener('resize', refresh, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', refresh);
    };
  }, [sectionIds]);
  return active;
}
