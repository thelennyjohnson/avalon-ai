import React, { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Ban,
  Check,
  ExternalLink,
  FlaskConical,
  Gauge,
  Handshake,
  Hourglass,
  Menu,
  Send,
  ShieldCheck,
  TriangleAlert,
  Wallet,
  X,
} from 'lucide-react';

type DecisionKey = 'allow' | 'hold' | 'block';

type Decision = {
  label: string;
  description: string;
  note: string;
  color: string;
  tx: string;
  checks: { label: string; detail: string; result: 'pass' | 'warn' | 'fail' }[];
  laneTitle: string;
  laneNote: string;
  enforced: string;
};

const decisions: Record<DecisionKey, Decision> = {
  allow: {
    label: 'ALLOW',
    description: 'No flags. Goes through as normal.',
    note: 'Policy checks clear the path.',
    color: '#3d7d64',
    tx: 'Send 0.20 ETH to saved contact 0x4F…c2',
    checks: [
      { label: 'New wallet?', detail: 'No. Saved contact', result: 'pass' },
      { label: 'Over 5% of treasury?', detail: 'No. 0.3%', result: 'pass' },
      { label: 'Skipping normal approval?', detail: 'No. Approvals followed', result: 'pass' },
    ],
    laneTitle: 'Sent to network',
    laneNote: 'Transaction broadcast',
    enforced: 'Gate opens, transaction broadcast',
  },
  hold: {
    label: 'HOLD',
    description: 'One or two flags. Waits for your review.',
    note: 'The owner stays in control.',
    color: '#8c7652',
    tx: 'Send 6 ETH to new wallet 0x9B…e7',
    checks: [
      { label: 'New wallet?', detail: 'Yes. Never paid before', result: 'warn' },
      { label: 'Over 5% of treasury?', detail: 'Yes. 8%', result: 'warn' },
      { label: 'Skipping normal approval?', detail: 'No. Approvals followed', result: 'pass' },
    ],
    laneTitle: 'Owner review',
    laneNote: 'Paused and recoverable',
    enforced: 'Paused, owner asked to review',
  },
  block: {
    label: 'BLOCK',
    description: 'Three flags. Stopped before funds move.',
    note: 'Deterministic rules win.',
    color: '#a6434b',
    tx: 'Malicious code: send 48 ETH to 0xD1…07',
    checks: [
      { label: 'New wallet?', detail: 'Yes. Never paid before', result: 'fail' },
      { label: 'Over 5% of treasury?', detail: 'Yes. 62%', result: 'fail' },
      { label: 'Skipping normal approval?', detail: 'Yes. Approvals bypassed', result: 'fail' },
    ],
    laneTitle: 'Rejected',
    laneNote: 'Funds never move',
    enforced: 'Gate stays shut, nothing is sent',
  },
};

const useCases = [
  {
    title: 'Avalon Bridge',
    emblem: 'images/emblem-bridge.webp',
    kind: 'bridge' as EmblemKind,
    description: 'Check cross-chain transfers before they leave. Stop bridge drains before funds move.',
    tag: 'Cross-chain',
  },
  {
    title: 'Avalon Identity',
    emblem: 'images/emblem-identity.webp',
    kind: 'identity' as EmblemKind,
    description: 'Tie every approval to a wallet and a policy version. Prove intent without exposing keys.',
    tag: 'Trust layer',
  },
  {
    title: 'Avalon Treasury',
    emblem: 'images/emblem-treasury.webp',
    kind: 'treasury' as EmblemKind,
    description: 'Set spend limits and approved addresses at signing. Keep a clear audit trail for every payout.',
    tag: 'Operations',
  },
  {
    title: 'Avalon Agent',
    emblem: 'images/emblem-agent.webp',
    kind: 'agent' as EmblemKind,
    description: 'Give AI agents a spending cap and a kill switch, so they can act without risking the whole wallet.',
    tag: 'Autonomy',
  },
];



const milestones = [
  { Icon: FlaskConical, title: 'Testnet prototype', text: 'One EVM network, one protected wallet' },
  { Icon: Gauge, title: 'Replayable benchmark', text: 'Measured misses, false positives, latency' },
  { Icon: ShieldCheck, title: 'Independent verifier', text: 'Evidence checked outside one service' },
  { Icon: Handshake, title: 'Design partners', text: 'Bridge, identity, and treasury pilots' },
];

