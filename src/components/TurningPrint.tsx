import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Picture } from './Picture';
import { prefersReducedMotion } from '../hooks/useReducedMotion';

type Print = { src: string; alt: string; sizes?: string; full?: boolean };
type Props = Print & { preview?: string; direction: number; eager?: boolean; frozen?: boolean; onPresented?: () => void };

// Keep the outgoing DOM image until the requested print has decoded. A late
// result can never replace a more recent choice, even on rapid reversals.
export function TurningPrint({ preview, direction, eager, frozen, onPresented, ...requested }: Props) {
  const [front, setFront] = useState<Print>(() => preview && preview !== requested.src
    ? { src: preview, alt: requested.alt, full: true } : requested);
  const [back, setBack] = useState<Print>();
  const [turn, setTurn] = useState(1);
  const latest = useRef(requested.src);
  latest.current = requested.src;
  const pending = front.src !== requested.src;
  // Update captions in the same commit as the decoded print. A visitor can
  // still step through the requested sequence while the network catches up.
  const presented = useRef(onPresented);
  presented.current = onPresented;
  useLayoutEffect(() => {
    if (!pending) presented.current?.();
  }, [pending, front.src]);
  useEffect(() => {
    if (back && requested.src === back.src && pending) {
      setFront(back);
      setBack(front);
      setTurn(direction);
    }
  }, [back, requested.src, pending, direction, front]);
  useEffect(() => {
    if (!back || frozen) return;
    const timer = setTimeout(() => setBack(undefined), 610);
    return () => clearTimeout(timer);
  }, [back, frozen]);

  async function reveal(image: HTMLImageElement) {
    try { await image.decode(); } catch { if (!image.naturalWidth) return; }
    if (!image.isConnected || latest.current !== requested.src) return;
    setTurn(direction);
    setBack(front.src === preview || prefersReducedMotion() ? undefined : front);
    setFront(requested);
  }

  const images = [front];
  if (pending && !frozen) images.push(requested);
  else if (back && !pending) images.push(back);
  return <>{images.map((print, i) => {
    const waiting = !!i && pending;
    const motion = waiting ? 'waiting' : pending || !back ? 'still' : i ? 'out' : 'in';
    const attrs = {
      'data-print': motion,
      style: { '--travel': turn * 24 + 'px', '--twist': turn * 1.6 + 'deg' } as React.CSSProperties,
      alt: i ? '' : pending ? print.alt : requested.alt, src: print.src, draggable: false,
      onLoad: waiting ? (event: React.SyntheticEvent<HTMLImageElement>) => void reveal(event.currentTarget) : undefined,
    };
    return print.full
      ? <img key={print.src} {...attrs} decoding="async" />
      : <Picture key={print.src} {...attrs} sizes={print.sizes!} loading={eager || waiting ? 'eager' : 'lazy'} />;
  })}</>;
}
