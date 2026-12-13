import { useEffect, useRef, type RefObject } from 'react';
import { continuousSceneState, selectActiveSequenceScene, type ContinuousSceneState } from './math';
import type { FrameSequenceDefinition } from './types';
import { defaultCachePolicy } from './defaults';

export interface SequenceSceneBinding {
  targetRef: RefObject<HTMLElement | null>;
  sequence: FrameSequenceDefinition;
}

export interface SequenceSceneSelection {
  sceneIndex: number;
  sequence: FrameSequenceDefinition;
  state: ContinuousSceneState;
}

/** Only measure layout when its size changes. The scroll path reads scrollY
 * once and commits a single update per display frame, outside React. */
export function useSequenceSceneController(
  scenes: readonly SequenceSceneBinding[],
  onSelection: (selection: SequenceSceneSelection) => void,
  enabled: boolean,
) {
  const callback = useRef(onSelection);
  callback.current = onSelection;

  useEffect(() => {
    if (!enabled || !scenes.length) return;
    const elements = scenes.map(s => s.targetRef.current!);
    const stage = document.querySelector<HTMLElement>('[data-motion-stage]');
    if (!stage || elements.some(e => !e)) return;
    let frame = 0;
    let height = 0;
    let layout: { top: number; height: number }[] = [];

    const update = () => {
      frame = 0;
      const scroll = window.scrollY;
      const states = layout.map(r => continuousSceneState(r.top - scroll, r.height, height));
      const sceneIndex = selectActiveSequenceScene(states);
      callback.current({ sceneIndex, sequence: scenes[sceneIndex].sequence, state: states[sceneIndex] });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      height = stage.clientHeight;
      layout = elements.map(el => {
        const rect = el.getBoundingClientRect();
        return { top: window.scrollY + rect.top, height: rect.height };
      });
      schedule();
    };

    const observer = new ResizeObserver(measure);
    // The stage uses 100lvh, so browser chrome changing height on touch
    // devices won't alter the scroll position or the flight boundary.
    observer.observe(stage);
    observer.observe(elements[0].parentElement!);
    elements.forEach(el => observer.observe(el));
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
    };
  }, [enabled, scenes]);
}

export function useProximityPrewarm(
  target: RefObject<HTMLElement | null>,
  onPrewarm: (anticipatedProgress: number) => void,
  enabled: boolean,
) {
  const callback = useRef(onPrewarm);
  callback.current = onPrewarm;
  useEffect(() => {
    if (!enabled || !target.current) return;
    // On a constrained connection the small sheet needs the reading time
    // of the preceding chapter. On fast connections stay much closer.
    const screens = defaultCachePolicy().smallPreview ? 6.5 : 2.4;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) callback.current(entry.boundingClientRect.top < 0 ? 1 : 0);
    }, { rootMargin: Math.round(window.innerHeight * screens) + 'px 0px' });
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [enabled, target]);
}
