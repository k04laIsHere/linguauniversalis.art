import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let inited = false;

export function initGsap() {
  if (inited) return;
  inited = true;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger };
