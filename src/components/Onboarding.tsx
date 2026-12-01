import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { LEVELS, type AssessmentResult } from '../lib/assessment';
import { setState } from '../lib/store';
import { DAY, RANKS } from '../lib/streak';
import Assessment from './Assessment';
import Results from './Results';
import { Btn, Page } from './ui';

type Step = 'welcome' | 'name' | 'start' | 'choice' | 'quiz' | 'results';

const FEATURES = [
  ['Private', 'No account, no cloud, optional encryption. Your business stays yours.'],
  ['Beat urges in the moment', 'One big button: breathing, urge surfing, and a game where you bonk the urge.'],
  ['Gooner → Gigachad', 'Ten levels. Every clean day climbs the ladder.'],
  ['Know your patterns', 'See your risky hours, and talk to a free AI coach.'],
];

function toLocalInput(t: number) {
  const d = new Date(t - new Date().getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

function StepHead({ n, onBack }: { n: number; onBack: () => void }) {
  return (
    <div className="spread">
      <Btn variant="ghost sm" onClick={onBack}>
        ← Back
      </Btn>
      <span className="small muted">Step {n} of 3</span>
    </div>
  );
}

export default function Onboarding() {
  const [step, setStep] = useState<Step>('welcome');
  const [nickname, setNickname] = useState('');
  const [why, setWhy] = useState('');
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [startMode, setStartMode] = useState<'now' | 'past'>('now');
  const [past, setPast] = useState(toLocalInput(Date.now() - 86_400_000));

  const finish = (result: AssessmentResult | null) => {
    const now = Date.now();
    const pastT = new Date(past).getTime();
    const start = startMode === 'past' && pastT < now ? pastT : now;
    setState({
      profile: { nickname: nickname.trim() || 'Legend', why: why.trim(), goalDays: result ? LEVELS[result.level].goalDays : 90, createdAt: now },
      assessments: result ? [result] : [],
      journeyStart: start,
      streakStart: start,
      bestStreakMs: 0,
      // Days they already had don't trigger a level-up popup on top of the tutorial.
      milestonesSeen: RANKS.filter((r) => r.days > 0 && r.days * DAY <= now - start).map((r) => r.days),
      tutorialSeen: false,
    });
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  return (
    <div className="app" style={{ paddingBottom: 40 }}>
      <AnimatePresence mode="wait">
        {step === 'welcome' && (
          <Page key="w" className="narrow">
            <div className="spread meta small">
              <span>Vol.01</span>
              <span>Free forever</span>
            </div>
            <div className="hero">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 120, damping: 14 }}
                style={{ position: 'absolute', top: 0, left: 0, width: '58%', aspectRatio: '1', borderRadius: '50%', background: 'var(--shu)' }}
              />
              <div className="hero-tag">
                <span>From</span>
                <b>Gooner</b>
                <span>to</span>
                <b className="shu">Gigachad</b>
              </div>
              <motion.h1
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                style={{ position: 'absolute', left: 0, bottom: 0, fontSize: '27cqw', lineHeight: 0.85 }}
              >
                Locked
                <br />
                In.
              </motion.h1>
            </div>
            <p style={{ fontSize: 18, fontWeight: 700 }}>
              The free, private, slightly unhinged app that helps you quit porn for real. No cap. No account. No goon.
            </p>
            <Btn variant="primary big block" onClick={() => setStep('name')}>
              Get started →
            </Btn>
            <p className="center dim small">Takes 1 minute · no sign-up · one tiny ad a day</p>
            <div className="plist">
              {FEATURES.map(([t, d], idx) => (
                <motion.div key={t} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + idx * 0.07 }} style={{ cursor: 'default' }}>
                  <span className="n">0{idx + 1}</span>
                  <span className="txt">
                    <b>{t}</b>
                    <span className="small muted">{d}</span>
                  </span>
                  <span />
                </motion.div>
              ))}
            </div>
          </Page>
        )}

        {step === 'name' && (
          <Page key="n" className="narrow">
            <StepHead n={1} onBack={() => setStep('welcome')} />
            <h2>What should we call you?</h2>
            <input
              className="input"
              placeholder="Nickname (no real name needed)"
              aria-label="Nickname"
              spellCheck={false}
              autoComplete="off"
              value={nickname}
              maxLength={24}
              onChange={(e) => setNickname(e.target.value)}
            />
            <div className="col">
              <h2>Why do you want to quit?</h2>
              <p className="muted small">Optional. We'll show you this when an urge hits.</p>
              <textarea
                className="input"
                rows={3}
                aria-label="Why you want to quit"
                spellCheck={false}
                placeholder="e.g. I want my energy, confidence and focus back."
                value={why}
                maxLength={300}
                onChange={(e) => setWhy(e.target.value)}
              />
            </div>
            <Btn variant="primary big block" onClick={() => setStep('start')}>
              Next →
            </Btn>
          </Page>
        )}

        {step === 'start' && (
          <Page key="s" className="narrow">
            <StepHead n={2} onBack={() => setStep('name')} />
            <h2>When does your streak start?</h2>
            <p className="muted">Already clean for a few days? Keep that progress.</p>
            <div className="col" style={{ gap: 10 }}>
              <button className={`option ${startMode === 'now' ? 'on' : ''}`} aria-pressed={startMode === 'now'} onClick={() => setStartMode('now')}>
                <span>Starting right now</span>
              </button>
              <button className={`option ${startMode === 'past' ? 'on' : ''}`} aria-pressed={startMode === 'past'} onClick={() => setStartMode('past')}>
                <span>I've already been clean since…</span>
              </button>
              {startMode === 'past' && (
                <input
                  className="input"
                  type="datetime-local"
                  aria-label="Clean since"
                  value={past}
                  max={toLocalInput(Date.now())}
                  onChange={(e) => setPast(e.target.value)}
                />
              )}
            </div>
            <Btn variant="primary big block" onClick={() => setStep('choice')}>
              Next →
            </Btn>
          </Page>
        )}

        {step === 'choice' && (
          <Page key="c" className="narrow">
            <StepHead n={3} onBack={() => setStep('start')} />
            <h2>Want to see where you stand?</h2>
            <p className="muted">
              An honest test: 21 quick taps, about 2 minutes. You get a score and a plan, and your answers stay on this
              device. You can also do it later.
            </p>
            <div className="col">
              <Btn variant="primary big block" onClick={() => setStep('quiz')}>
                Take the test
              </Btn>
              <Btn variant="big block" onClick={() => finish(null)}>
                Skip for now
              </Btn>
            </div>
          </Page>
        )}

        {step === 'quiz' && (
          <Page key="q">
            <Assessment
              onCancel={() => setStep('choice')}
              onExit={() => finish(null)}
              exitLabel="Skip test"
              onDone={(r) => {
                setResult(r);
                setStep('results');
              }}
            />
          </Page>
        )}

        {step === 'results' && result && (
          <Page key="r">
            <Results result={result} onContinue={() => finish(result)} cta="Lock in →" />
          </Page>
        )}
      </AnimatePresence>
    </div>
  );
}
