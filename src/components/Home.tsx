import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from '../lib/confetti';
import { useNow } from '../lib/hooks';
import { analyze } from '../lib/insights';
import { DAILY_LINES, dailyPick, MOOD_SCALE, pick, urgeLabel } from '../lib/memes';
import { buzz, dayKey, saveCheckIn, setState, useAppState } from '../lib/store';
import { DAY, fmtDuration, nextRank, RANKS, rankFor, split, streakMs, type Rank } from '../lib/streak';
import { Btn, Overlay, Page, Sec, Stamp, TierMeter } from './ui';

const AURA_LINES = ['+1000 aura', 'aura farming detected', 'mogging the sun', 'W', '+∞ aura', 'built different', 'locked in', 'gigachad energy'];

/* ------------------------------------------------------------------ */
/*  The poster card: red sun, giant day count, tier, live clock         */
/* ------------------------------------------------------------------ */
function Poster({ ms, badge }: { ms: number; badge?: string }) {
  const days = Math.floor(ms / DAY);
  const rank = rankFor(days);
  const nxt = nextRank(days);
  const { d, h, m, s } = split(ms);
  const [taps, setTaps] = useState(0);
  const [pops, setPops] = useState<{ id: number; text: string; x: number }[]>([]);
  const id = useRef(0);
  const sun = useAnimation();

  const tapSun = () => {
    buzz(15);
    const n = taps + 1;
    setTaps(n);
    void sun.start({ scale: [1, 0.93, 1.03, 1], transition: { duration: 0.45 } });
    const text =
      n === 10 ? 'ok you can stop farming now' : n === 25 ? '−5000 aura for aura farming' : n === 50 ? 'go touch grass' : pick(AURA_LINES);
    const pid = id.current++;
    setPops((p) => [...p, { id: pid, text, x: 25 + Math.random() * 50 }]);
    setTimeout(() => setPops((p) => p.filter((q) => q.id !== pid)), 1100);
  };

  return (
    <section className="card poster">
      <div className="poster-head">
        <span className="badge shu">
          Level {rank.tier} of {RANKS.length - 1}
        </span>
        {badge && <span className="badge">{badge}</span>}
      </div>

      <div className="poster-art" data-tour="streak">
        <motion.button className="sun" onClick={tapSun} animate={sun} aria-label="Tap the sun to farm aura">
          <AnimatePresence>
            {pops.map((p) => (
              <motion.span
                key={p.id}
                className="sun-pop"
                style={{ left: `${p.x}%` }}
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: 1, y: -60 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9 }}
              >
                {p.text}
              </motion.span>
            ))}
          </AnimatePresence>
        </motion.button>
        <motion.div
          className={`poster-num len${Math.min(4, String(d).length)}`}
          key={d}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        >
          {d}
        </motion.div>
      </div>

      <div className="poster-meta">
        <span>
          {d === 1 ? 'day' : 'days'} clean + {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
        </span>
        {taps > 0 && <span className="shu">Aura {(taps * 1000).toLocaleString()}</span>}
      </div>

      <h1 className="poster-title">{rank.name}</h1>
      <p className="muted">{rank.line}</p>

      <TierMeter tier={rank.tier} />
      <p className="small mono">
        {nxt ? (
          <>
            Next: <b>{nxt.name}</b> in {fmtDuration(nxt.days * DAY - ms)}
          </>
        ) : (
          'Max level. Ascended. Nothing left to unlock but your potential.'
        )}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Daily check-in: "it's over" → "we're so back", stamped DONE          */
/* ------------------------------------------------------------------ */
function CheckInCard() {
  const s = useAppState();
  const today = s.checkins.find((c) => c.day === dayKey());
  const [mood, setMood] = useState(0); // 0 = not picked yet
  const [urge, setUrge] = useState(3);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [justStamped, setJustStamped] = useState(false);
  const shake = useAnimation();

  if (today && !editing) {
    return (
      <motion.div className="card" animate={shake} data-tour="checkin">
        <Sec title="Daily check-in" />
        <div className="checked">
          <Stamp text="Done" size={64} stamp={justStamped} />
          <div>
            <p className="checked-title">{MOOD_SCALE[today.mood - 1].label}</p>
            <p className="small mono muted">
              Urge {today.urge}/10 · {urgeLabel(today.urge)}
            </p>
            {today.note && <p className="small" style={{ marginTop: 4 }}>“{today.note}”</p>}
          </div>
          <Btn
            variant="ghost sm"
            onClick={() => {
              setMood(today.mood);
              setUrge(today.urge);
              setNote(today.note);
              setEditing(true);
            }}
          >
            Edit
          </Btn>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="card" animate={shake} data-tour="checkin">
      <Sec title="Daily check-in" />
      <p className="q">How are you feeling today?</p>
      <div className="mood-row" role="radiogroup" aria-label="Mood">
        {MOOD_SCALE.map((x, i) => (
          <motion.button
            key={x.label}
            role="radio"
            aria-checked={mood === i + 1}
            aria-label={x.label}
            className={`mood ${mood === i + 1 ? 'on' : ''}`}
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              buzz(8);
              setMood(i + 1);
            }}
          >
            <span className="face" aria-hidden="true">
              {x.emoji}
            </span>
            {x.short}
          </motion.button>
        ))}
      </div>
      {mood > 0 && (
        <>
          <label className="lbl" style={{ marginTop: 18 }} htmlFor="urge">
            How strong are your urges? {urge}/10 · <span className={urge >= 8 ? 'shu' : ''}>{urgeLabel(urge)}</span>
          </label>
          <input id="urge" type="range" min={0} max={10} value={urge} onChange={(e) => setUrge(+e.target.value)} />
          <input
            className="input"
            style={{ marginTop: 12 }}
            placeholder="Anything on your mind? (optional)"
            aria-label="Note"
            spellCheck={false}
            autoComplete="off"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Btn
            variant="primary block"
            style={{ marginTop: 12 }}
            onClick={() => {
              saveCheckIn({ mood, urge, note: note.trim() });
              setEditing(false);
              setJustStamped(true);
              buzz([30, 40, 80]);
              void shake.start({ x: [0, -6, 6, -3, 0], y: [0, 3, 0], transition: { duration: 0.3, delay: 0.12 } });
            }}
          >
            Save check-in
          </Btn>
        </>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function Home({ onPanic, onRelapse, onHelp }: { onPanic: () => void; onRelapse: () => void; onHelp: () => void }) {
  const s = useAppState();
  const now = useNow(1000);
  const ms = streakMs(s, now);
  const days = Math.floor(ms / DAY);
  const rank = rankFor(days);
  const minute = Math.floor(now / 60000);
  const ins = useMemo(() => analyze(s, now), [s, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const [rankUp, setRankUp] = useState<Rank | null>(null);
  const line = useMemo(() => dailyPick(DAILY_LINES), []);

  // Celebrate tier-ups exactly once per streak.
  useEffect(() => {
    if (rank.days > 0 && !s.milestonesSeen.includes(rank.days)) {
      setState((st) => ({ milestonesSeen: [...st.milestonesSeen, rank.days] }));
      setRankUp(rank);
      confetti({ particleCount: 140, spread: 100, origin: { y: 0.6 } });
    }
  }, [rank, s.milestonesSeen]);

  const date = new Date(now);

  // No Nut November, for the culture.
  const nnn = useMemo(() => {
    if (date.getMonth() !== 10 || !s.streakStart) return null;
    const nov1 = new Date(date.getFullYear(), 10, 1).getTime();
    return { day: date.getDate(), undefeated: s.streakStart <= nov1 };
  }, [date.getMonth(), date.getDate(), s.streakStart]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Page>
      <header className="topbar">
        <span className="brand">LockedIn</span>
        <Btn variant="ghost sm" onClick={onHelp}>
          ? How it works
        </Btn>
      </header>

      <div className="greet">
        <p className="muted">Yo, {s.profile?.nickname}</p>
        <h2>{line}</h2>
      </div>

      {ins.dangerNow && (
        <motion.div className="strip red" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
          <span className="small">Risky time for you</span>
          <span>{ins.dangerNow}</span>
        </motion.div>
      )}

      <div className="grid2">
        <div className="col">
          {/* Emergency button first: it must be reachable the moment the app opens. */}
          <motion.button className="jail" data-tour="urge" onClick={onPanic} whileTap={{ scale: 0.98 }}>
            <Stamp text="Bonk" size={52} rotate={-6} />
            <span className="jail-text">
              <b>I'm having an urge</b>
              <small>Tap for help. Off to horny jail.</small>
            </span>
            <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="arrow" aria-hidden="true">
              →
            </motion.span>
          </motion.button>

          <Poster ms={ms} badge={nnn ? `NNN ${nnn.day}/30${nnn.undefeated ? ' · undefeated' : ''}` : undefined} />
        </div>

        <div className="col">
          <CheckInCard />

          <button className="slip" data-tour="slip" onClick={onRelapse}>
            <span>
              <b>I slipped up</b>
              <small>Log it, no shame. Your total progress stays.</small>
            </span>
            <span className="go-dot" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {rankUp && (
          <Overlay>
            <div className="card col center" style={{ alignItems: 'center', padding: 28 }}>
              <span className="badge shu">Level up</span>
              <motion.div
                className="tierup-num"
                initial={{ scale: 0.2, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 180, damping: 11 }}
              >
                {rankUp.tier}
              </motion.div>
              <h1>{rankUp.name}</h1>
              <p className="muted">{rankUp.line}</p>
              <div style={{ width: '100%' }}>
                <TierMeter tier={rankUp.tier} />
              </div>
              <Btn variant="primary block" onClick={() => setRankUp(null)}>
                Let's gooo
              </Btn>
            </div>
          </Overlay>
        )}
      </AnimatePresence>
    </Page>
  );
}
