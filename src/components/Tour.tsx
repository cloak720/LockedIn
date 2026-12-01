import { motion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { setState, useAppState } from '../lib/store';
import { Btn } from './ui';

interface TourStep {
  /** matches a data-tour="…" attribute on Home or the tab bar; null = centred card */
  target: string | null;
  title: string;
  text: string;
}

const STEPS: TourStep[] = [
  { target: null, title: 'Welcome in', text: 'Here is how LockedIn works, in about 30 seconds. Everything you log stays on this device.' },
  { target: 'urge', title: 'Feel an urge? Tap here', text: 'This is the most important button. It opens quick tools, like breathing and a bonk game, to get you through it.' },
  { target: 'streak', title: 'Your streak', text: 'The big number is how many days you have been clean. Keep going and you level up, from Gooner to Gigachad.' },
  { target: 'checkin', title: 'Check in once a day', text: 'Tap a face, set your urge level, save. It takes 10 seconds and helps you spot your patterns.' },
  { target: 'slip', title: 'Slipped up? No shame', text: 'Log it here. Your streak restarts, but your total clean time stays, and you leave with a plan.' },
  { target: 'tabs', title: 'The rest is down here', text: 'Progress shows your stats and risky hours. Coach is someone to talk to. Settings has your passcode and backups.' },
];

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8;

/** First-run tutorial: points at the real buttons on Home, one at a time. */
export default function Tour() {
  const name = useAppState().profile?.nickname;
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const finish = () => {
    window.scrollTo({ top: 0 });
    setState({ tutorialSeen: true });
  };

  // Bring the target into view, then keep the highlight glued to it.
  useLayoutEffect(() => {
    const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    if (!el) {
      setBox(null);
      return;
    }
    if (step.target !== 'tabs') {
      window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - 72) });
    }
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox((b) =>
        b && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height
          ? b
          : { top: r.top, left: r.left, width: r.width, height: r.height },
      );
    };
    measure();
    const t = setInterval(measure, 150); // layout can still be settling (fonts, entry animation)
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(t);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [step.target]);

  // Modal behaviour: the page behind is inert, Escape skips.
  useEffect(() => {
    document.body.classList.add('touring');
    const behind = document.querySelectorAll('main.app, nav.tabbar');
    behind.forEach((e) => e.setAttribute('inert', ''));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('touring');
      behind.forEach((e) => e.removeAttribute('inert'));
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, [i]);

  // Sit on whichever side of the target has more room.
  const above = box ? box.top : 0;
  const below = box ? window.innerHeight - box.top - box.height : 0;
  const place = !box ? 'middle' : below >= above ? 'below' : 'above';
  const maxTop = window.innerHeight - (card.current?.offsetHeight ?? 240) - 12;

  // On wide screens, line the card up with what it is describing.
  const side = box && window.innerWidth >= 860 && step.target !== 'tabs' ? { left: Math.min(box.left, window.innerWidth - 440), margin: 0 } : undefined;

  return (
    <div className={`tour ${box ? '' : 'tour-dim'}`}>
      {box && (
        <div
          className="tour-hole"
          style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 }}
        />
      )}
      <div
        className={`tour-pos ${place}`}
        style={
          place === 'below'
            ? { ...side, top: Math.max(12, Math.min(box!.top + box!.height + PAD + 12, maxTop)) }
            : place === 'above'
              ? { ...side, bottom: Math.max(12, window.innerHeight - box!.top + PAD + 12) }
              : undefined
        }
      >
        <motion.div
          key={i}
          ref={card}
          className="tour-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          aria-describedby="tour-text"
          tabIndex={-1}
          initial={{ y: 8 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="spread">
            <span className="small muted">{i === 0 ? 'Quick tour' : `${i} of ${STEPS.length - 1}`}</span>
            {!last && (
              <Btn variant="ghost sm" onClick={finish}>
                Skip tour
              </Btn>
            )}
          </div>
          <h2 id="tour-title">{i === 0 && name ? `${step.title}, ${name}` : step.title}</h2>
          <p id="tour-text">{step.text}</p>
          <div className="tour-actions">
            {i > 0 && <Btn onClick={() => setI(i - 1)}>Back</Btn>}
            <Btn variant="primary grow" onClick={() => (last ? finish() : setI(i + 1))}>
              {i === 0 ? 'Show me around' : last ? 'Got it' : 'Next'}
            </Btn>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