const decisionOrder: DecisionKey[] = ['allow', 'hold', 'block'];
const PHASE_AT = [1200, 3900, 5300];
const PHASE_LEN = [1200, 2700, 1400, 4300];
const CYCLE_MS = 9600;
type Mode = 'without' | 'with';
const story: [Mode, DecisionKey][] = [['without', 'block'], ['with', 'block'], ['with', 'hold'], ['with', 'allow']];
const unguarded: Decision['checks'] = [
  { label: 'Signature valid?', detail: 'Yes', result: 'pass' },
  { label: 'Code runs without errors?', detail: 'Yes', result: 'pass' },
  { label: 'Enough balance?', detail: 'Yes', result: 'pass' },
];
const stageNames = ['Sent', 'Evaluating', 'Verdict', 'Enforced'];
const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useCycle(length: number, ms: number) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % length), ms);
    return () => window.clearInterval(id);
  }, [length, ms]);
  return [index, setIndex] as const;
}

const discussionsUrl = 'https://github.com/thelennyjohnson/avalon-ai/discussions';
const briefUrl = 'https://github.com/thelennyjohnson/avalon-ai/blob/main/docs/TECHNICAL_BRIEF.pdf';

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDecision, setActiveDecision] = useState<DecisionKey>('block');
  const [mode, setMode] = useState<Mode>('without');
  const [seen, setSeen] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(prefersReducedMotion ? 3 : 0);




  const [roadIdx] = useCycle(milestones.length, 2600);

  const bare = mode === 'without';
  const path: DecisionKey = bare ? 'allow' : activeDecision;
  const active = decisions[activeDecision];
  const checks = bare ? unguarded : active.checks;
  const flags = active.checks.filter((c) => c.result !== 'pass').length;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    if (demoRef.current) io.observe(demoRef.current);
    return () => io.disconnect();
  }, []);

  // Mock transaction: sent -> scanned -> decision, restarted whenever the outcome changes.
  useEffect(() => {
    if (prefersReducedMotion) { setPhase(3); return; }
    setPhase(0);
    if (!seen) return;
    const ids = PHASE_AT.map((at, i) => window.setTimeout(() => setPhase(i + 1), at));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [mode, activeDecision, seen]);

  // Auto-play the story: the hack without Avalon, then block, hold and allow with it.
  useEffect(() => {
    if (!seen) return;
    const id = window.setTimeout(() => {
      const next = story[(story.findIndex(([m, d]) => m === mode && d === activeDecision) + 1) % story.length];
      setMode(next[0]);
      setActiveDecision(next[1]);
    }, CYCLE_MS);
    return () => window.clearTimeout(id);
  }, [mode, activeDecision, seen]);

  const pickDecision = (key: DecisionKey) => setActiveDecision(key);
  const pickMode = (next: Mode) => { setMode(next); setActiveDecision('block'); };

  // Reveal sections as they scroll into view
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      }),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="site-shell">
      <SvgDefs />
      <header className="site-header">
        <a className="brand" href="#top" onClick={closeMenu} aria-label="Avalon AI home">
          <span className="brand-mark"><AvalonMark size={30} /></span>
          <span>Avalon <em>AI</em></span>
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
          <a href="#model" onClick={closeMenu}>The model</a>
          <a href="#stack" onClick={closeMenu}>Security stack</a>
          <a href="#markets" onClick={closeMenu}>Use cases</a>
          <a href="#roadmap" onClick={closeMenu}>Roadmap</a>
          <a className="nav-cta" href={briefUrl} target="_blank" rel="noreferrer" onClick={closeMenu}>
            Read the brief <ArrowRight size={15} />
          </a>
        </nav>
      </header>

      <main id="top">
        <section className="hero section-frame">
          <div className="hero-copy reveal reveal-one">
            <h1>Protect your crypto <span>assets from hacks</span></h1>
            <p className="hero-intro">Avalon turns transaction intent into a bounded, recoverable decision for Web3 wallets, protocols, and autonomous agents.</p>
            <div className="hero-actions">
              <a className="button button-dark" href="#model">Explore the model <ArrowDownRight size={16} /></a>
              <a className="text-button" href={briefUrl} target="_blank" rel="noreferrer">Read the brief <ArrowRight size={16} /></a>
            </div>
            <div className="hero-footnote"><span>Security before execution</span></div>
          </div>

          <div className="hero-art reveal reveal-two" aria-label="Silver tome representing a protected wallet">
            <div className="artifact-halo" />
            <div className="artifact-frame">
              <Art src="images/hero-tome.webp" alt="Silver-bound tome with a dragon in relief" fallback={<TomeArt />} />
              <div className="artifact-caption"><span>PROTECTED WALLET</span><span>POLICY</span></div>
            </div>
          </div>
        </section>

        <section className="proof-strip section-frame" aria-label="Security market facts">
          <div className="strip-intro">
            <ProofBg kind="signature" />
            <span className="section-kicker">THE PROBLEM</span>
            <p>A valid signature is not always legitimate.</p>
          </div>
          <div className="stat"><ProofBg kind="stolen" /><strong>$25B</strong><span>stolen in crypto hacks since 2020</span></div>
          <div className="stat"><ProofBg kind="losses" /><strong>2026</strong><span>Crypto Hack Losses Top Revenue for First Time</span></div>
          <div className="stat"><ProofBg kind="refund" /><strong>No Refunds</strong><span>Hacks are usually irreversible</span></div>
        </section>

        <section className="model-section section-frame" id="model">
          <div className="section-heading reveal">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" />An extra security layer</div>
              <h2>Scan transactions <span>for potential hacks.</span></h2>
            </div>
            <p>Avalon evaluates a proposed transaction before execution. The protected wallet then enforces the outcome — without handing authority to an AI model.</p>
          </div>

          <div
            className="decision-layout reveal"
          >
            <div className="mode-tabs" role="tablist" aria-label="Compare with and without Avalon" ref={demoRef}>
              {(['without', 'with'] as Mode[]).map((m) => (
                <button key={m} type="button" role="tab" aria-selected={mode === m} className={`mode-tab tab-${m}`} onClick={() => pickMode(m)}>
                  {m === 'without' ? 'Without Avalon' : 'With Avalon'}
                </button>
              ))}
            </div>
            {!bare && (
            <div className="decision-options" role="tablist" aria-label="Avalon decision outcomes">
              {decisionOrder.map((key) => (
                <button
                  key={key}
                  className={`decision-option ${activeDecision === key ? 'is-active' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={activeDecision === key}
                  onClick={() => pickDecision(key)}
                  style={{ '--decision-color': decisions[key].color } as CSSProperties}
                >
                  <span className="decision-dot" />
                  <span><strong>{decisions[key].label}</strong><small>{decisions[key].description}</small></span>
                  {activeDecision === key && <i className="option-progress" key={key} style={{ animationDuration: `${CYCLE_MS}ms` }} />}
                </button>
              ))}
            </div>
            )}

            <div className="decision-panel" data-phase={phase} data-mode={mode} style={{ '--decision-color': bare ? '#a6434b' : active.color } as CSSProperties}>
              <div className="panel-top"><span className="pulse-dot" />LIVE POLICY OUTPUT <span>TX / 0x8A…D41</span></div>

              <div className="line" data-state={path} data-phase={phase} aria-label="Mock transaction moving along the Avalon protection line">
                <div className="rail r-main" /><div className="rail r-jx" />
                {decisionOrder.map((key) => <div key={key} className={`rail r-lane r-lane-${key}`} />)}
                <i className="dock d0" /><i className="dock d1" /><i className="dock d2" />

                <div className={`station st-propose ${phase === 0 ? 'is-active' : ''} ${phase > 0 ? 'is-done' : ''}`}>
                  <span className="st-tag"><Wallet size={14} />Wallet</span>
                  <h3>Propose</h3>
                  <p>{bare || activeDecision === 'block' ? 'Looks normal. The code inside is not.' : 'The owner signs the exact transaction.'}</p>
                  <code className="payload">{active.tx}</code>
                  <span className="chip">Signature valid</span>
                </div>

                <div className={`station st-eval ${phase === 1 ? 'is-active is-live' : ''} ${phase > 1 ? 'is-done' : ''}`}>
                  <span className="st-tag">{bare ? <Wallet size={14} /> : <AvalonMark size={14} />}{bare ? 'Network' : 'Avalon'}</span>
                  <h3>{bare ? 'Basic checks' : 'Scan'}</h3>
                  <p>{bare ? 'Only asks: will it run?' : 'Asks: should this happen?'}</p>
                  <ul className="checks">
                    {checks.map((check, i) => (
                      <li className={`check res-${check.result}`} key={check.label} style={{ '--d': `${0.5 + i * 0.7}s` } as CSSProperties}>
                        <span className="check-icon">
                          <i className="spin" />
                          <span className="res">
                            {check.result === 'pass' && <Check size={13} strokeWidth={2.6} />}
                            {check.result === 'warn' && <TriangleAlert size={13} strokeWidth={2.2} />}
                            {check.result === 'fail' && <X size={13} strokeWidth={2.6} />}
                          </span>
                        </span>
                        <span><strong>{check.label}</strong><small>{check.detail}</small></span>
                      </li>
                    ))}
                  </ul>
                  <p className="flag-count">{phase < 2 ? '\u00a0' : bare ? 'All clear' : `${flags} of 3 flags`}</p>
                </div>

                <div className={`station st-enforce ${phase === 2 ? 'is-active' : ''} ${phase > 2 ? 'is-done' : ''}`}>
                  <span className="st-tag"><Wallet size={14} />Wallet</span>
                  <h3>{bare ? 'Execute' : 'Enforce'}</h3>
                  <p>{bare ? 'The code does exactly what it says.' : 'Applies the verdict. Avalon cannot move funds.'}</p>
                  <div className="enforce-row">
                    <div className="gate-mini"><i className="gm-bars" /></div>
                    <span className="enforce-status">{bare ? (phase < 2 ? 'Waiting to run' : phase === 2 ? 'Running, no errors' : '48 ETH sent to the attacker') : phase < 2 ? 'Waiting for the verdict' : phase === 2 ? `Verdict received: ${active.label}` : active.enforced}</span>
                  </div>
                </div>

                <div className="lanes">
                  {decisionOrder.map((key) => {
                    const d = bare && key === 'allow' ? { laneTitle: 'Money stolen', laneNote: '48 ETH gone. No refunds.', color: '#a6434b' } : decisions[key];
                    const Icon = bare ? Ban : key === 'allow' ? Send : key === 'hold' ? Hourglass : Ban;
                    return (
                      <div key={key} className={`lane lane-${key} ${phase === 3 && path === key ? 'is-hit' : ''} ${phase === 3 && path !== key ? 'is-dim' : ''}`} style={{ '--lane-color': d.color } as CSSProperties}>
                        <span className="lane-icon"><Icon size={16} strokeWidth={1.8} /></span>
                        <span><strong>{d.laneTitle}</strong><small>{d.laneNote}</small></span>
                      </div>
                    );
                  })}
                </div>

                <div className="coin" data-step={phase} key={`${mode}-${activeDecision}`} aria-hidden="true"><span><i /></span></div>
              </div>

              <div className="tracker" aria-hidden="true">
                {stageNames.map((name, i) => (
                  <span key={name} className={`seg ${phase > i ? 'is-done' : ''} ${phase === i ? 'is-now' : ''}`} style={{ '--dur': `${PHASE_LEN[i]}ms` } as CSSProperties}><i />{name}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="model-note"><Check size={16} /><span>Avalon AI may inform restrictions. It cannot authorize transfers or override deterministic rules.</span><span className="note-rule" /></div>
        </section>

        <section className="stack-section section-frame" id="stack">
          <div className="stack-visual reveal">
            <Art src="images/stack-citadel.webp" alt="A silver citadel rising above the mist" fallback={<CitadelArt />} />
            <div className="vertical-caption">A SMALL, INSPECTABLE STACK</div>
          </div>
          <div className="stack-copy">
            <div className="eyebrow"><span className="eyebrow-line" />How it works</div>
            <h2>Nothing moves<br />without your wallet.</h2>
            <ul className="plain-points">
              <li>Every transaction is checked before it leaves.</li>
              <li>Risky ones wait for your OK. Dangerous ones are stopped.</li>
              <li>Avalon can’t move your money. Only your wallet can.</li>
            </ul>
          </div>
        </section>

        <section className="markets-section section-frame" id="markets">
          <div className="markets-heading reveal">
            <div className="eyebrow"><span className="eyebrow-line" />One platform</div>
            <h2>One security layer,<br /><span>every market.</span></h2>
            <p>The same protection and the same rules, packaged for how you use crypto. Pick your product and launch with the guarantees already built in.</p>
          </div>
          <div className="use-case-grid">
            {useCases.map((useCase, index) => (
              <article className="use-case-card reveal" key={useCase.title} style={{ '--delay': `${index * 90}ms` } as CSSProperties}>
                <div className="card-top"><span className="card-tag">{useCase.tag}</span></div>
                <Art className="card-emblem" src={useCase.emblem} alt="" fallback={<Emblem kind={useCase.kind} />} />
                <h3>{useCase.title}</h3>
                <p>{useCase.description}</p>
                <div className="card-arrow"><ArrowUpRight size={18} /></div>
              </article>
            ))}
            <article className="use-case-card use-case-soon reveal" style={{ '--delay': '360ms' } as CSSProperties}>
              <img className="soon-emblem" src="images/emblem-seal.webp" alt="" />
              <div><h3>More coming soon</h3><p>New policy packs for more of the ways people hold and move crypto.</p></div>
            </article>
          </div>
        </section>

        <section className="scale-section section-frame">
          <div className="scale-image reveal"><Art className="scale-photo" src="images/scale-city.webp" alt="A tiered white-stone city on a mountainside" fallback={<CityArt />} /><div className="scale-image-overlay"><span>THE SECURITY ECONOMY</span></div></div>
          <div className="scale-copy">
            <div className="eyebrow"><span className="eyebrow-line" />Room to expand</div>
            <h2>A wedge into a growing <span>security economy.</span></h2>
            <div className="market-grid">
              <div className="market-card market-card-wide reveal">
                <MarketIcon kind="coins" />
                <div className="market-body">
                  <span className="list-label">Blockchain security market</span>
                  <div className="bar-row"><span>2025</span><i className="bar" style={{ '--w': '20%' } as CSSProperties} /><strong>$6.4B</strong></div>
                  <div className="bar-row"><span>2033</span><i className="bar bar-strong" style={{ '--w': '100%' } as CSSProperties} /><strong>$31.3B</strong></div>
                </div>
              </div>
              <div className="market-card reveal">
                <MarketIcon kind="growth" />
                <div className="market-body"><strong className="market-figure">4.9×</strong><span>Projected growth, 2025 to 2033</span></div>
              </div>
              <div className="market-card reveal">
                <MarketIcon kind="vault" />
                <div className="market-body"><strong className="market-figure">$118.5B</strong><span>Cybersecurity spend, 2025</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="roadmap-section section-frame" id="roadmap">
          <div className="roadmap-heading reveal">
            <div className="eyebrow"><span className="eyebrow-line" />Earn trust in public</div>
            <h2>One milestone<br /><span>at a time.</span></h2>
            <p>Measure the system openly, publish the failures, and earn the right to protect real value.</p>
            <Art className="roadmap-map" src="images/roadmap-map.webp" alt="" fallback={<RoadMapArt />} />
          </div>
          <ol className="roadmap-track reveal" style={{ '--p': roadIdx / (milestones.length - 1) } as CSSProperties}>
            {milestones.map(({ Icon, title, text }, i) => (
              <li className={`milestone ${i < roadIdx ? 'is-done' : ''} ${i === roadIdx ? 'is-now' : ''}`} key={title}>
                <span className="node"><Icon size={20} strokeWidth={1.6} /></span>
                <div className="milestone-card"><strong>{title}</strong><small>{text}</small></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="final-section section-frame">
          <div className="final-rule" />
          <div className="final-copy">
            <div className="eyebrow"><span className="eyebrow-line" />Join us</div>
            <h2>Help build the future <span>of Web3 security.</span></h2>
            <p>We are looking for security reviewers, protocol design partners, grant funders, and pilot integrations.</p>
            <a className="button button-dark" href={discussionsUrl} target="_blank" rel="noreferrer">Start a conversation <ArrowRight size={16} /></a>
          </div>
        </section>
      </main>

      <footer className="site-footer section-frame"><div className="brand"><span className="brand-mark"><AvalonMark size={26} /></span><span>Avalon <em>AI</em></span></div><span>© 2026 Avalon AI</span><a href={briefUrl} target="_blank" rel="noreferrer">Technical brief <ExternalLink size={14} /></a></footer>
    </div>
  );
}

function Art({ src, alt, fallback, className }: { src: string; alt: string; fallback: React.ReactNode; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return <img className={className ?? 'is-custom'} src={src} alt={alt} onError={() => setFailed(true)} />;
}

function AvalonMark({ size = 28 }: { size?: number }) {
  return <img className="avalon-logo" src="images/avalon-logo.webp" width={size} height={size} alt="" />;
}

type EmblemKind = 'bridge' | 'identity' | 'treasury' | 'agent';

function SvgDefs() {
  return (
    <svg className="svg-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".45" stopColor="#d4d9dd" />
          <stop offset=".7" stopColor="#f1f3f4" />
          <stop offset="1" stopColor="#aab2b9" />
        </linearGradient>
        <linearGradient id="silverV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7f8f8" />
          <stop offset="1" stopColor="#b9c0c6" />
        </linearGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef0f1" />
          <stop offset="1" stopColor="#c9cfd3" />
        </linearGradient>
        <radialGradient id="moon" cx=".4" cy=".35" r=".8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".6" stopColor="#d9e3ee" />
          <stop offset="1" stopColor="#9fb3c7" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const ink = '#4f5c68';

function Emblem({ kind }: { kind: EmblemKind }) {
  const common = { fill: 'url(#silver)', stroke: ink, strokeWidth: 2, strokeLinejoin: 'round' as const };
  return (
    <svg className="card-emblem emblem-svg" viewBox="0 0 120 120" role="img" aria-hidden="true">
      {kind === 'bridge' && (
        <g>
          <path d="M34 58H86V92H76a16 16 0 0 0-32 0H34Z" {...common} />
          <path d="M8 28h5v-5h5v5h4v-5h5v5h6v64H8Zm78 0h6v-5h5v5h4v-5h5v5h5v64H86Z" {...common} />
          <path d="M14 70v22M26 70v22M94 70v22M106 70v22" stroke={ink} strokeWidth="1.4" />
          <path d="M8 98h104" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'identity' && (
        <g>
          <ellipse cx="60" cy="74" rx="34" ry="28" fill="none" stroke="url(#silver)" strokeWidth="11" />
          <ellipse cx="60" cy="74" rx="34" ry="28" fill="none" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="60" cy="74" rx="28.500" ry="22.500" fill="none" stroke={ink} strokeWidth="1" opacity=".6" />
          <path d="M60 12 82 34 60 56 38 34Z" {...common} />
          <path d="M60 22 72 34 60 46 48 34Z" fill="none" stroke={ink} strokeWidth="1.400" />
          <circle cx="60" cy="34" r="3.500" fill={ink} />
        </g>
      )}
      {kind === 'treasury' && (
        <g>
          <path d="M16 56C16 28 104 28 104 56Z" {...common} />
          <rect x="16" y="56" width="88" height="44" rx="3" {...common} />
          <path d="M38 32v68M82 32v68" stroke={ink} strokeWidth="2" />
          <rect x="50" y="52" width="20" height="24" rx="3" fill="#e8ebed" stroke={ink} strokeWidth="2" />
          <circle cx="60" cy="62" r="3" fill={ink} />
          <path d="M60 64v7" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="66" r="1.800" fill={ink} /><circle cx="96" cy="66" r="1.800" fill={ink} />
        </g>
      )}
      {kind === 'agent' && (
        <g>
          <path d="M60 20C66 2 90 0 100 10 90 10 82 14 78 24Z" fill="#dfe4e8" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M28 102V54C28 32 42 18 60 18s32 14 32 36v48H78V74H42v28Z" {...common} />
          <path d="M60 18v36" stroke={ink} strokeWidth="1.400" />
          <rect className="visor-glow" x="42" y="52" width="36" height="7" rx="2" fill="#8db4dd" stroke={ink} strokeWidth="1.400" />
        </g>
      )}
    </svg>
  );
}

function TomeArt() {
  const ticks = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className="tome-art" viewBox="0 0 300 400" role="img" aria-label="Silver-bound tome">
      <rect width="300" height="400" fill="url(#mist)" />
      <ellipse cx="150" cy="372" rx="100" ry="12" fill="#6c7480" opacity=".22" />
      <rect x="44" y="38" width="216" height="318" rx="9" fill="url(#silverV)" stroke={ink} strokeWidth="2" />
      <rect x="44" y="38" width="30" height="318" rx="9" fill="#aeb6bd" stroke={ink} strokeWidth="2" />
      <path d="M60 54v286M66 54v286" stroke="#fff" strokeWidth="1.200" opacity=".7" />
      <rect x="86" y="58" width="158" height="278" rx="4" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="92" y="64" width="146" height="266" rx="3" fill="none" stroke={ink} strokeWidth="1" opacity=".7" />
      {[[86, 58], [214, 58], [86, 306], [214, 306]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y}h30v8h-22v22h-8Z`} fill="url(#silver)" stroke={ink} strokeWidth="1.400" transform={x > 150 ? `translate(${2 * x + 30} 0) scale(-1 1)` : undefined} />
      ))}
      <g transform="translate(165 197)">
        <circle r="62" fill="none" stroke={ink} strokeWidth="1.600" />
        <circle r="54" fill="none" stroke={ink} strokeWidth="1" opacity=".6" strokeDasharray="2 5" />
        {ticks.map((a) => <path key={a} d="M0 -62v-7" stroke={ink} strokeWidth="1.600" transform={`rotate(${a})`} />)}
        <path d="M0 -40 32 -28v26C32 22 18 38 0 46-18 38-32 22-32-2v-26Z" fill="url(#silver)" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        <path d="M0 -30 5 -22V6H-5v-28Z" fill={ink} />
        <path d="M-15 6h30M0 6v18" stroke={ink} strokeWidth="2.400" strokeLinecap="round" />
        <circle cy="-4" r="0.01" />
      </g>
      <circle cx="165" cy="136" r="5" fill="url(#moon)" stroke={ink} strokeWidth="1.400" />
      <rect x="248" y="170" width="16" height="56" rx="4" fill="url(#silver)" stroke={ink} strokeWidth="1.600" />
      <circle cx="256" cy="198" r="3" fill={ink} />
    </svg>
  );
}

