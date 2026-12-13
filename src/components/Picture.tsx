import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import editions from '../content/editions.json';

type Props = ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string; sizes: string };
const files: Record<string, { path: string; width: number; height: number }[]> = editions;

/** Browser-sized exhibition copies. A new work is still visible before its copies are built. */
export function Picture({ src, alt, sizes, ...props }: Props) {
  const variants = files[src];
  const largest = variants?.at(-1);
  const image = useRef<HTMLImageElement>(null);
  // Native lazy loading can still fetch several screens of high-DPI art at
  // once. Reserve its exact geometry, then attach sources one row ahead.
  const [near, setNear] = useState(props.loading === 'eager');
  useEffect(() => {
    if (near || !image.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
    }, { rootMargin: '460px 0px' });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [near]);
  return (
    <img
      ref={image}
      loading="lazy"
      decoding="async"
      width={largest?.width}
      height={largest?.height}
      sizes={sizes}
      srcSet={near ? variants?.map(v => v.path + ' ' + v.width + 'w').join(', ') : undefined}
      src={near ? largest?.path ?? src : undefined}
      alt={alt}
      {...props}
    />
  );
}
