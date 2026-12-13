import { useSyncExternalStore } from 'react';

const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe = (listener: () => void) => {
  preference.addEventListener('change', listener);
  return () => preference.removeEventListener('change', listener);
};

export const prefersReducedMotion = () => preference.matches;
export const useReducedMotion = () => useSyncExternalStore(subscribe, prefersReducedMotion);
