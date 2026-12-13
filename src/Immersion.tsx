import { useLayoutEffect, useMemo, useRef } from 'react';
import { Header } from './components/Header/Header';
import { Cave } from './sections/Cave';
import { Flight } from './sections/Flight';
import { Team } from './sections/Team';
import { Events } from './sections/Events';
import { VirtualGallery } from './sections/VirtualGallery';
import { Contact } from './sections/Contact';
import { Movie } from './sections/Movie';
import { useSectionNavigation } from './utils/scroll';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useI18n } from './i18n/useI18n';
import { initGsap, ScrollTrigger } from './animation/gsap';
import {
  ImmersionMotionStage, NATURE_TO_SKY, SKY_TO_CITY,
  useProximityPrewarm, useSequenceSceneController,
  type SequenceCanvasHandle, type SequenceSceneBinding,
} from './motion';

initGsap();

export default function Immersion() {
  const reduced = useReducedMotion();
  const { lang } = useI18n();
  const stage = useRef<SequenceCanvasHandle>(null);
  const forest = useRef<HTMLElement>(null);
  const skyline = useRef<HTMLElement>(null);
  const scenes = useMemo<SequenceSceneBinding[]>(() => [
    { targetRef: forest, sequence: NATURE_TO_SKY },
    { targetRef: skyline, sequence: SKY_TO_CITY },
  ], []);

  useLayoutEffect(() => {
    ScrollTrigger.refresh();
  }, [lang, reduced]);
  useSectionNavigation('immersive');
  useSequenceSceneController(scenes, ({ sceneIndex, sequence, state }) => {
    stage.current?.setPortalOffset(sceneIndex === 0 ? state.portalOffset : 0);
    stage.current?.activateSequence(sequence, state.progress);
  }, !reduced);
  useProximityPrewarm(forest, p => stage.current?.prewarmSequence(NATURE_TO_SKY, p), !reduced);
  useProximityPrewarm(skyline, p => stage.current?.prewarmSequence(SKY_TO_CITY, p), !reduced);

  return (
    <>
      <Header />
      {!reduced && <ImmersionMotionStage ref={stage} sequence={NATURE_TO_SKY} />}
      <main>
        <Cave />
        <Flight id="exitFlight" ref={forest} />
        <Team />
        <Events />
        <Flight id="natureUrban" ref={skyline} />
        <VirtualGallery />
        <Movie />
        <Contact />
      </main>
    </>
  );
}