function CitadelArt() {
  const towers = [
    { x: 20, w: 34, h: 150 }, { x: 66, w: 44, h: 250 }, { x: 122, w: 30, h: 190 },
    { x: 164, w: 54, h: 340 }, { x: 230, w: 36, h: 220 }, { x: 274, w: 28, h: 160 },
  ];
  return (
    <svg className="scene-art" viewBox="0 0 320 450" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Silver citadel above the mist">
      <rect width="320" height="450" fill="url(#mist)" />
      <circle cx="238" cy="70" r="30" fill="#fff" opacity=".8" />
      {towers.map((t) => {
        const top = 450 - t.h;
        return (
          <g key={t.x}>
            <rect x={t.x} y={top} width={t.w} height={t.h} fill="url(#silverV)" stroke={ink} strokeWidth="1.600" />
            <path d={`M${t.x - 5} ${top}L${t.x + t.w / 2} ${top - t.w * 1.100}L${t.x + t.w + 5} ${top}Z`} fill="url(#silver)" stroke={ink} strokeWidth="1.600" strokeLinejoin="round" />
            {Array.from({ length: Math.floor(t.h / 60) }, (_, i) => (
              <path key={i} d={`M${t.x + t.w / 2} ${top + 26 + i * 54}v14`} stroke={ink} strokeWidth="4" strokeLinecap="round" opacity=".55" />
            ))}
          </g>
        );
      })}
      <rect y="380" width="320" height="70" fill="#fff" opacity=".55" />
      <ellipse cx="80" cy="392" rx="130" ry="18" fill="#fff" opacity=".75" />
      <ellipse cx="260" cy="410" rx="120" ry="20" fill="#fff" opacity=".7" />
    </svg>
  );
}

