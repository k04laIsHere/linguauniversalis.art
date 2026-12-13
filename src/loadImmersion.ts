import { lazy } from 'react';

type Journey = typeof import('./Immersion');
let request: Promise<Journey> | undefined;
let loaded: Journey | undefined;

export function loadImmersion() {
  return request ??= import('./Immersion').then(module => {
    loaded = module;
    return module;
  });
}

const LazyImmersion = lazy(loadImmersion);
export const immersionComponent = () => loaded?.default ?? LazyImmersion;
