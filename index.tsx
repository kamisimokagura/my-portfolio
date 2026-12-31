import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Github, ChevronDown, Lock, Play, Pause, Check, RotateCcw } from 'lucide-react';
import {
  projects, KIND_LABEL, SCOPE_LABEL, aiTimeline, aiServices, aiPractices,
  type Project, type Kind, type Scope,
} from './data';

type ContactSubmitMessage = { type: 'success' | 'error'; text: string };

const X_URL = 'https://x.com/Kagura_AL_AI';
const GITHUB_URL = 'https://github.com/kamisimokagura';


// --- the catalogue's pages -------------------------------------------------
// each work has its own page at /work/{id} — shareable, bookmarkable.
// the page is a leaf laid over the catalogue: the list stays mounted
// beneath, so closing the leaf returns the reader to the exact place
// they were reading. navigation is plain history — back/forward just work.

const parseLeaf = (): string | null => {
  const m = window.location.pathname.match(/^\/work\/([\w-]+)\/?$/);
  return m ? m[1] : null;
};

const navigate = (to: string, leaf = false) => {
  window.history.pushState(leaf ? { leaf: true } : {}, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

const useLeafRoute = () => {
  const [leaf, setLeaf] = useState<string | null>(parseLeaf);
  useEffect(() => {
    const onPop = () => setLeaf(parseLeaf());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return leaf;
};

// plate order is the book's pagination
const PLATE_ORDER = [...projects].sort((a, b) => a.plate - b.plate);

// ---------------------------------------------------------------------------
// 深夜の開発図録 第三稿「役をそろえる」— shigure design spec v3
// the two 役 and the 分 share one axis; the large plate is pulled out of
// the text measure; motion is spent on the return journey, once.
// ---------------------------------------------------------------------------

const T = {
  bg: 'var(--color-bg)',
  panel: 'var(--color-panel)',
  panelSubtle: 'var(--color-panel-subtle)',
  media: 'var(--color-media)',
  line: 'var(--color-line)',
  lineSoft: 'var(--color-line-soft)',
  lineStrong: 'var(--color-line-strong)',
  edge: 'var(--catalogue-edge)',
  ink: 'var(--color-ink)',
  body: 'var(--color-body)',
  muted: 'var(--color-muted)',
  note: 'var(--catalogue-note)',
  inverse: 'var(--color-inverse)',
  accent: 'var(--color-accent)',
  accentHover: 'var(--color-accent-hover)',
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  error: 'var(--color-error)',
  scrim: 'var(--color-scrim)',
} as const;

const SPRING = { type: 'spring', stiffness: 320, damping: 30 } as const;

const XLogo = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

// Content is present, not performed: no entrance choreography. The component
// remains only so the document structure reads as it did; it renders a plain div.
const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string; y?: number }> = ({
  children, className,
}) => {
  return <div className={className}>{children}</div>;
};

const plateNo = (n: number) => `図版${String(n).padStart(2, '0')}`;

// --- Nav ---

const SECTIONS = [
  { id: 'intro', label: 'はじめに', short: 'はじめに' },
  { id: 'work', label: '実績', short: '実績' },
  { id: 'ai', label: 'AIとの歩み', short: 'AI' },
  { id: 'about', label: '私について', short: '紹介' },
  { id: 'contact', label: 'お問い合わせ', short: '連絡' },
];

const scrollToId = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};

const Nav = () => {
  const [active, setActive] = useState('intro');
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + window.innerHeight * 0.3;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.offsetTop <= y && el.offsetTop + el.offsetHeight > y) setActive(s.id);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className="fixed top-0 left-0 w-full z-50"
      style={{ background: 'color-mix(in srgb, var(--color-bg) 88%, transparent)', borderBottom: `1px solid ${T.lineSoft}`, minHeight: 'var(--nav-height)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
      aria-label="サイト内ナビゲーション"
    >
      <div className="catalogue-frame h-full"><div className="text-measure h-full min-h-[var(--nav-height)] flex justify-between items-center gap-x-4">
        <a href="#intro" onClick={scrollToId('intro')} className="text-2xl font-bold tracking-tight jp-display" style={{ color: T.ink }}>
          AL
        </a>
        <ul className="flex flex-wrap items-center justify-end gap-x-1 gap-y-0 md:gap-x-5">
          {SECTIONS.map((s) => {
            const isActive = active === s.id;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={scrollToId(s.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className="relative block px-1.5 md:px-2 py-2 text-[13px] md:text-sm font-medium whitespace-nowrap transition-colors"
                  style={{ color: isActive ? T.ink : T.muted, transitionDuration: 'var(--duration-fast)' }}
                >
                  <span className="hidden md:inline">{s.label}</span>
                  <span className="md:hidden">{s.short}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-[1px] h-[2px]"
                      style={{ background: T.accent }}
                      transition={SPRING}
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div></div>
    </nav>
  );
};

// --- Hero loop diagram ---------------------------------------------------
// The signature figure, third draft: the motion budget is spent on the
// return journey. Lines draw once, a dot travels plan→build→verify, the
// brackets close, the dot returns along the upper arc and goes forward
// again — then everything is still. No perpetual pulses.

const LoopDiagram = () => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [geo, setGeo] = useState<{ cx: number; cy: number; top: number; bottom: number; left: number; right: number }[] | null>(null);

  useEffect(() => {
    const measure = () => {
      const c = containerRef.current;
      if (!c) return;
      const cr = c.getBoundingClientRect();
      const boxes = nodeRefs.current.filter(Boolean).map((el) => {
        const b = el!.getBoundingClientRect();
        return {
          cx: b.left - cr.left + b.width / 2,
          cy: b.top - cr.top + b.height / 2,
          top: b.top - cr.top,
          bottom: b.bottom - cr.top,
          left: b.left - cr.left,
          right: b.right - cr.left,
        };
      });
      if (boxes.length === 4) {
        setGeo((prev) => {
          if (
            prev &&
            prev.length === 4 &&
            prev.every((p, i) => Math.abs(p.cx - boxes[i].cx) < 0.5 && Math.abs(p.top - boxes[i].top) < 0.5 && Math.abs(p.bottom - boxes[i].bottom) < 0.5)
          ) {
            return prev;
          }
          return boxes;
        });
      }
    };
    const raf = requestAnimationFrame(() => { measure(); setTimeout(measure, 350); setTimeout(measure, 1200); });
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', measure); };
  }, []);

  const steps = [
    { key: 'plan', label: '企画', note: '要件を決める', verify: false },
    { key: 'build', label: '実装', note: 'AIが分担する', verify: false },
    { key: 'verify', label: '検証', note: 'テストで確認', verify: true },
    { key: 'ship', label: '公開', note: '本番へ届ける', verify: false },
  ];

  return (
    <figure aria-label="開発工程の図" className="w-full" ref={ref}>
      <div className="border-t border-b py-8 md:py-10 relative" style={{ borderColor: T.line }}>
        {/* horizontal flow — desktop */}
        <div className="hidden md:block relative pt-12 pb-14" ref={containerRef}>
          {geo && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" aria-hidden="true">
              {/* forward route — faintly present before the draw, then drawn once */}
              {[0, 1, 2].map((i) => {
                const y = geo[i].cy;
                const x1 = geo[i].right + 6;
                const x2 = geo[i + 1].left - 6;
                return (
                  <g key={i}>
                    <line x1={x1} y1={y} x2={x2} y2={y} stroke={T.edge} strokeWidth="1.5" />
                    <path d={`M ${x2} ${y} l -9 -5 v 10 z`} fill={T.edge} />
                  </g>
                );
              })}
              {/* fix path: verify(2) back to build(1), arcing above — always visible,
                  lit blue only while the signal is on it */}
              {(() => {
                const sx = geo[2].cx, sy = geo[2].top - 2;
                const ex = geo[1].cx, ey = geo[1].top - 2;
                const peak = Math.min(sy, ey) - 44;
                const d = `M ${sx} ${sy} C ${sx} ${peak}, ${ex} ${peak}, ${ex} ${ey}`;
                return (
                  <>
                    <path d={d} fill="none" strokeWidth="1.5" stroke={T.edge} />
                    <path d={`M ${ex} ${ey + 2} l 7.5 -2 l -4.2 -7.5 z`} fill={T.edge} />
                  </>
                );
              })()}
              {/* ops path: ship(3) back to plan(0), arcing below — quiet, dashed */}
              {(() => {
                const sx = geo[3].cx, sy = geo[3].bottom + 2;
                const ex = geo[0].cx, ey = geo[0].bottom + 2;
                const trough = Math.max(sy, ey) + 42;
                const d = `M ${sx} ${sy} C ${sx} ${trough}, ${ex} ${trough}, ${ex} ${ey}`;
                return (
                  <>
                    <path d={d} fill="none" stroke={T.edge} strokeWidth="1.5" strokeDasharray="3 5" />
                    <path d={`M ${ex} ${ey - 2} l 7.5 2 l -4.2 7.5 z`} fill={T.edge} />
                  </>
                );
              })()}
              {/* the circulating signals — ambient, continuous, unperformed.
                  the forward loop carries the work plan→ship and home again;
                  the small loop carries the fix verify→build→verify. they do
                  not stop, because the loop does not stop */}
              {(() => {
                if (reduce) return null;
                const cy = geo[0].cy;
                const trough = Math.max(geo[3].bottom + 2, geo[0].bottom + 2) + 42;
                const peak = Math.min(geo[2].top, geo[1].top) - 44;
                const outer = [
                  `M ${geo[0].cx} ${cy}`,
                  `L ${geo[3].cx} ${cy}`,
                  `L ${geo[3].cx} ${geo[3].bottom + 2}`,
                  `C ${geo[3].cx} ${trough}, ${geo[0].cx} ${trough}, ${geo[0].cx} ${geo[0].bottom + 2}`,
                  `L ${geo[0].cx} ${cy}`,
                ].join(' ');
                const fix = [
                  `M ${geo[1].cx} ${cy}`,
                  `L ${geo[2].cx} ${cy}`,
                  `L ${geo[2].cx} ${geo[2].top - 2}`,
                  `C ${geo[2].cx} ${peak}, ${geo[1].cx} ${peak}, ${geo[1].cx} ${geo[1].top - 2}`,
                  `L ${geo[1].cx} ${cy}`,
                ].join(' ');
                return (
                  <>
                    <circle r="3" fill="var(--color-accent)" opacity="0.85" key={outer}>
                      <animateMotion dur="14s" repeatCount="indefinite" path={outer} />
                    </circle>
                    <circle r="2.4" fill="var(--color-accent)" opacity="0.65" key={fix}>
                      <animateMotion dur="8s" begin="-3s" repeatCount="indefinite" path={fix} />
                    </circle>
                  </>
                );
              })()}
            </svg>
          )}

          <ol className="grid grid-cols-4 gap-6 relative" aria-label="開発工程">
            {steps.map((s, i) => (
              <li key={s.key} className="relative text-center">
                <div
                  ref={(el) => { nodeRefs.current[i] = el; }}
                  className={`inline-block px-6 py-4 min-w-[120px] relative ${s.verify ? 'verify-bracket' : ''}`}
                >
                  <p className="text-xl font-bold jp-display" style={{ color: T.ink }}>{s.label}</p>
                  <p className="type-caption mt-1" style={{ color: T.note }}>{s.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* vertical flow — mobile: one continuous line of progress, verify bracketed */}
        <ol className="md:hidden space-y-0 relative" aria-label="開発工程">
          {/* the rail — a single line joining every dot */}
          <span
            aria-hidden="true"
            className="absolute w-px" style={{ background: T.edge, left: 11, top: 22, bottom: 22 }}
          />
          {steps.map((s) => (
            <li key={s.key} className="flex items-stretch gap-4 relative">
              <div className="flex flex-col items-center w-6 shrink-0" aria-hidden="true">
                <span
                  className="w-2 h-2 rounded-full mt-5 relative" style={{ background: s.verify ? T.accent : T.edge, boxShadow: `0 0 0 3px ${T.bg}` }}
                />
              </div>
              <div
                className={`flex-1 mb-2 px-4 py-3 ${s.verify ? 'verify-bracket' : ''}`}
              >
                <p className="text-base font-bold jp-display" style={{ color: T.ink }}>
                  {s.label}
                  <span className="type-caption font-normal ml-3" style={{ color: T.note }}>{s.note}</span>
                </p>
                {s.verify && (
                  <p
                    className="type-caption mt-1.5 flex items-center gap-1.5"
                    style={{ color: T.body }}
                  >
                    <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true" className="shrink-0">
                      <path d="M 12 10 C 12 3, 6 2, 3 2 M 6 0 L 2.5 2 6 4.5" fill="none" stroke={T.accent} strokeWidth="1.5" />
                    </svg>
                    問題があれば実装へ戻り、再検証する
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>

        {/* feedback path captions — always readable, never waited for */}
        <div className="mt-6 space-y-2">
          <p className="type-caption hidden md:flex items-center gap-2" style={{ color: T.body }}>
            <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true" className="shrink-0">
              <path d="M 28 5 H 6 M 10 1 L 6 5 l 4 4" fill="none" stroke={T.edge} strokeWidth="1.5" />
            </svg>
            問題があれば実装へ戻して修正し、もう一度検証する
          </p>
          <p className="type-caption flex items-center gap-2" style={{ color: T.note }}>
            <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true" className="shrink-0">
              <path d="M 28 5 H 6 M 10 1 L 6 5 l 4 4" fill="none" stroke={T.lineStrong} strokeWidth="1.5" strokeDasharray="3 2" />
            </svg>
            運用でわかったことを次の企画へ反映する
          </p>
        </div>
      </div>
    </figure>
  );
};

// --- Hero ----------------------------------------------------------------
// the night sky is his own photograph. the atmosphere carries the identity;
// the words stay at reading size. nothing here performs once — the sky
// drifts and the bright stars breathe, always.

const SKY_IMG = 'url("/images/nebula.webp")';

// hand-placed bright stars — sparse so they read as the sky's own
const TWINKLES: { left: string; top: string; size: number; dur: string; delay: string }[] = [
  { left: '12%', top: '18%', size: 5, dur: '4.6s', delay: '0s' },
  { left: '26%', top: '34%', size: 4, dur: '6.2s', delay: '1.3s' },
  { left: '38%', top: '12%', size: 6, dur: '5.4s', delay: '2.1s' },
  { left: '52%', top: '26%', size: 4, dur: '7s', delay: '0.6s' },
  { left: '64%', top: '10%', size: 5, dur: '5.8s', delay: '3s' },
  { left: '74%', top: '30%', size: 4, dur: '6.6s', delay: '1.8s' },
  { left: '86%', top: '16%', size: 6, dur: '4.9s', delay: '2.6s' },
  { left: '18%', top: '48%', size: 4, dur: '6.4s', delay: '0.9s' },
  { left: '46%', top: '44%', size: 5, dur: '5.2s', delay: '1.5s' },
  { left: '68%', top: '52%', size: 4, dur: '7.4s', delay: '0.2s' },
  { left: '90%', top: '44%', size: 5, dur: '6s', delay: '2.9s' },
  { left: '8%', top: '30%', size: 4, dur: '5.6s', delay: '1.1s' },
];

const Hero = () => (
  <section
    id="intro"
    className="w-full flex flex-col justify-end relative"
    style={{ paddingTop: 'calc(var(--nav-height) + 24px)', minHeight: 'clamp(480px, 68vh, 700px)' }}
  >
    <div className="hero-veil" aria-hidden="true" />
    <div className="catalogue-frame relative"><div className="text-measure">
      <div className="md:flex md:items-end md:justify-between md:gap-x-10 pb-7 md:pb-9">
        <div>
          <h1 className="type-caption font-medium" style={{ color: 'rgba(214,226,244,0.85)' }}>
            AL — AI駆動開発のエンジニア
          </h1>
          <p className="type-body mt-3" style={{ color: 'rgba(232,238,248,0.94)', maxWidth: '34em', textShadow: '0 1px 14px rgba(0,0,0,0.6)' }}>
            Webアプリや業務の自動化を、企画から運用まで担当します。複数のAIに役割を分けて、開発を進めています。
          </p>
        </div>
        <div className="mt-5 md:mt-0 flex flex-wrap items-center gap-x-5 gap-y-3 shrink-0">
          <a
            href="#work"
            onClick={scrollToId('work')}
            className="inline-flex items-center justify-center gap-2 px-5 text-sm font-medium rounded-[5px]"
            style={{ background: T.primary, color: T.inverse, minHeight: 44 }}
          >
            実績を見る <ChevronDown className="w-4 h-4" />
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium detail-link"
            style={{ color: 'rgba(232,238,248,0.94)', minHeight: 44 }}
          >
            <Github size={15} /> GitHub
          </a>
        </div>
      </div>
    </div></div>
  </section>
);

// --- Work ----------------------------------------------------------------

const KIND_ORDER: Kind[] = ['work', 'personal', 'oss', 'web', 'practice'];

type VideoRegistry = {
  allPaused: boolean;
  pauseAll: () => void;
  resumeAll: () => void;
  playingId: string | null;
  requestPlay: (id: string) => void;
  releasePlay: (id: string) => void;
  modalOpen: boolean;
  // per-id intentions survive filter remounts (spec §8.3.6)
  stoppedIds: ReadonlySet<string>;
  markStopped: (id: string) => void;
  clearStopped: (id: string) => void;
  autoConsumedIds: ReadonlySet<string>;
  consumeAuto: (id: string) => void;
};
const VideoControlContext = React.createContext<VideoRegistry>({
  allPaused: false, pauseAll: () => {}, resumeAll: () => {},
  playingId: null, requestPlay: () => {}, releasePlay: () => {}, modalOpen: false,
  stoppedIds: new Set(), markStopped: () => {}, clearStopped: () => {},
  autoConsumedIds: new Set(), consumeAuto: () => {},
});

// One media plate, two disciplines (spec §8.3):
//  - auto: the large plate alone may play itself, exactly once, when half
//    visible — then the poster returns and replay is the reader's choice
//  - manual: everything else waits for an explicit press
const PlateMedia: React.FC<{ project: Project; mode: 'auto' | 'manual'; eager?: boolean; hideCtrlOnSP?: boolean }> = ({ project, mode, eager, hideCtrlOnSP }) => {
  const registry = React.useContext(VideoControlContext);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [inView, setInView] = useState(false);
  // the one automatic journey: idle → playing → done. interrupted counts as done —
  // it is never re-performed, and the consumption is remembered across remounts
  const [autoState, setAutoState] = useState<'idle' | 'playing' | 'done'>(
    registry.autoConsumedIds.has(project.id) ? 'done' : 'idle',
  );
  const [ended, setEnded] = useState(false);

  const id = project.id;
  const isManualPlaying = registry.playingId === id;
  const userStopped = registry.stoppedIds.has(id);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !project.video) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) setInView(true);
        else if (entry.intersectionRatio < 0.2) setInView(false);
      },
      { threshold: [0, 0.2, 0.5, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [project.video]);

  const eligible =
    mode === 'auto' && !userStopped && !registry.allPaused && !reduceMotion && !registry.modalOpen;

  // begin the one automatic journey when the plate is half visible
  useEffect(() => {
    if (autoState === 'idle' && eligible && inView && !registry.playingId && !document.hidden) {
      setAutoState('playing');
      registry.consumeAuto(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoState, eligible, inView, registry.playingId]);

  // any interruption consumes the journey — scrolling away, a dialog opening,
  // or the reader choosing to play another work by hand
  useEffect(() => {
    if (autoState === 'playing' && (!inView || !eligible || document.hidden || (registry.playingId !== null && registry.playingId !== id))) {
      setAutoState('done');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoState, inView, eligible, registry.playingId]);

  const playing = isManualPlaying || autoState === 'playing';

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !project.video) return;
    if (playing) {
      setEnded(false);
      el.play().catch(() => {
        // playback refused — fall back to the poster and the explicit control,
        // and never honour a stale request that succeeds later
        if (autoState === 'playing') setAutoState('done');
        if (isManualPlaying) registry.releasePlay(id);
      });
    } else {
      el.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, project.video]);

  useEffect(() => {
    const onVis = () => {
      if (!document.hidden) return;
      // hiding the page ends every playback intent — nothing resumes on return
      if (isManualPlaying) registry.releasePlay(id);
      setAutoState((s) => (s === 'playing' ? 'done' : s));
      videoRef.current?.pause();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isManualPlaying]);

  // a manual playback pauses when it leaves the screen (spec §8.3.5)
  useEffect(() => {
    if (!inView && isManualPlaying) registry.releasePlay(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (playing) {
      registry.markStopped(id);
      if (autoState === 'playing') setAutoState('done');
      if (isManualPlaying) registry.releasePlay(id);
    } else {
      registry.clearStopped(id);
      registry.requestPlay(id);
    }
  };

  const onEnded = () => {
    setEnded(true);
    if (autoState === 'playing') setAutoState('done');
    if (isManualPlaying) registry.releasePlay(id);
  };

  const showPoster = !playing || ended;

  return (
    <div
      ref={wrapRef}
      className="overflow-hidden relative plate-media-frame"
      style={{ aspectRatio: '16 / 9', background: T.media, borderRadius: 'var(--plate-radius)', border: `1px solid ${T.lineSoft}` }}
    >
      {project.video ? (
        <>
          <video
            ref={videoRef}
            src={eager || playing ? project.video : undefined}
            poster={project.image}
            muted
            playsInline
            preload={eager || mode === 'auto' ? 'metadata' : 'none'}
            className="block w-full h-full object-contain"
            aria-label={`${project.title}の概念映像`}
            onEnded={onEnded}
          />
          {showPoster && project.image && (
            <img
              src={project.image}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{ background: T.media }}
            />
          )}
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? `${project.title}の映像を停止` : `${project.title}の概念映像を再生`}
            className={`absolute bottom-2 right-2 z-10 items-center justify-center gap-1.5 px-2.5 rounded text-xs font-medium border media-ctrl ${hideCtrlOnSP ? 'hidden md:inline-flex' : 'inline-flex'}`}
            style={{
              minHeight: 44, minWidth: 44,
              background: 'rgba(11,13,17,0.88)', borderColor: T.line, color: T.body,
              backdropFilter: 'blur(4px)',
            }}
          >
            {playing ? <Pause size={14} /> : ended ? <RotateCcw size={14} /> : <Play size={14} />}
            <span className="hidden sm:inline">{playing ? '停止' : ended ? 'もう一度' : '再生'}</span>
          </button>
        </>
      ) : project.image ? (
        <img src={project.image} alt="" loading="lazy" className="block w-full h-full object-contain" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="type-caption" style={{ color: T.muted }}>画像準備中</span>
        </div>
      )}
    </div>
  );
};

// biblio line — 図版番号・種別・年月・公開区分, the catalogue's voice
const Biblio: React.FC<{ project: Project; className?: string }> = ({ project, className }) => (
  <p className={`type-caption numeric flex flex-wrap gap-x-4 gap-y-0.5 ${className ?? ''}`} style={{ color: T.note }}>
    <span className="font-medium" style={{ color: T.body }}>{plateNo(project.plate)}</span>
    <span>{KIND_LABEL[project.kind].jp}</span>
    {project.period && <span>{project.period}</span>}
    {project.privateNote ? (
      <span className="inline-flex items-center gap-1"><Lock size={11} aria-hidden="true" /> 画面非公開</span>
    ) : project.links.length > 0 ? (
      <span>公開先あり</span>
    ) : null}
  </p>
);

const DetailLink: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-1 text-[15px] font-medium detail-link detail-open"
    style={{ color: T.accent, minHeight: 44 }}
  >
    詳細を見る <ArrowUpRight className="w-3.5 h-3.5 detail-arrow" />
  </button>
);

const ConceptNote: React.FC<{ className?: string }> = ({ className }) => (
  <figcaption className={`type-caption mt-2 ${className ?? ''}`} style={{ color: T.note }}>
    概念映像。実際の画面・データではありません。
  </figcaption>
);

// the note belongs to moving images only — a still image is not a concept video
const MediaNote: React.FC<{ project: Project; className?: string }> = ({ project, className }) =>
  project.video ? <ConceptNote className={className} /> : null;

// the large plate — 8 columns of moving image pulled out of the measure,
// 4 columns of evidence beside it (spec §7.2)
const LargePlate: React.FC<{ project: Project; onOpen: (p: Project) => void }> = ({ project, onOpen }) => (
  <article className="plate-hoverable lg:grid lg:grid-cols-12 lg:gap-x-6 lg:grid-rows-[auto_1fr]">
    <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:pt-4">
      <Biblio project={project} />
      <h3 className="type-plate-title mt-3">
        <span className="inline-block">社内向け 情報検索・</span>
        <span className="inline-block">意思決定支援アプリ</span>
      </h3>
    </div>
    <figure className="mt-5 lg:mt-0 lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:row-span-2 plate-media-pull">
      <PlateMedia project={project} mode="auto" eager />
      <MediaNote project={project} className="plate-caption-inset" />
    </figure>
    <div className="mt-5 lg:mt-0 lg:pt-3 lg:col-span-4 lg:col-start-9 lg:row-start-2 flex flex-col gap-4">
      <p className="type-body" style={{ color: T.body }}>{project.summary}</p>
      <dl>
        <dt className="type-caption font-medium mb-1" style={{ color: T.note }}>担当</dt>
        <dd className="text-[15px] leading-[1.7]" style={{ color: T.body }}>{project.role}</dd>
      </dl>
      {project.designQuestion && (
        <dl>
          <dt className="type-caption font-medium mb-1" style={{ color: T.note }}>設計上の問い</dt>
          <dd className="text-[15px] leading-[1.7] font-medium" style={{ color: T.ink }}>{project.designQuestion}</dd>
        </dl>
      )}
      <div className="mt-auto pt-2">
        <DetailLink onClick={() => onOpen(project)} />
      </div>
    </div>
  </article>
);

// the pair — media first so the two posters compare at rest (spec §7.3)
const PairPlate: React.FC<{ project: Project; onOpen: (p: Project) => void }> = ({ project, onOpen }) => (
  <article className="plate-hoverable">
    <figure>
      <PlateMedia project={project} mode="manual" />
      <MediaNote project={project} />
    </figure>
    <Biblio project={project} className="mt-4" />
    <h3 className="type-pair-title mt-2">{project.title}</h3>
    <p className="text-[15px] leading-[1.7] mt-3" style={{ color: T.body }}>{project.summary}</p>
    <dl className="mt-3">
      <dt className="type-caption font-medium mb-0.5" style={{ color: T.note }}>担当</dt>
      <dd className="text-[15px] leading-[1.7]" style={{ color: T.body }}>{project.role}</dd>
    </dl>
    <div className="mt-2">
      <DetailLink onClick={() => onOpen(project)} />
    </div>
  </article>
);

// the small plate — transparent, borderless, one voice among many (spec §7.4)
const SmallPlate: React.FC<{ project: Project; onOpen: (p: Project) => void }> = ({ project, onOpen }) => {
  const techs = project.stack.flatMap((g) => g.items);
  const shown = techs.slice(0, 3);
  const rest = techs.length - shown.length;

  return (
    <article className="plate-hoverable h-full flex flex-col">
      {/* SP: thumbnail left, biblio+title right; sm and up: stacked */}
      <div className="flex gap-4 md:block">
        <figure className="shrink-0 w-[clamp(88px,27.5vw,112px)] md:w-full">
          <PlateMedia project={project} mode="manual" hideCtrlOnSP />
          <MediaNote project={project} className="hidden md:block" />
        </figure>
        <div className="min-w-0">
          <Biblio project={project} className="md:mt-3" />
          <h3 className="type-card-title mt-1.5">{project.title}</h3>
        </div>
      </div>
      {project.video && (
        <p className="type-caption mt-2 md:hidden" style={{ color: T.note }}>
          概念映像。実際の画面・データではありません。
        </p>
      )}
      <p className="text-[15px] leading-[1.7] mt-3" style={{ color: T.body }}>{project.summary}</p>
      <p className="text-[15px] leading-[1.7] mt-2" style={{ color: T.body }}>
        <span className="type-caption font-medium" style={{ color: T.note }}>担当　</span>
        {project.role}
      </p>
      {techs.length > 0 && (
        <p className="type-caption mt-2" style={{ color: T.note }}>
          {shown.join('、')}
          {rest > 0 && <span style={{ color: T.muted }}>　ほか{rest}件</span>}
        </p>
      )}
      <div className="mt-auto pt-1">
        <DetailLink onClick={() => onOpen(project)} />
      </div>
    </article>
  );
};

// --- focus trap (unchanged machinery) ---

const useFocusTrap = (active: boolean, ref: React.RefObject<HTMLElement | null>, onClose: () => void) => {
  useEffect(() => {
    if (!active || !ref.current) return;
    const el = ref.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])')).filter(
        (n) => n.offsetParent !== null,
      );
    const first = focusables()[0];
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      const target = previouslyFocused;
      requestAnimationFrame(() => target?.focus?.());
    };
  }, [active, ref, onClose]);
};

// the case-study pipeline — present in full when the modal opens
const WorkflowPipeline: React.FC<{ steps: { label: string; note: string }[] }> = ({ steps }) => {
  return (
    <ol className="grid gap-3 md:gap-0 md:grid-flow-col md:auto-cols-fr">
      {steps.map((s, i) => (
        <li key={s.label} className="relative md:pr-4">
          <div
            className="rounded-[5px] border p-3.5 h-full"
            style={{ borderColor: T.line, background: T.panelSubtle }}
          >
            <p className="flex items-baseline gap-2">
              <span className="numeric text-sm font-bold" style={{ color: T.accent }}>{i + 1}</span>
              <span className="text-[15px] font-bold jp-display" style={{ color: T.ink }}>{s.label}</span>
            </p>
            <p className="type-caption mt-1.5 leading-[1.65]" style={{ color: T.body }}>{s.note}</p>
          </div>
          {i < steps.length - 1 && (
            <span
              className="hidden md:block absolute top-1/2 -right-1 w-3 -translate-y-1/2 z-10"
            >
              <svg width="12" height="10" viewBox="0 0 12 10"><path d="M0 5h8M5.5 1.5L9 5l-3.5 3.5" fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" /></svg>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
};

// detail media opens on its poster; playback is always an explicit act (spec §8.3.3)
const ModalMedia: React.FC<{ project: Project }> = ({ project }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const toggle = () => {
    const el = videoRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  return (
    <figure className="w-full" style={{ background: T.media }}>
      {/* the control anchors to the picture alone — the caption lives outside in normal flow */}
      <div className="relative">
        <video
          ref={videoRef}
          src={project.video}
          poster={project.image}
          muted
          loop
          playsInline
          preload="metadata"
          className="w-full aspect-video object-contain"
          aria-label={`${project.title}の概念映像`}
          onPause={() => setPlaying(false)}
          onPlay={() => setPlaying(true)}
        />
        {!playing && project.image && (
          <img src={project.image} alt="" aria-hidden="true" className="absolute inset-0 w-full aspect-video object-contain pointer-events-none" />
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? `${project.title}の映像を停止` : `${project.title}の概念映像を再生`}
          className="absolute bottom-3 right-3 z-10 inline-flex items-center justify-center gap-1.5 px-2.5 rounded text-xs font-medium border"
          style={{ minHeight: 44, minWidth: 44, background: 'rgba(11,13,17,0.88)', borderColor: T.line, color: T.body, backdropFilter: 'blur(4px)' }}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? '停止' : '再生'}
        </button>
      </div>
      <figcaption className="type-caption px-6 md:px-10 pt-2.5 pb-1" style={{ color: T.note }}>
        概念映像。実際の画面・データではありません。
      </figcaption>
    </figure>
  );
};

// the leaf — a page of the book. the overlay survives page-to-page navigation
// so the outgoing page can turn away while the incoming one turns in behind it.
const LeafBody: React.FC<{
  project: Project;
  titleId?: string;
  closeLeaf: () => void;
  openLeaf: (p: Project) => void;
}> = ({ project, titleId, closeLeaf, openLeaf }) => {
  const idx = PLATE_ORDER.findIndex((p) => p.id === project.id);
  const prevP = idx > 0 ? PLATE_ORDER[idx - 1] : null;
  const nextP = idx < PLATE_ORDER.length - 1 ? PLATE_ORDER[idx + 1] : null;
  return (
    <>
                <div className="px-4 md:px-8 lg:px-12 pt-7 md:pt-9 pb-10">
            {/* chapter opening */}
            <header className="max-w-3xl">
              <p className="type-caption numeric flex flex-wrap items-center gap-x-3 gap-y-0.5" style={{ color: T.note }}>
                <span className="font-medium" style={{ color: T.body }}>{plateNo(project.plate)}</span>
                <span>{KIND_LABEL[project.kind].jp}</span>
                <span>{project.period}</span>
                {project.privateNote && (
                  <span className="inline-flex items-center gap-1"><Lock size={11} aria-hidden="true" /> 画面非公開</span>
                )}
              </p>
              <h3
                id={titleId}
                className="jp-display font-bold leading-snug mt-4"
                style={{ fontSize: 'clamp(1.65rem, 4vw, 2.4rem)', color: T.ink, letterSpacing: '0.01em' }}
              >
                {project.title}
              </h3>
              <p className="mt-5 leading-[1.9]" style={{ color: T.body, fontSize: 'clamp(0.95rem, 1.4vw, 1.05rem)' }}>
                {project.summary}
              </p>
            </header>

            {/* the opening plate — the work's picture, wide as the page allows */}
            {(project.video || project.image) && (
              <div className="mt-8 md:mt-10 rounded-md overflow-hidden border" style={{ borderColor: T.lineSoft }}>
                {project.video ? (
                  <ModalMedia project={project} />
                ) : (
                  <figure className="w-full" style={{ background: T.media }}>
                    <img src={project.image} alt={`${project.title}の制作物`} className="w-full aspect-video object-contain" />
                  </figure>
                )}
              </div>
            )}

            {/* scope — what he carried */}
            <section
              className="mt-9 md:mt-11 py-5 px-5 rounded-r-[5px]"
              style={{ borderLeft: `3px solid ${T.accent}`, background: 'var(--color-accent-subtle)' }}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                <span className="text-sm font-bold" style={{ color: T.accent }}>担当範囲　{SCOPE_LABEL[project.scope].jp}</span>
                <span className="type-caption" style={{ color: T.body }}>{SCOPE_LABEL[project.scope].hint}</span>
              </div>
              <p className="text-[15px] leading-[1.8]" style={{ color: T.ink }}>{project.scopeNote}</p>
              <p className="type-caption mt-2" style={{ color: T.body }}>{project.role}</p>
            </section>

            {/* the question the work answers — before the mechanism that answers it */}
            {project.designQuestion && (
              <section className="mt-9 md:mt-11 max-w-3xl">
                <h4 className="text-sm font-bold mb-3" style={{ color: T.note }}>設計上の問い</h4>
                <p className="jp-display font-medium leading-relaxed" style={{ fontSize: 'clamp(1.05rem, 2vw, 1.3rem)', color: T.ink }}>
                  {project.designQuestion}
                </p>
              </section>
            )}

            {project.workflow && (
              <section className="mt-9 md:mt-11">
                <h4 className="text-sm font-bold mb-4" style={{ color: T.ink }}>仕組みとワークフロー</h4>
                <WorkflowPipeline steps={project.workflow} />
              </section>
            )}

            <section className="mt-9 md:mt-11 max-w-3xl">
              <h4 className="text-sm font-bold mb-3" style={{ color: T.ink }}>やったこと</h4>
              <ul className="space-y-3">
                {project.highlights.map((h) => (
                  <li key={h} className="flex gap-3 text-[15px] leading-[1.8]" style={{ color: T.body }}>
                    <span className="mt-[12px] shrink-0" style={{ background: T.accent, width: 10, height: 1.5 }} />
                    {h}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-9 md:mt-11">
              <h4 className="text-sm font-bold mb-4" style={{ color: T.ink }}>使った技術</h4>
              <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {project.stack.map((g) => (
                  <div key={g.label} className="pt-3 border-t" style={{ borderColor: T.lineSoft }}>
                    <dt className="type-caption mb-1.5" style={{ color: T.note }}>{g.label}</dt>
                    <dd className="text-[15px] leading-[1.8]" style={{ color: T.body }}>{g.items.join('、')}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <footer className="mt-10 flex flex-wrap items-center gap-4 pt-5 border-t" style={{ borderColor: T.lineSoft }}>
              {project.links.map((l) => (
                <a
                  key={l.href} href={l.href} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[15px] font-medium detail-link"
                  style={{ color: T.accent, minHeight: 44 }}
                >
                  {l.label} <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              ))}
              {project.privateNote && (
                <span className="inline-flex items-center gap-2 type-caption" style={{ color: T.note }}><Lock size={13} /> {project.privateNote}</span>
              )}
            </footer>

            {/* the next leaf invites the reading onward — colophon of the page */}
            <nav className="mt-12 md:mt-16 grid sm:grid-cols-2 gap-3" aria-label="ほかの図版">
              {prevP ? (
                <button
                  type="button"
                  onClick={() => openLeaf(prevP)}
                  className="text-left px-5 py-4 rounded-md border leaf-nav"
                  style={{ borderColor: T.lineSoft, background: 'rgba(255,255,255,0.02)' }}
                >
                  <span className="type-caption" style={{ color: T.note }}>‹ 前の図版 {plateNo(prevP.plate)}</span>
                  <span className="block mt-1.5 font-medium leading-snug" style={{ color: T.ink }}>{prevP.title}</span>
                </button>
              ) : <span />}
              {nextP ? (
                <button
                  type="button"
                  onClick={() => openLeaf(nextP)}
                  className="text-right px-5 py-4 rounded-md border leaf-nav sm:col-start-2"
                  style={{ borderColor: T.lineSoft, background: 'rgba(255,255,255,0.02)' }}
                >
                  <span className="type-caption" style={{ color: T.note }}>次の図版 {plateNo(nextP.plate)} ›</span>
                  <span className="block mt-1.5 font-medium leading-snug" style={{ color: T.ink }}>{nextP.title}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeLeaf}
                  className="text-right px-5 py-4 rounded-md border leaf-nav sm:col-start-2"
                  style={{ borderColor: T.lineSoft, background: 'rgba(255,255,255,0.02)' }}
                >
                  <span className="type-caption" style={{ color: T.note }}>最後の図版です</span>
                  <span className="block mt-1.5 font-medium leading-snug" style={{ color: T.ink }}>実績一覧にもどる →</span>
                </button>
              )}
            </nav>
          </div>
    </>
  );
};

const LeafOverlay: React.FC<{ project: Project }> = ({ project }) => {
  const panelRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [departing, setDeparting] = useState(false);

  // the catalogue behind the leaf becomes inert — focus and pointers stay on the page
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('nav, main, footer'));
    targets.forEach((t) => t.setAttribute('inert', ''));
    return () => targets.forEach((t) => t.removeAttribute('inert'));
  }, []);

  // the leaf scrolls internally; the catalogue's scroll is locked in place beneath
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // the leaf is titled after the work — shared links and tabs read correctly
  useEffect(() => {
    const prev = document.title;
    document.title = `${project.title} — AL`;
    return () => { document.title = prev; };
  }, [project]);

  // the turn direction is decided by the book's pagination, not the browser's.
  // state adjusted during render — stable across the ghost's re-renders
  const [nav, setNav] = useState<{ id: string; dir: 'fwd' | 'back'; ghost: Project | null }>({ id: project.id, dir: 'fwd', ghost: null });
  if (nav.id !== project.id) {
    const from = PLATE_ORDER.findIndex((p) => p.id === nav.id);
    const to = PLATE_ORDER.findIndex((p) => p.id === project.id);
    // the outgoing page is born in this very render — the element never leaves
    // the tree, so its composited layers stay warm and the reader's place is kept
    const oldProject = projects.find((p) => p.id === nav.id) ?? null;
    setNav({ id: project.id, dir: from >= 0 && to >= 0 && to < from ? 'back' : 'fwd', ghost: oldProject });
  }
  const dir = nav.dir;
  const ghost = nav.ghost;

  // the turned sheet leaves the tree once its flight is done
  useEffect(() => {
    if (!nav.ghost) return;
    const t = window.setTimeout(() => setNav((n) => ({ ...n, ghost: null })), 560);
    return () => window.clearTimeout(t);
  }, [nav.ghost]);

  // whether this leaf session opened from inside the site — captured at mount,
  // before page turns replace the history state
  const fromCatalogue = useRef(!!window.history.state?.leaf).current;
  const departingRef = useRef(false);

  // closing is a turn too — the page lifts off before the route changes
  const closeLeaf = useCallback(() => {
    if (departingRef.current) return;
    departingRef.current = true;
    setDeparting(true);
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      if (fromCatalogue) window.history.back();
      else navigate('/');
    }, rm ? 0 : 420);
  }, [fromCatalogue]);

  useFocusTrap(true, sceneRef as React.RefObject<HTMLElement>, closeLeaf);

  const openLeaf = (p: Project) => {
    // no third sheet — a turn in progress finishes first
    if (ghost) return;
    // turning pages replaces the entry — the leaf stays one step deep,
    // so closing always lands back on the catalogue
    window.history.replaceState({ leaf: true }, '', `/work/${p.id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  // perspective is the page's own width × 3 — measured once, never per frame
  const stageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const page = stage.querySelector<HTMLElement>('.leaf-page');
      const w = page ? page.clientWidth : stage.clientWidth;
      stage.style.setProperty('--distance', `${w * 3}px`);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // the endpaper — opening the book. a quiet sheet bears only the plate number,
  // and turning it reveals the finished page beneath
  const [endpaper, setEndpaper] = useState(true);
  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setTimeout(() => setEndpaper(false), rm ? 0 : 790);
    return () => window.clearTimeout(t);
  }, []);

  const turning = ghost !== null;
  const idxC = PLATE_ORDER.findIndex((p) => p.id === project.id);
  const prevC = idxC > 0 ? PLATE_ORDER[idxC - 1] : null;
  const nextC = idxC < PLATE_ORDER.length - 1 ? PLATE_ORDER[idxC + 1] : null;

  return (
    <div className="leaf-scene" ref={sceneRef as React.RefObject<HTMLDivElement>}>
      <div className="leaf-scrim" aria-hidden="true" onClick={closeLeaf} />
      {/* the book's furniture — running head and controls never turn with the paper */}
      <div className="leaf-chrome">
        <button
          type="button"
          onClick={closeLeaf}
          className="inline-flex items-center gap-1.5 text-sm font-medium detail-link"
          style={{ color: T.body, minHeight: 44 }}
        >
          <span aria-hidden="true">←</span> 実績にもどる
        </button>
        <p className="type-caption numeric hidden sm:block" style={{ color: T.note }}>
          {plateNo(project.plate)} — 全{PLATE_ORDER.length}図版
        </p>
        <div className="flex items-center gap-1">
          {prevC ? (
            <button
              type="button"
              onClick={() => openLeaf(prevC)}
              disabled={turning}
              aria-label={`前の図版、${prevC.title}`}
              className="inline-flex items-center justify-center rounded detail-link"
              style={{ color: T.body, minWidth: 44, minHeight: 44, fontSize: 18, opacity: turning ? 0.35 : 1 }}
            >
              ‹
            </button>
          ) : <span style={{ minWidth: 44 }} />}
          {nextC ? (
            <button
              type="button"
              onClick={() => openLeaf(nextC)}
              disabled={turning}
              aria-label={`次の図版、${nextC.title}`}
              className="inline-flex items-center justify-center rounded detail-link"
              style={{ color: T.body, minWidth: 44, minHeight: 44, fontSize: 18, opacity: turning ? 0.35 : 1 }}
            >
              ›
            </button>
          ) : <span style={{ minWidth: 44 }} />}
        </div>
      </div>
      <div className="leaf-stage" data-dir={dir === 'back' ? 'prev' : 'next'} ref={stageRef}>
        {/* key on the page: the same element turns away when superseded,
            so its composited layers stay warm and its scroll position is kept.
            the live page never moves — it is already there, waiting */}
        <article
          key={project.id}
          ref={panelRef as React.RefObject<HTMLElement>}
          role="dialog" aria-modal="true" aria-labelledby="leaf-title"
          className={`leaf-page${departing ? ' leaf-departing' : ''}`}
        >
          <LeafBody project={project} titleId="leaf-title" closeLeaf={closeLeaf} openLeaf={openLeaf} />
        </article>
        {ghost && (
          <article
            key={ghost.id}
            aria-hidden="true"
            className="leaf-page leaf-ghost"
          >
            <LeafBody project={ghost} closeLeaf={closeLeaf} openLeaf={openLeaf} />
          </article>
        )}
        {endpaper && !ghost && (
          <div aria-hidden="true" className="leaf-page leaf-endpaper">
            <span className="type-caption numeric" style={{ color: 'rgba(172,184,205,0.55)', fontSize: 15, letterSpacing: '0.3em' }}>
              {plateNo(project.plate)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Work section ----------------------------------------------------------
// the editorial sequence: one large plate, a complementary pair, then the
// small plates — but only while nothing is filtered out. a filtered list
// is a uniform search result (spec §7.5).

const FEATURED_ID = 'w-vote';
const PAIR_IDS = ['w-ai-news', 'p-yggdrasil'];

const Work: React.FC<{ leafOpen: boolean }> = ({ leafOpen }) => {
  const [kind, setKind] = useState<'all' | Kind>('all');
  const [scope, setScope] = useState<'all' | Scope>('all');
  const [visible, setVisible] = useState(9);
  const [allPaused, setAllPaused] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const openLeafPage = useCallback((p: Project) => navigate(`/work/${p.id}`, true), []);
  const [stoppedIds, setStoppedIds] = useState<ReadonlySet<string>>(new Set());
  const [autoConsumedIds, setAutoConsumedIds] = useState<ReadonlySet<string>>(new Set());
  const reduceMotion = useReducedMotion();

  useEffect(() => setVisible(9), [kind, scope]);

  // opening a leaf stills every plate behind it, and closing never resumes them
  useEffect(() => {
    if (leafOpen) setPlayingId(null);
  }, [leafOpen]);

  const registry = useMemo<VideoRegistry>(
    () => ({
      allPaused,
      pauseAll: () => { setAllPaused(true); setPlayingId(null); },
      resumeAll: () => setAllPaused(false),
      playingId,
      requestPlay: (id) => setPlayingId(id),
      releasePlay: (id) => setPlayingId((cur) => (cur === id ? null : cur)),
      modalOpen: leafOpen,
      stoppedIds,
      markStopped: (id) => setStoppedIds((s) => new Set(s).add(id)),
      clearStopped: (id) => setStoppedIds((s) => { const n = new Set(s); n.delete(id); return n; }),
      autoConsumedIds,
      consumeAuto: (id) => setAutoConsumedIds((s) => new Set(s).add(id)),
    }),
    [allPaused, playingId, leafOpen, stoppedIds, autoConsumedIds],
  );

  const filtered = useMemo(
    () => projects.filter((p) => (kind === 'all' || p.kind === kind) && (scope === 'all' || p.scope === scope)),
    [kind, scope],
  );
  // catalogue order is the fixed plate order, not the data file order
  const ordered = useMemo(() => [...filtered].sort((a, b) => a.plate - b.plate), [filtered]);
  const featuredCandidate = ordered.find((p) => p.id === FEATURED_ID);
  const pairCandidates = PAIR_IDS.map((id) => ordered.find((p) => p.id === id)).filter(Boolean) as Project[];
  // the editorial sequence exists only while every selected work does —
  // otherwise the same array is shown in the same small voice, no substitutes
  const editorial = kind === 'all' && scope === 'all' && Boolean(featuredCandidate) && pairCandidates.length === 2;
  const featured = editorial ? featuredCandidate : undefined;
  const pair = editorial ? pairCandidates : [];
  // editorial first page: 1 large + 2 pair + 6 small = 9; more pages flow on
  const smallAll = useMemo(
    () => ordered.filter((p) => p.id !== FEATURED_ID && !PAIR_IDS.includes(p.id)),
    [ordered],
  );
  const smallVisible = editorial
    ? smallAll.slice(0, Math.max(0, visible - 3))
    : ordered.slice(0, visible);
  const totalShown = editorial
    ? 1 + pair.length + smallVisible.length
    : smallVisible.length;

  const scopesInUse = useMemo(() => Array.from(new Set(projects.map((p) => p.scope))) as Scope[], []);
  const count = (k: Kind) => projects.filter((p) => p.kind === k).length;
  const videoCount = useMemo(() => projects.filter((p) => Boolean(p.video)).length, []);
  const filtering = kind !== 'all' || scope !== 'all';

  const disclosureRef = useRef<HTMLButtonElement>(null);

  const resetFilters = () => {
    setKind('all');
    setScope('all');
    // return the reader to a visible filter control — the disclosure below PC,
    // the first choice otherwise (spec §7.4.6)
    requestAnimationFrame(() => {
      const disclosure = disclosureRef.current;
      if (disclosure && disclosure.offsetParent !== null) {
        disclosure.focus();
      } else {
        document.querySelector<HTMLElement>('#filter-panel .filter-choice')?.focus();
      }
    });
  };

  const filterGroups = (
    <>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="type-caption font-medium inline-block w-[6em] shrink-0" style={{ color: T.note }}>種類</span>
        <div className="flex flex-wrap" role="group" aria-label="種類で絞り込む">
          {(['all', ...KIND_ORDER] as const).map((k) => {
            const selected = kind === k;
            return (
              <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={selected} className="filter-choice">
                {selected && <Check size={13} aria-hidden="true" />}
                {k === 'all' ? `すべて ${projects.length}` : `${KIND_LABEL[k].jp} ${count(k)}`}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2 mt-1">
        <span className="type-caption font-medium inline-block w-[6em] shrink-0" style={{ color: T.note }}>担当範囲</span>
        <div className="flex flex-wrap" role="group" aria-label="担当範囲で絞り込む">
          <button type="button" onClick={() => setScope('all')} aria-pressed={scope === 'all'} className="filter-choice">
            {scope === 'all' && <Check size={13} aria-hidden="true" />}
            すべて
          </button>
          {scopesInUse.map((s) => {
            const selected = scope === s;
            return (
              <button key={s} type="button" onClick={() => setScope(s)} aria-pressed={selected} title={SCOPE_LABEL[s].hint} className="filter-choice">
                {selected && <Check size={13} aria-hidden="true" />}
                {SCOPE_LABEL[s].jp}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  return (
    <VideoControlContext.Provider value={registry}>
      <section id="work" className="w-full scroll-mt-20 pt-8 md:pt-12 lg:pt-16 pb-8 md:pb-10 lg:pb-12" style={{ background: 'rgba(11,13,17,0.78)' }}>
        <div className="catalogue-frame">
          <div className="text-measure">
            <Reveal className="mb-6">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="type-section">実績</h2>
                <span className="text-base numeric" style={{ color: T.note }}>
                  {projects.length}件　うち映像{videoCount}件
                </span>
                {/* PC: the stop control shares the heading row — no dedicated line (review3) */}
                {(reduceMotion ? playingId !== null : true) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (playingId !== null || !allPaused) registry.pauseAll();
                      else registry.resumeAll();
                    }}
                    className="hidden lg:inline-flex ml-auto items-center gap-2 text-sm font-medium detail-link self-center"
                    style={{ color: T.body, minHeight: 44 }}
                    aria-pressed={allPaused}
                  >
                    {playingId !== null || !allPaused ? <Pause size={14} /> : <Play size={14} />}
                    {playingId !== null || !allPaused ? '動画をすべて停止' : '自動再生を許可'}
                  </button>
                )}
              </div>
              <p className="type-caption mt-2 max-w-2xl" style={{ color: T.note }}>
                業務は匿名で掲載。映像はすべてイメージです。
              </p>
            </Reveal>

            {/* controls — text and underline on PC, folded into one disclosure on SP */}
            <Reveal delay={0.05} className="mb-5">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <button
                  type="button"
                  ref={disclosureRef}
                  className="lg:hidden inline-flex items-center gap-2 text-[15px] font-medium"
                  style={{ color: T.ink, minHeight: 44 }}
                  aria-expanded={filterOpen}
                  aria-controls="filter-panel"
                  onClick={() => setFilterOpen((v) => !v)}
                >
                  {filterOpen ? '絞り込みを閉じる' : '絞り込みを開く'}
                  <ChevronDown className="w-4 h-4" style={{ transform: filterOpen ? 'rotate(180deg)' : 'none', transition: 'transform 180ms' }} />
                </button>
                <span className="hidden lg:block" />
                {/* two separate facts: the autoplay ban and the playing manual video.
                    while anything plays by hand this control always stops it first;
                    the ban never lifts itself, and reduced motion never shows the grant */}
                {(reduceMotion ? playingId !== null : true) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (playingId !== null || !allPaused) registry.pauseAll();
                      else registry.resumeAll();
                    }}
                    className="lg:hidden inline-flex items-center gap-2 text-sm font-medium detail-link"
                    style={{ color: T.body, minHeight: 44 }}
                    aria-pressed={allPaused}
                  >
                    {playingId !== null || !allPaused ? <Pause size={14} /> : <Play size={14} />}
                    {playingId !== null || !allPaused ? '動画をすべて停止' : '自動再生を許可'}
                  </button>
                )}
              </div>
              <div id="filter-panel" className={filterOpen ? 'mt-2' : 'mt-2 hidden lg:block'}>
                {filterGroups}
              </div>
              {/* active conditions stay visible even with the panel closed (spec §7.4) */}
              {filtering && (
                <p className="type-caption mt-2 flex flex-wrap items-center gap-x-4" style={{ color: T.note }}>
                  <span>
                    抽出中：{kind !== 'all' && <>種類　{KIND_LABEL[kind as Kind].jp}</>}
                    {kind !== 'all' && scope !== 'all' && '　/　'}
                    {scope !== 'all' && <>担当範囲　{SCOPE_LABEL[scope as Scope].jp}</>}
                  </span>
                  <button type="button" onClick={resetFilters} className="detail-link font-medium" style={{ color: T.accent, minHeight: 44 }}>
                    条件を解除
                  </button>
                </p>
              )}
              <p aria-live="polite" className="type-caption mt-3" style={{ color: T.note }}>
                {filtering
                  ? `${ordered.length}件一致　うち${totalShown}件を表示`
                  : `${projects.length}件中${totalShown}件を表示`}
              </p>
            </Reveal>
          </div>

          {ordered.length === 0 ? (
            <div className="text-measure py-16 space-y-4">
              <p className="type-body" style={{ color: T.muted }}>
                この条件の作品はありません。上の「条件を解除」で全件に戻れます。
              </p>
            </div>
          ) : editorial && featured ? (
            <>
              {/* one large plate */}
              <div className="text-measure">
                <LargePlate project={featured} onOpen={openLeafPage} />
              </div>

              {/* the complementary pair */}
              {pair.length > 0 && (
                <div className="text-measure">
                <ul
                  className="grid gap-x-6 gap-y-10 md:grid-cols-2 list-none p-0"
                  style={{ marginTop: 'var(--catalogue-break)' }}
                >
                  {pair.map((p) => (
                    <li key={p.id}>
                      <PairPlate project={p} onOpen={openLeafPage} />
                    </li>
                  ))}
                </ul>
                </div>
              )}

              {/* the small plates — the rows continue across pages */}
              {smallVisible.length > 0 && (
                <div className="text-measure">
                <ul
                  className="grid gap-x-6 gap-y-10 md:gap-y-12 sm:grid-cols-2 lg:grid-cols-3 list-none p-0"
                  style={{ marginTop: 'var(--catalogue-break)' }}
                >
                  {smallVisible.map((p) => (
                    <li key={p.id}>
                      <SmallPlate project={p} onOpen={openLeafPage} />
                    </li>
                  ))}
                </ul>
                </div>
              )}
            </>
          ) : (
            /* filtered — every work in the same small voice */
            <div className="text-measure">
            <ul className="grid gap-x-6 gap-y-10 md:gap-y-12 sm:grid-cols-2 lg:grid-cols-3 list-none p-0">
              {smallVisible.map((p) => (
                <li key={p.id}>
                  <SmallPlate project={p} onOpen={openLeafPage} />
                </li>
              ))}
            </ul>
            </div>
          )}

          {ordered.length > totalShown && (
            <div className="text-measure flex justify-center">
              <button
                type="button"
                onClick={() => {
                  const before = totalShown;
                  setVisible((v) => v + 9);
                  // hand the reader the first newly revealed entry — this control may disappear
                  requestAnimationFrame(() => {
                    const buttons = document.querySelectorAll('#work article button.detail-open');
                    const target = buttons[before] as HTMLElement | undefined;
                    if (target) {
                      target.focus({ preventScroll: true });
                      target.scrollIntoView({ block: 'nearest' });
                    }
                  });
                }}
                className="mt-12 inline-flex items-center gap-2 px-6 rounded-[5px] border text-sm font-medium transition-colors hover:border-[var(--color-line-strong)]"
                style={{ minHeight: 48, borderColor: T.edge, color: T.ink, background: 'transparent', transitionDuration: 'var(--duration-fast)' }}
              >
                もっと見る（残り {ordered.length - totalShown} 件）
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>
    </VideoControlContext.Provider>
  );
};

// --- AI ---

const AISection = () => (
  <section id="ai" className="scroll-mt-20 relative pt-8 md:pt-10 lg:pt-14 pb-8 md:pb-10 lg:pb-12" style={{ background: 'rgba(19,23,30,0.74)', borderTop: `1px solid ${T.lineSoft}` }}>
    <div className="catalogue-frame"><div className="text-measure">
      <Reveal>
        <header className="mb-12 max-w-3xl">
          <h2 className="type-section">AIとの歩み</h2>
          <p className="type-body mt-4" style={{ color: T.body }}>
            答えの精度がまだ低かった頃から、生成AIを仕事に取り入れてきました。
            いまは毎日、複数のAIに役割を分けて開発しています。
            新しいモデルやツールが出たら、できるだけその日のうちに公式の情報を読んで試し、社内にも共有しています。
          </p>
          <p className="type-caption mt-4" style={{ color: T.note }}>
            生成AIの利用は約3年。10以上のAIサービスを使い分け、AIの動作を確認する自作のフックは75以上。
          </p>
        </header>
      </Reveal>

      {/* how the work is walked — the method is the opening of the journey,
          documented here rather than shouted at the door */}
      <div className="mb-12 md:mb-14">
        <h3 className="text-xl font-medium jp-display mb-5" style={{ color: T.ink }}>開発の進め方</h3>
        <div className="max-w-2xl">
          <p className="text-lg md:text-xl font-medium jp-display leading-relaxed" style={{ color: T.ink }}>
            作る役と、確かめる役を、分ける。
          </p>
          <p className="type-body mt-4" style={{ color: T.body }}>
            実装はAIが分担し、最後に判断するのは私です。AIの完了報告を実行記録と照らし合わせ、必要なら実装に戻します。
          </p>
        </div>
        <div className="mt-8 md:mt-9">
          <LoopDiagram />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10">
        <div className="lg:col-span-5">
          <Reveal>
            <h3 className="text-xl font-medium mb-7 jp-display" style={{ color: T.ink }}>これまで</h3>
            <ol className="relative border-l pl-6 space-y-6" style={{ borderColor: T.line }}>
              {aiTimeline.map((t, i) => {
                const latest = i === aiTimeline.length - 1;
                return (
                  <li
                    key={t.when + t.text} className="relative"
                  >
                    <span
                      className="absolute rounded-full"
                      style={{
                        left: -6 - 20 - 1,
                        marginLeft: -14,
                        top: 7,
                        width: 8,
                        height: 8,
                        background: latest ? T.accent : T.panel,
                        border: `2px solid ${latest ? T.accent : T.lineStrong}`,
                      }}
                    />
                    <div className="md:grid md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-4 md:items-baseline">
                      <p className="text-sm font-medium numeric" style={{ color: latest ? T.accent : T.note }}>{t.when}</p>
                      <p className="mt-1 md:mt-0 text-base leading-[1.7]" style={{ color: T.body }}>{t.text}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Reveal>
        </div>

        <div className="lg:col-span-7 space-y-12">
          <div>
            <Reveal><h3 className="text-xl font-medium mb-6 jp-display" style={{ color: T.ink }}>AIとの働き方</h3></Reveal>
            <div className="space-y-7">
              {aiPractices.map((p, i) => {
                // the cross-checking practice is where AL's own judgment is visible —
                // give it air and a stronger first line (spec §9.1)
                const isJudgment = p.title.includes('確かめる');
                return (
                  <Reveal key={p.title} delay={i * 0.12}>
                    <div
                      className={i > 0 ? 'pt-7 border-t' : ''}
                      style={{ borderColor: T.lineSoft, paddingBlock: isJudgment ? '24px' : undefined, marginBlock: isJudgment ? '-12px' : undefined }}
                    >
                      <h4 className="text-xl font-medium mb-2 jp-display" style={{ color: T.ink }}>{p.title}</h4>
                      <p className="text-[15px] leading-[1.8] max-w-2xl" style={{ color: T.body }}>
                        {isJudgment ? (
                          <>
                            <span className="block text-base font-medium mb-1" style={{ color: T.ink }}>
                              AIが実際には実行していない作業を「完了」と報告したことがありました。
                            </span>
                            それ以来、報告を実行記録と照らし合わせる仕組みを毎日使っています。
                          </>
                        ) : (
                          p.text
                        )}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>

          <div>
            <Reveal><h3 className="text-xl font-medium mb-4 jp-display" style={{ color: T.ink }}>使い分けているAI</h3></Reveal>
            <ul>
              {aiServices.map((s) => (
                <li
                  key={s.name}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3 border-b"
                  style={{ borderColor: T.lineSoft }}
                >
                  <span className="text-base font-medium" style={{ color: T.ink }}>{s.name}</span>
                  <span className="type-caption" style={{ color: T.note }}>{s.note}</span>
                </li>
              ))}
            </ul>
          </div>

          <Reveal>
            <a
              href={X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 rounded-lg border p-5 transition-colors hover:border-[var(--color-line-strong)]"
              style={{ borderColor: T.line, background: T.bg, transitionDuration: 'var(--duration-fast)' }}
            >
              <span className="flex items-center gap-4">
                <span className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0" style={{ borderColor: T.lineStrong, color: T.ink, background: T.panel }}>
                  <XLogo />
                </span>
                <span>
                  <span className="block text-[15px] font-medium" style={{ color: T.ink }}>@Kagura_AL_AI</span>
                  <span className="type-caption block mt-0.5" style={{ color: T.note }}>個人開発の記録、AIやAIサービスを実際に使った感想と、その本質を発信しています</span>
                </span>
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0" style={{ color: T.accent }} />
            </a>
          </Reveal>
        </div>
      </div>
    </div>
    </div>
  </section>
);

// --- About ---

const SKILL_GROUPS: [string, string][] = [
  ['開発言語', 'TypeScript、JavaScript'],
  ['Web開発', 'Next.js、React、Node.js'],
  ['データ・基盤', 'Supabase、Vercel、Upstash Redis、Google APIs、WordPress'],
  ['テスト', 'Vitest、Playwright'],
  ['AI開発', 'Claude Code、Codex、MCP、Gemini Live API'],
  ['制作', 'Figma、Canva、Premiere Pro'],
];

const About = () => (
  <section id="about" className="scroll-mt-20 pt-8 md:pt-10 lg:pt-14 pb-8 md:pb-10 lg:pb-12" style={{ background: 'rgba(11,13,17,0.78)' }}>
    <div className="catalogue-frame"><div className="text-measure grid grid-cols-1 lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5">
        <Reveal><h2 className="type-section mb-9">私について</h2></Reveal>
        <Reveal delay={0.1}>
          <dl className="space-y-4 border-t pt-7" style={{ borderColor: T.line }}>
            {[
              ['名前', 'AL'],
              ['年齢', '22'],
              ['職業', 'AI駆動開発のエンジニア\u2060（業務委託）'],
              ['拠点', 'Tokyo, Japan'],
              ['言語', '日本語・英語（英検準1級）'],
              ['趣味', 'FPS、スポーツ観戦、映画、アウトドア'],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5rem_1fr] gap-2 items-baseline">
                <dt className="type-caption font-medium" style={{ color: T.note }}>{k}</dt>
                <dd className="text-[15px]" style={{ color: T.ink }}>{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal delay={0.15}>
          <h3 className="text-base font-bold mt-10 mb-4" style={{ color: T.ink }}>スキル</h3>
          <dl className="space-y-3">
            {SKILL_GROUPS.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-2 items-baseline">
                <dt className="type-caption font-medium" style={{ color: T.note }}>{k}</dt>
                <dd className="text-[15px]" style={{ color: T.ink }}>{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      <div className="lg:col-span-7 lg:pt-24">
        <div className="space-y-10">
          <Reveal delay={0.1}>
            <div className="space-y-4">
              <h3 className="text-base font-bold pb-2 border-b" style={{ color: T.ink, borderColor: T.line }}>日本語</h3>
              <p className="type-body leading-[1.9]" style={{ color: T.body, maxWidth: '40em' }}>
                AI×エンジニアのオンラインスクールで学び、Web制作の仕事から始めました。いまはWebサービス運営会社に業務委託のAIエンジニアとして所属しています。社内で使うWebアプリや業務を自動化する仕組みを作り、組織への生成AI活用の導入も進めています。AIに任せた部分が本当に正しいかを確かめる仕組みづくりを大切にしています。
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.2}>
            <div className="space-y-4">
              <h3 className="text-base font-bold pb-2 border-b" style={{ color: T.ink, borderColor: T.line }}>English</h3>
              <p className="type-body leading-[1.9] text-[15px]" style={{ color: T.note, maxWidth: '42em' }}>
                I learned at an AI-and-engineering online school and started out in web production. Today I work as a contract AI engineer at a company that runs web services, building internal web apps and automation systems and helping the organization adopt generative AI. I care most about checking that what the AI says it did is what it actually did.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
    </div>
  </section>
);

// --- Contact ---

const Contact = () => {
  const endpoint = import.meta.env.VITE_FORMSPREE_ENDPOINT?.trim();
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<ContactSubmitMessage | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!endpoint) {
      setMsg({ type: 'error', text: '現在フォームをご利用いただけません。' });
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();
    setSending(true);
    setMsg(null);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message, _subject: `Portfolio contact from ${name || 'Website visitor'}` }),
      });
      if (!res.ok) throw new Error('send failed');
      form.reset();
      setMsg({ type: 'success', text: 'メッセージを送信しました。折り返しご連絡します。' });
    } catch {
      setMsg({ type: 'error', text: '送信できませんでした。入力内容を確認して、もう一度お試しください。' });
    } finally {
      setSending(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    minHeight: 48,
    padding: '12px 14px',
    border: `1px solid ${T.edge}`,
    borderRadius: 5,
    background: T.panelSubtle,
    color: T.ink,
    font: 'inherit',
    fontSize: 16,
    lineHeight: 1.5,
  };

  return (
    <section id="contact" className="scroll-mt-20 relative pt-8 md:pt-10 lg:pt-14 pb-16 md:pb-20 lg:pb-24" style={{ borderTop: `1px solid ${T.lineSoft}` }}>
      <div className="hero-veil" aria-hidden="true" />
      <div className="catalogue-frame relative"><div className="text-measure">
      <div className="mx-auto" style={{ maxWidth: 720 }}>
        <Reveal>
          <div className="mb-10">
            <h2 className="type-section">お問い合わせ</h2>
            <p className="type-body mt-4" style={{ color: T.body }}>
              採用・面談のご連絡、Webアプリ開発や業務自動化のご相談など、お気軽にご連絡ください。
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <form className="w-full space-y-6" onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium mb-2" style={{ color: T.ink }}>
                  お名前<span className="type-caption ml-1.5" style={{ color: T.muted }}>（必須）</span>
                </label>
                <input type="text" id="name" name="name" required style={fieldStyle} placeholder="山田 太郎" />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-2" style={{ color: T.ink }}>
                  メールアドレス<span className="type-caption ml-1.5" style={{ color: T.muted }}>（必須）</span>
                </label>
                <input type="email" id="email" name="email" required style={fieldStyle} placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-medium mb-2" style={{ color: T.ink }}>
                お問い合わせ内容<span className="type-caption ml-1.5" style={{ color: T.muted }}>（必須）</span>
              </label>
              <textarea id="message" name="message" required rows={6} style={{ ...fieldStyle, minHeight: 160, resize: 'vertical' }} placeholder="ご用件をお聞かせください" />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center px-7 rounded-[5px] text-base font-medium disabled:cursor-not-allowed"
                style={{
                  minHeight: 48,
                  background: sending ? 'var(--color-disabled-bg)' : T.primary,
                  color: sending ? 'var(--color-disabled-text)' : T.inverse,
                }}
              >
                {sending ? '送信しています…' : 'メッセージを送信'}
              </button>
              <button type="reset" className="text-sm font-medium px-2 py-2" style={{ color: T.muted, minHeight: 44 }}>
                入力をクリア
              </button>
            </div>
            {msg && (
              <p
                aria-live="polite" className="text-[15px] font-medium flex items-center gap-2"
                style={{ color: msg.type === 'success' ? T.success : T.error }}
              >
                {msg.type === 'success' && <Check size={16} />}
                {msg.text}
              </p>
            )}
          </form>
        </Reveal>

        <div className="flex items-center gap-5 mt-14 pt-8 border-t" style={{ borderColor: T.lineSoft }}>
          {[
            { icon: <XLogo size={15} />, href: X_URL, label: 'X（@Kagura_AL_AI）' },
            { icon: <Github size={15} />, href: GITHUB_URL, label: 'GitHub' },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={l.label}
              className="flex items-center justify-center rounded-full border transition-colors hover:border-[var(--color-ink)]"
              style={{ width: 44, height: 44, borderColor: T.lineStrong, color: T.body, background: 'transparent', transitionDuration: 'var(--duration-fast)' }}
            >
              {l.icon}
            </a>
          ))}
          <p className="ml-auto type-caption" style={{ color: T.muted }}>&copy; {new Date().getFullYear()} AL Portfolio</p>
        </div>
      </div>
      </div>
      </div>
    </section>
  );
};

const App = () => {
  const leafId = useLeafRoute();
  const leafProject = leafId ? projects.find((p) => p.id === leafId) ?? null : null;

  // an unknown page address folds back to the catalogue
  useEffect(() => {
    if (leafId && !leafProject) navigate('/');
  }, [leafId, leafProject]);

  return (
  <div className="min-h-screen" style={{ color: T.body }}>
    {/* the sky is the ground of the whole site — fixed, always present,
        breathing through every translucent section */}
    <div className="site-sky" aria-hidden="true">
      <div className="hero-sky-img" style={{ ['--sky-img' as string]: SKY_IMG }} />
      {TWINKLES.map((s, i) => (
        <span
          key={i}
          className="star-twinkle"
          style={{
            left: s.left, top: s.top, width: s.size, height: s.size,
            ['--tw-dur' as string]: s.dur, ['--tw-delay' as string]: s.delay,
          }}
        />
      ))}
    </div>
    <Nav />
    <main>
      <Hero />
      <Work leafOpen={leafProject !== null} />
      <AISection />
      <About />
      <Contact />
    </main>
    {leafProject && createPortal(<LeafOverlay project={leafProject} />, document.body)}
  </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