function CityArt() {
  const tiers = Array.from({ length: 7 }, (_, i) => ({ y: 70 + i * 44, w: 80 + i * 28 }));
  return (
    <svg className="scene-art scale-photo" viewBox="0 0 320 420" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Tiered silver city">
      <rect width="320" height="420" fill="url(#mist)" />
      <path d="M0 420 120 120 160 40 220 140 320 420Z" fill="#b8bfc5" opacity=".55" />
      {tiers.map((t, i) => (
        <g key={t.y}>
          <rect x={160 - t.w / 2} y={t.y} width={t.w} height="40" fill="url(#silverV)" stroke={ink} strokeWidth="1.400" />
          {Array.from({ length: Math.floor(t.w / 12) }, (_, k) => (
            <rect key={k} x={160 - t.w / 2 + 3 + k * 12} y={t.y - 5} width="7" height="6" fill="url(#silver)" stroke={ink} strokeWidth="1" />
          ))}
          <path d={`M${160 - 10} ${t.y + 40}v-14a10 10 0 0 1 20 0v14`} fill={ink} opacity=".5" />
          {i === 0 && <path d="M160 22V70" stroke={ink} strokeWidth="2" />}
        </g>
      ))}
      <path d="M160 -2 168 22H152Z" fill="url(#silver)" stroke={ink} strokeWidth="1.400" transform="translate(0 6)" />
    </svg>
  );
}


type BgKind = 'signature' | 'stolen' | 'losses' | 'refund';

function ProofBg({ kind }: { kind: BgKind }) {
  return <div className="proof-bg" aria-hidden="true"><Art className="proof-bg-img" src={`images/bg-${kind}.webp`} alt="" fallback={<ProofIcon kind={kind} />} /></div>;
}

function ProofIcon({ kind }: { kind: BgKind }) {
  const f = { fill: 'url(#silver)', stroke: ink, strokeWidth: 2, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 120 120" className="proof-bg-img">
      {kind === 'signature' && (
        <g>
          <path d="M26 14h50l20 20v72H26Z" {...f} />
          <path d="M76 14v20h20" fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M38 52h38M38 64h28" stroke={ink} strokeWidth="2" strokeLinecap="round" opacity=".6" />
          <path d="M36 88c6-14 10 8 16-4s8 6 14-4 6 4 10 0" fill="none" stroke={ink} strokeWidth="2.200" strokeLinecap="round" />
          <path d="M20 70 38 62 52 76 64 58 82 72 100 60" fill="none" stroke="#a6434b" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 4" opacity=".75" />
        </g>
      )}
      {kind === 'stolen' && (
        <g>
          {[84, 68, 52].map((y) => (<g key={y}><ellipse cx="46" cy={y + 12} rx="30" ry="11" {...f} /><path d={`M16 ${y + 12}v-12`} stroke={ink} strokeWidth="2" /></g>))}
          <ellipse cx="46" cy="52" rx="30" ry="11" {...f} />
          <path d="M16 52v12M76 52v32" stroke={ink} strokeWidth="2" />
          <path d="M98 20v52M84 58l14 14 14-14" fill="none" stroke="#a6434b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".8" />
        </g>
      )}
      {kind === 'losses' && (
        <g>
          <path d="M12 104H112" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <rect x="22" y="70" width="26" height="34" {...f} />
          <rect x="62" y="22" width="26" height="82" {...f} />
          <path d="M14 70H100" stroke={ink} strokeWidth="1.400" strokeDasharray="4 4" />
          <path d="M100 52 100 28M92 36l8-8 8 8" fill="none" stroke="#a6434b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".8" />
        </g>
      )}
      {kind === 'refund' && (
        <g>
          <path d="M42 54V40a18 18 0 0 1 36 0v14" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <rect x="30" y="54" width="60" height="46" rx="7" {...f} />
          <circle cx="60" cy="74" r="6" fill={ink} />
          <path d="M60 78v10" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <circle cx="60" cy="62" r="54" fill="none" stroke="#a6434b" strokeWidth="2.600" opacity=".6" strokeDasharray="1 0" />
          <path d="M22 100 98 24" stroke="#a6434b" strokeWidth="2.600" opacity=".6" />
        </g>
      )}
    </svg>
  );
}

function MarketIcon({ kind }: { kind: 'coins' | 'growth' | 'vault' }) {
  const f = { fill: 'url(#silver)', stroke: ink, strokeWidth: 2, strokeLinejoin: 'round' as const };
  const fallback = (
    <svg className="market-icon" viewBox="0 0 80 80" aria-hidden="true">
      {kind === 'coins' && (
        <g>
          <ellipse cx="34" cy="62" rx="22" ry="8" {...f} /><path d="M12 62v-8M56 62v-8" stroke={ink} strokeWidth="2" />
          <ellipse cx="34" cy="54" rx="22" ry="8" {...f} /><path d="M12 54v-8M56 54v-8" stroke={ink} strokeWidth="2" />
          <ellipse cx="34" cy="46" rx="22" ry="8" {...f} />
          <ellipse cx="56" cy="30" rx="18" ry="7" {...f} /><path d="M38 30v-7M74 30v-7" stroke={ink} strokeWidth="2" />
          <ellipse cx="56" cy="23" rx="18" ry="7" {...f} />
        </g>
      )}
      {kind === 'growth' && (
        <g>
          <rect x="10" y="50" width="14" height="22" {...f} /><rect x="30" y="38" width="14" height="34" {...f} /><rect x="50" y="22" width="14" height="50" {...f} />
          <path d="M10 34 32 20 44 26 70 6M58 6h12v12" fill="none" stroke={ink} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'vault' && (
        <g>
          <path d="M40 6 66 16v22c0 16-11 28-26 36C25 66 14 54 14 38V16Z" {...f} />
          <circle cx="40" cy="38" r="13" fill="#e8ebed" stroke={ink} strokeWidth="2" />
          <path d="M40 31v14M33 38h14" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
  return <Art className="market-icon" src={`images/icon-market-${kind}.webp`} alt="" fallback={fallback} />;
}

function RoadMapArt() {
  return (
    <svg className="roadmap-map" viewBox="0 0 320 220" aria-hidden="true">
      <path d="M20 190C80 190 60 120 130 130S210 190 240 120 300 40 300 30" fill="none" stroke={ink} strokeWidth="2" strokeDasharray="3 8" strokeLinecap="round" />
      {[[20, 190], [130, 130], [240, 120], [300, 30]].map(([x, y]) => (
        <g key={`${x}${y}`}><circle cx={x} cy={y} r="9" fill="url(#silver)" stroke={ink} strokeWidth="2" /><circle cx={x} cy={y} r="3" fill={ink} /></g>
      ))}
      <path d="M296 30V8M296 8l20 6-20 6" fill="#c9cfd3" stroke={ink} strokeWidth="1.600" strokeLinejoin="round" />
    </svg>
  );
}

export default App;
