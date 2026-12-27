import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence, useReducedMotion, useInView, animate } from 'framer-motion';
import { ArrowUpRight, Github, ChevronDown, X as Close, Lock, Play, Pause, Check } from 'lucide-react';
import {
  projects, KIND_LABEL, SCOPE_LABEL, aiStats, aiTimeline, aiServices, aiPractices,
  type Project, type Kind, type Scope,
} from './data';

type ContactSubmitMessage = { type: 'success' | 'error'; text: string };

const X_URL = 'https://x.com/Kagura_AL_AI';
const GITHUB_URL = 'https://github.com/kamisimokagura';

// ---------------------------------------------------------------------------
// 開発図録 — midnight edition.
// The catalogue structure stays; the room lights go off.
// Motion is structural: diagrams draw themselves, signals travel the loop,
// cards rearrange — nothing floats or glows without meaning.
// ---------------------------------------------------------------------------

const T = {
  bg: 'var(--color-bg)',
  panel: 'var(--color-panel)',
  panelSubtle: 'var(--color-panel-subtle)',
  panelHover: 'var(--color-panel-hover)',
  media: 'var(--color-media)',
  line: 'var(--color-line)',
  lineSoft: 'var(--color-line-soft)',
  lineStrong: 'var(--color-line-strong)',
  ink: 'var(--color-ink)',
  body: 'var(--color-body)',
  muted: 'var(--color-muted)',
  inverse: 'var(--color-inverse)',
  accent: 'var(--color-accent)',
  accentHover: 'var(--color-accent-hover)',
  accentSubtle: 'var(--color-accent-subtle)',
  accentLine: 'var(--color-accent-line)',
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  error: 'var(--color-error)',
  scrim: 'var(--color-scrim)',
} as const;

const EASE = [0.2, 0, 0, 1] as const;
const SPRING = { type: 'spring', stiffness: 320, damping: 30 } as const;

// The X logo is not in this lucide version, so draw it.
const XLogo = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

// --- Motion helpers ---

// Rise-in reveal on scroll; collapses to nothing when reduced motion is set.
const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string; y?: number }> = ({
  children, delay = 0, className, y = 28,
}) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
};

// Masked line-by-line entrance for display type.
const MaskedLine: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 0, className }) => {
  const reduce = useReducedMotion();
  return (
    <span className={`block overflow-hidden ${className ?? ''}`}>
      <motion.span
        className="block"
        initial={reduce ? false : { y: '110%' }}
        animate={{ y: 0 }}
        transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.span>
    </span>
  );
};

// Count-up for small numeric stats.
const CountUp: React.FC<{ value: string }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const match = value.match(/^([^0-9]*)([0-9]+)(.*)$/);
  const num = match ? parseInt(match[2], 10) : 0;
  const animateThis = match && num < 1000;
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!animateThis || reduce || !inView) return;
    const controls = animate(0, num, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(`${match![1]}${Math.round(v)}${match![3]}`),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce]);

  return <span ref={ref} className="numeric">{display}</span>;
};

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
    <motion.nav
      className="fixed top-0 left-0 w-full z-50"
      style={{ background: 'color-mix(in srgb, var(--color-bg) 88%, transparent)', borderBottom: `1px solid ${T.lineSoft}`, height: 'var(--nav-height)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
      aria-label="サイト内ナビゲーション"
      initial={{ y: -64 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <div className="mx-auto px-5 md:px-8 h-full flex justify-between items-center" style={{ maxWidth: 'var(--content-max)' }}>
        <a
          href="#intro"
          onClick={scrollToId('intro')}
          className="text-2xl font-bold tracking-tight jp-display"
          style={{ color: T.ink }}
        >
          AL
        </a>
        <ul className="flex items-center gap-1 md:gap-5">
          {SECTIONS.map((s) => {
            const isActive = active === s.id;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={scrollToId(s.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className="relative block px-1.5 md:px-2 py-2 text-[13px] md:text-sm font-medium transition-colors"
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
      </div>
    </motion.nav>
  );
};

// --- Hero loop diagram ---
// The signature figure. Edges draw themselves in, then a signal pulse
// travels the loop forever: forward through build, sometimes back through
// the fix path — the diagram keeps explaining itself.

const LoopDiagram = () => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  // measure node positions so the connective tissue truly attaches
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
      if (boxes.length === 4) setGeo(boxes);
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
    <figure aria-labelledby="loop-caption" className="w-full" ref={ref}>
      <figcaption id="loop-caption" className="type-caption mb-4" style={{ color: T.muted }}>
        開発の進め方
      </figcaption>
      <div className="border-t border-b py-8 md:py-10 relative" style={{ borderColor: T.line }}>
        {/* horizontal flow — desktop: geometry measured at runtime so edges truly attach */}
        <div className="hidden md:block relative pt-14 pb-16" ref={containerRef}>
          {geo && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" aria-hidden="true">
              {/* forward edges */}
              {[0, 1, 2].map((i) => {
                const y = geo[i].cy;
                const x1 = geo[i].right + 6;
                const x2 = geo[i + 1].left - 6;
                return (
                  <g key={i}>
                    <motion.line
                      x1={x1} y1={y} x2={x2} y2={y}
                      stroke="var(--color-line-strong)" strokeWidth="1.5"
                      initial={{ pathLength: 0 }} animate={{ pathLength: inView ? 1 : 0 }}
                      transition={{ duration: 0.7, delay: 0.4 + i * 0.25, ease: EASE }}
                    />
                    <motion.path
                      d={`M ${x2} ${y} l -9 -5 v 10 z`}
                      fill="var(--color-line-strong)"
                      initial={{ opacity: 0 }} animate={{ opacity: inView ? 1 : 0 }}
                      transition={{ delay: 1 + i * 0.25, duration: 0.3 }}
                    />
                  </g>
                );
              })}
              {/* fix loop: verify(2) back to build(1), arcing above */}
              {(() => {
                const sx = geo[2].cx, sy = geo[2].top - 4;
                const ex = geo[1].cx, ey = geo[1].top - 4;
                const peak = Math.min(sy, ey) - 46;
                const d = `M ${sx} ${sy} C ${sx} ${peak}, ${ex} ${peak}, ${ex} ${ey}`;
                return (
                  <>
                    <motion.path d={d} fill="none" stroke="var(--color-accent)" strokeWidth="1.5" strokeDasharray="5 4"
                      initial={{ pathLength: 0 }} animate={{ pathLength: inView ? 1 : 0 }}
                      transition={{ duration: 0.9, delay: 1.6, ease: EASE }} />
                    <motion.path d={`M ${ex} ${ey + 2} l 8 -2 l -4.5 -8 z`} fill="var(--color-accent)"
                      initial={{ opacity: 0 }} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: 2.4, duration: 0.3 }} />
                    {!reduce && inView && (
                      <circle r="3" fill="var(--color-accent)">
                        <animateMotion dur="7.2s" begin="4s" repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;0.28" calcMode="linear" />
                        <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.04;0.24;0.3" dur="7.2s" begin="4s" repeatCount="indefinite" />
                      </circle>
                    )}
                  </>
                );
              })()}
              {/* ops loop: ship(3) back to plan(0), arcing below */}
              {(() => {
                const sx = geo[3].cx, sy = geo[3].bottom + 4;
                const ex = geo[0].cx, ey = geo[0].bottom + 4;
                const trough = Math.max(sy, ey) + 48;
                const d = `M ${sx} ${sy} C ${sx} ${trough}, ${ex} ${trough}, ${ex} ${ey}`;
                return (
                  <>
                    <motion.path d={d} fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" strokeDasharray="3 5"
                      initial={{ pathLength: 0 }} animate={{ pathLength: inView ? 1 : 0 }}
                      transition={{ duration: 0.9, delay: 2, ease: EASE }} />
                    <motion.path d={`M ${ex} ${ey - 2} l 8 2 l -4.5 8 z`} fill="var(--color-line-strong)"
                      initial={{ opacity: 0 }} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: 2.8, duration: 0.3 }} />
                    {!reduce && inView && (
                      <circle r="3" fill="var(--color-line-strong)">
                        <animateMotion dur="9.6s" begin="5.5s" repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;0.3" calcMode="linear" />
                        <animate attributeName="opacity" values="0;0.8;0.8;0" keyTimes="0;0.04;0.26;0.32" dur="9.6s" begin="5.5s" repeatCount="indefinite" />
                      </circle>
                    )}
                  </>
                );
              })()}
              {/* forward pulses */}
              {!reduce && inView && [0, 1, 2].map((i) => {
                const y = geo[i].cy;
                const x1 = geo[i].right + 6;
                const x2 = geo[i + 1].left - 6;
                const begin = `${2.6 + i * 0.3}s`;
                return (
                  <circle key={`p${i}`} r="3.5" fill="var(--color-accent)">
                    <animateMotion dur="2.4s" begin={begin} repeatCount="indefinite" path={`M ${x1} ${y} L ${x2} ${y}`} keyPoints="0;1" keyTimes="0;0.35" calcMode="linear" />
                    <animate attributeName="opacity" values="0;0.95;0.95;0" keyTimes="0;0.05;0.3;0.38" dur="2.4s" begin={begin} repeatCount="indefinite" />
                  </circle>
                );
              })}
            </svg>
          )}

          <ol className="grid grid-cols-4 gap-6 relative" aria-label="開発工程">
            {steps.map((s, i) => (
              <li key={s.key} className="relative text-center">
                <motion.div
                  ref={(el) => { nodeRefs.current[i] = el; }}
                  className={`inline-block px-6 py-4 min-w-[120px] relative ${s.verify ? 'verify-bracket' : ''}`}
                  style={s.verify ? {} : { border: `1px solid ${T.line}`, borderRadius: 'var(--radius-sm)', background: T.panel }}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, delay: i * 0.22, ease: EASE }}
                >
                  <p className="text-xl font-bold jp-display" style={{ color: s.verify ? T.accent : T.ink }}>{s.label}</p>
                  <p className="type-caption mt-1" style={{ color: s.verify ? T.accent : T.muted }}>{s.note}</p>
                </motion.div>
              </li>
            ))}
          </ol>
        </div>

        {/* vertical flow — mobile */}
        <ol className="md:hidden space-y-0 relative" aria-label="開発工程">
          {steps.map((s, i) => (
            <li key={s.key} className="flex items-stretch gap-4">
              <div className="flex flex-col items-center w-6 shrink-0">
                <motion.span
                  className="w-2 h-2 rounded-full mt-5" style={{ background: s.verify ? T.accent : T.lineStrong }}
                  initial={reduce ? false : { scale: 0 }} animate={inView ? { scale: 1 } : {}} transition={{ delay: i * 0.2, ...SPRING }}
                />
                {i < steps.length - 1 && (
                  <motion.span className="flex-1 w-px" style={{ background: T.lineStrong, transformOrigin: 'top' }}
                    initial={reduce ? false : { scaleY: 0 }} animate={inView ? { scaleY: 1 } : {}} transition={{ delay: i * 0.2 + 0.15, duration: 0.5, ease: EASE }} />
                )}
              </div>
              <motion.div
                className={`flex-1 mb-4 px-4 py-3 ${s.verify ? 'verify-bracket' : ''}`}
                style={s.verify ? {} : { border: `1px solid ${T.line}`, borderRadius: 'var(--radius-sm)', background: T.panel }}
                initial={reduce ? false : { opacity: 0, x: -14 }}
                animate={inView ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.18, ease: EASE }}
              >
                <p className="text-base font-bold jp-display" style={{ color: s.verify ? T.accent : T.ink }}>
                  {s.label}
                  <span className="type-caption font-normal ml-3" style={{ color: s.verify ? T.accent : T.muted }}>{s.note}</span>
                </p>
              </motion.div>
            </li>
          ))}
        </ol>

        {/* feedback path captions */}
        <motion.div
          className="mt-6 space-y-2"
          initial={reduce ? false : { opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 2.2, duration: 0.7 }}
        >
          <p className="type-caption flex items-center gap-2" style={{ color: T.accent }}>
            <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true" className="shrink-0">
              <path d="M 28 5 H 6 M 10 1 L 6 5 l 4 4" fill="none" stroke="var(--color-accent)" strokeWidth="1.5" />
            </svg>
            検証で問題が見つかれば、実装へ戻って修正し、もう一度検証する
          </p>
          <p className="type-caption flex items-center gap-2" style={{ color: T.muted }}>
            <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true" className="shrink-0">
              <path d="M 28 5 H 6 M 10 1 L 6 5 l 4 4" fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" strokeDasharray="3 2" />
            </svg>
            運用で得た要望は、次の企画に反映する
          </p>
        </motion.div>
      </div>
      <motion.p
        className="type-caption mt-4" style={{ color: T.body }}
        initial={reduce ? false : { opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 2.6, duration: 0.7 }}
      >
        AIに実装を任せ、検証結果を見て、私が判断する。
      </motion.p>
    </figure>
  );
};

const Hero = () => {
  const reduce = useReducedMotion();
  return (
    <section id="intro" className="w-full px-5 md:px-8 pb-14" style={{ background: T.bg, paddingTop: 'calc(var(--nav-height) + 48px)' }}>
      <div className="mx-auto grid lg:grid-cols-12 gap-10 lg:gap-8 items-start" style={{ maxWidth: 'var(--content-max)' }}>
        <div className="lg:col-span-5">
          <motion.p
            className="type-caption font-medium mb-5" style={{ color: T.muted }}
            initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.1 }}
          >
            AL — AI駆動開発のエンジニア
          </motion.p>
          <h1 className="type-display">
            <MaskedLine delay={0.15}>作る役と、</MaskedLine>
            <MaskedLine delay={0.3}>確かめる役を、</MaskedLine>
            <MaskedLine delay={0.45}>分ける。</MaskedLine>
          </h1>
          <motion.p
            className="mt-6 max-w-md" style={{ fontSize: '1.125rem', lineHeight: 1.8, color: T.body }}
            initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.75, ease: EASE }}
          >
            複数のAIエージェントに実装を任せ、テストと検証の仕組みで裏付けを取りながら、企画から本番運用まで一人で届けます。
          </motion.p>
          <motion.div
            className="mt-8 flex flex-wrap gap-3"
            initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
          >
            <motion.a
              href="#work"
              onClick={scrollToId('work')}
              className="inline-flex items-center justify-center gap-2 px-6 text-base font-medium rounded-[5px]"
              style={{ background: T.primary, color: T.inverse, minHeight: 48 }}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={SPRING}
            >
              実績を見る <ChevronDown className="w-4 h-4" />
            </motion.a>
            <motion.a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 text-base font-medium rounded-[5px] border"
              style={{ borderColor: T.lineStrong, color: T.ink, background: 'transparent', minHeight: 48 }}
              whileHover={{ scale: 1.03, borderColor: 'var(--color-ink)' }} whileTap={{ scale: 0.97 }} transition={SPRING}
            >
              <Github size={17} /> GitHub
            </motion.a>
          </motion.div>
        </div>

        <div className="lg:col-span-7 lg:pt-2">
          <LoopDiagram />
        </div>
      </div>

      {/* stats strip — rules draw in, numbers count up */}
      <dl
        className="mx-auto mt-14 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 relative py-7"
        style={{ maxWidth: 'var(--content-max)' }}
      >
        <motion.span
          className="absolute top-0 left-0 right-0 h-px" style={{ background: T.line, transformOrigin: 'left' }}
          initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1, ease: EASE }}
        />
        <motion.span
          className="absolute bottom-0 left-0 right-0 h-px" style={{ background: T.line, transformOrigin: 'right' }}
          initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.15, ease: EASE }}
        />
        {aiStats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={reduce ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, delay: 0.2 + i * 0.12, ease: EASE }}
          >
            <dd className="font-medium" style={{ fontSize: 'clamp(1.625rem, 2.5vw, 2rem)', lineHeight: 1.2, color: T.ink, letterSpacing: '-0.02em' }}>
              <CountUp value={s.value} />
            </dd>
            <dd className="type-caption mt-2" style={{ color: T.muted }}>{s.label}</dd>
          </motion.div>
        ))}
      </dl>
    </section>
  );
};

// --- Work ---

const KIND_ORDER: Kind[] = ['work', 'personal', 'oss', 'web', 'practice'];

type VideoRegistry = {
  pauseAll: () => void;
  resumeAll: () => void;
  allPaused: boolean;
};
const VideoControlContext = React.createContext<VideoRegistry>({ pauseAll: () => {}, resumeAll: () => {}, allPaused: false });

const CardMedia = ({ project }: { project: Project }) => {
  const registry = React.useContext(VideoControlContext);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!project.video || !videoRef.current) return;
    const el = videoRef.current;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) setInView(true);
        else if (entry.intersectionRatio < 0.25) setInView(false);
      },
      { threshold: [0, 0.25, 0.5, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [project.video]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !project.video) return;
    const shouldPlay = inView && !userPaused && !registry.allPaused && !reduceMotion && !document.hidden;
    if (shouldPlay) el.play().catch(() => {});
    else el.pause();
  }, [inView, userPaused, registry.allPaused, reduceMotion, project.video]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) videoRef.current?.pause();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setUserPaused((p) => !p);
  };

  return (
    <div className="mx-3 mt-3 rounded overflow-hidden relative media-well" style={{ aspectRatio: '16 / 9', background: T.media, border: `1px solid ${T.lineSoft}` }}>
      {project.video ? (
        <>
          <video
            ref={videoRef}
            src={project.video}
            poster={project.image}
            muted
            loop
            playsInline
            preload="metadata"
            className="block w-full h-full object-contain media-asset"
            aria-label={`${project.title}のイメージ動画`}
          />
          <button
            type="button"
            onClick={toggle}
            aria-label={userPaused ? `${project.title}の動画を再生` : `${project.title}の動画を一時停止`}
            className="absolute bottom-2 right-2 z-10 inline-flex items-center justify-center gap-1.5 px-2.5 rounded text-xs font-medium border media-ctrl"
            style={{
              minHeight: 44,
              minWidth: 44,
              background: 'rgba(11,13,17,0.85)',
              borderColor: T.line,
              color: T.body,
              backdropFilter: 'blur(4px)',
            }}
          >
            {userPaused || registry.allPaused ? <Play size={14} /> : <Pause size={14} />}
            <span className="hidden sm:inline">{userPaused || registry.allPaused ? '再生' : '停止'}</span>
          </button>
        </>
      ) : project.image ? (
        <img src={project.image} alt="" loading="lazy" className="block w-full h-full object-contain media-asset" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="type-caption" style={{ color: T.muted }}>画像準備中</span>
        </div>
      )}
    </div>
  );
};

const ProjectCard: React.FC<{ project: Project; onOpen: (p: Project) => void }> = ({ project, onOpen }) => {
  const techs = project.stack.flatMap((g) => g.items);
  const shown = techs.slice(0, 4);
  const rest = techs.length - shown.length;

  return (
    <motion.article
      className="group flex flex-col h-full rounded-lg border card-shell"
      style={{ background: T.panel, borderColor: T.line }}
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.45, ease: EASE }}
      whileHover={{ y: -4, borderColor: 'var(--color-line-strong)', transition: { duration: 0.2 } }}
    >
      <CardMedia project={project} />

      <div className="flex flex-col gap-3 p-5 flex-1">
        <div className="flex items-center justify-between gap-3 type-caption">
          <span className="font-medium" style={{ color: T.body }}>{KIND_LABEL[project.kind].jp}</span>
          <span className="numeric" style={{ color: T.muted }}>{project.period}</span>
        </div>

        <h3 className="type-card-title">
          <button
            type="button"
            onClick={() => onOpen(project)}
            className="text-left w-full transition-colors detail-open"
            style={{ color: T.ink }}
          >
            {project.title}
          </button>
        </h3>

        <p className="text-[15px] leading-[1.7]" style={{ color: T.body }}>{project.summary}</p>

        <dl className="type-caption space-y-1">
          <div className="flex gap-2">
            <dt className="shrink-0 font-medium" style={{ color: T.muted }}>担当</dt>
            <dd style={{ color: T.body }}>{SCOPE_LABEL[project.scope].jp}　<span style={{ color: T.muted }}>{project.role}</span></dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-3 border-t" style={{ borderColor: T.lineSoft }}>
          {shown.map((t) => (
            <span key={t} className="inline-flex px-2 py-[3px] rounded-[3px]" style={{ background: T.panelSubtle, color: T.body, fontSize: '0.8125rem', border: `1px solid ${T.lineSoft}` }}>{t}</span>
          ))}
          {rest > 0 && <span className="type-caption" style={{ color: T.muted }}>+{rest}</span>}
          <span className="ml-auto inline-flex items-center gap-2">
            {project.privateNote && (
              <span className="inline-flex items-center gap-1 type-caption" style={{ color: T.muted }}>
                <Lock size={12} /> 画面非公開
              </span>
            )}
            <button
              type="button"
              onClick={() => onOpen(project)}
              className="inline-flex items-center gap-1 text-sm font-medium transition-colors detail-link"
              style={{ color: T.accent, minHeight: 44 }}
            >
              詳細を見る <ArrowUpRight className="w-3.5 h-3.5 detail-arrow" />
            </button>
          </span>
        </div>
      </div>
    </motion.article>
  );
};

const useFocusTrap = (active: boolean, ref: React.RefObject<HTMLElement | null>, onClose: () => void, restoreRef: React.RefObject<HTMLElement | null>) => {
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
      (restoreRef.current || previouslyFocused)?.focus?.();
    };
  }, [active, ref, onClose, restoreRef]);
};

// The case-study pipeline — steps cascade in when the modal opens.
const WorkflowPipeline: React.FC<{ steps: { label: string; note: string }[] }> = ({ steps }) => {
  const reduce = useReducedMotion();
  return (
    <ol className="grid gap-3 md:gap-0 md:grid-flow-col md:auto-cols-fr">
      {steps.map((s, i) => (
        <li key={s.label} className="relative md:pr-4">
          <motion.div
            className="rounded-[5px] border p-3.5 h-full"
            style={{ borderColor: T.line, background: T.panelSubtle }}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 + i * 0.14, duration: 0.5, ease: EASE }}
          >
            <p className="flex items-baseline gap-2">
              <span className="numeric text-sm font-bold" style={{ color: T.accent }}>{i + 1}</span>
              <span className="text-[15px] font-bold jp-display" style={{ color: T.ink }}>{s.label}</span>
            </p>
            <p className="type-caption mt-1.5 leading-[1.65]" style={{ color: T.body }}>{s.note}</p>
          </motion.div>
          {i < steps.length - 1 && (
            <motion.span
              className="hidden md:block absolute top-1/2 -right-1 w-3 -translate-y-1/2 z-10"
              initial={reduce ? false : { opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.14, duration: 0.4 }}
            >
              <svg width="12" height="10" viewBox="0 0 12 10"><path d="M0 5h8M5.5 1.5L9 5l-3.5 3.5" fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" /></svg>
            </motion.span>
          )}
        </li>
      ))}
    </ol>
  );
};

const ProjectModal: React.FC<{ project: Project | null; onClose: () => void }> = ({ project, onClose }) => {
  const panelRef = useRef<HTMLElement>(null);
  useFocusTrap(!!project, panelRef, onClose, { current: null });

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-8"
          style={{ background: T.scrim, backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
        >
          <motion.article
            ref={panelRef as React.RefObject<HTMLElement>}
            role="dialog" aria-modal="true" aria-labelledby="project-title"
            className="relative w-full max-h-[94dvh] md:max-h-[90dvh] overflow-y-auto rounded-t-xl md:rounded-xl border"
            style={{ background: T.panel, borderColor: T.line, maxWidth: 880, boxShadow: '0 32px 90px #000000AA' }}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            {project.video ? (
              <figure className="w-full" style={{ background: T.media }}>
                <video src={project.video} poster={project.image} autoPlay muted loop playsInline className="w-full aspect-video object-contain" aria-label={`${project.title}のイメージ動画`} />
                <figcaption className="type-caption px-6 md:px-10 pt-2.5" style={{ color: T.muted }}>
                  イメージ動画です。実際の画面・データではありません。
                </figcaption>
              </figure>
            ) : project.image && (
              <div className="aspect-video w-full overflow-hidden" style={{ background: T.media }}>
                <img src={project.image} alt={`${project.title}の制作物`} className="w-full h-full object-contain" />
              </div>
            )}

            <motion.button
              type="button"
              onClick={onClose}
              aria-label="閉じる"
              className="absolute top-3 right-3 rounded-full flex items-center justify-center border"
              style={{ width: 44, height: 44, background: 'rgba(11,13,17,0.85)', borderColor: T.line, color: T.body, backdropFilter: 'blur(4px)' }}
              whileHover={{ scale: 1.08, rotate: 90 }} whileTap={{ scale: 0.92 }} transition={SPRING}
            >
              <Close size={18} />
            </motion.button>

            <div className="p-6 md:p-10 space-y-8">
              <motion.header
                className="space-y-2.5"
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5, ease: EASE }}
              >
                <p className="type-caption font-medium flex items-center gap-3" style={{ color: T.muted }}>
                  <span style={{ color: T.body }}>{KIND_LABEL[project.kind].jp}</span>
                  <span className="numeric">{project.period}</span>
                </p>
                <h3 id="project-title" className="jp-display font-bold leading-snug" style={{ fontSize: 'clamp(1.375rem, 3vw, 1.75rem)', color: T.ink }}>{project.title}</h3>
                <p className="type-body" style={{ color: T.body }}>{project.summary}</p>
              </motion.header>

              <motion.section
                className="py-5 px-5 rounded-r-[5px]" style={{ borderLeft: `3px solid ${T.accent}`, background: T.accentSubtle }}
                initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25, duration: 0.5, ease: EASE }}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                  <span className="text-sm font-bold" style={{ color: T.accent }}>担当範囲　{SCOPE_LABEL[project.scope].jp}</span>
                  <span className="type-caption" style={{ color: T.body }}>{SCOPE_LABEL[project.scope].hint}</span>
                </div>
                <p className="text-[15px] leading-[1.7]" style={{ color: T.ink }}>{project.scopeNote}</p>
                <p className="type-caption mt-2" style={{ color: T.body }}>{project.role}</p>
              </motion.section>

              {project.workflow && (
                <section>
                  <motion.h4
                    className="text-sm font-bold mb-3" style={{ color: T.ink }}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                  >
                    仕組みとワークフロー
                  </motion.h4>
                  <WorkflowPipeline steps={project.workflow} />
                </section>
              )}

              <motion.section
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.5, ease: EASE }}
              >
                <h4 className="text-sm font-bold mb-3" style={{ color: T.ink }}>やったこと</h4>
                <ul className="space-y-2">
                  {project.highlights.map((h, i) => (
                    <motion.li
                      key={h} className="flex gap-3 text-[15px] leading-[1.7]" style={{ color: T.body }}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.09, duration: 0.4, ease: EASE }}
                    >
                      <span className="mt-[11px] shrink-0" style={{ background: T.accent, width: 10, height: 1.5 }} />
                      {h}
                    </motion.li>
                  ))}
                </ul>
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.5, ease: EASE }}
              >
                <h4 className="text-sm font-bold mb-3" style={{ color: T.ink }}>使った技術</h4>
                <dl className="grid sm:grid-cols-2 gap-4">
                  {project.stack.map((g) => (
                    <div key={g.label}>
                      <dt className="type-caption mb-1.5" style={{ color: T.muted }}>{g.label}</dt>
                      <dd className="flex flex-wrap gap-1.5">
                        {g.items.map((t) => (
                          <span key={t} className="inline-flex px-2 py-[3px] rounded-[3px]" style={{ background: T.panelSubtle, color: T.body, fontSize: '0.8125rem', border: `1px solid ${T.lineSoft}` }}>{t}</span>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </motion.section>

              <footer className="flex flex-wrap items-center gap-4 pt-4 border-t" style={{ borderColor: T.lineSoft }}>
                {project.links.map((l) => (
                  <motion.a
                    key={l.href} href={l.href} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[15px] font-medium"
                    style={{ color: T.accent, textDecorationLine: 'underline', textDecorationThickness: 1, textUnderlineOffset: 4 }}
                    whileHover={{ x: 2 }}
                  >
                    {l.label} <ArrowUpRight className="w-3.5 h-3.5" />
                  </motion.a>
                ))}
                {project.privateNote && (
                  <span className="inline-flex items-center gap-2 type-caption" style={{ color: T.muted }}><Lock size={13} /> {project.privateNote}</span>
                )}
              </footer>
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Work = () => {
  const [kind, setKind] = useState<'all' | Kind>('all');
  const [scope, setScope] = useState<'all' | Scope>('all');
  const [visible, setVisible] = useState(9);
  const [open, setOpen] = useState<Project | null>(null);
  const [allPaused, setAllPaused] = useState(false);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => setVisible(9), [kind, scope]);

  const registry = useMemo<VideoRegistry>(
    () => ({
      pauseAll: () => setAllPaused(true),
      resumeAll: () => setAllPaused(false),
      allPaused,
    }),
    [allPaused],
  );

  const list = useMemo(
    () => projects.filter((p) => (kind === 'all' || p.kind === kind) && (scope === 'all' || p.scope === scope)),
    [kind, scope],
  );
  const scopesInUse = useMemo(() => Array.from(new Set(projects.map((p) => p.scope))) as Scope[], []);
  const count = (k: Kind) => projects.filter((p) => p.kind === k).length;
  const videoCount = useMemo(() => projects.filter((p) => Boolean(p.video)).length, []);

  const chipBase = 'inline-flex items-center justify-center gap-1.5 px-3.5 rounded-[5px] border text-sm transition-colors';
  const chipStyle = (selected: boolean): React.CSSProperties => ({
    minHeight: 40,
    borderColor: selected ? T.accent : T.line,
    color: selected ? T.accent : T.body,
    background: selected ? T.accentSubtle : 'transparent',
    fontWeight: selected ? 700 : 500,
    transitionDuration: 'var(--duration-fast)',
  });

  return (
    <VideoControlContext.Provider value={registry}>
      <section id="work" className="w-full scroll-mt-20" style={{ background: T.bg, paddingBlock: 'var(--section-space)' }}>
        <div className="mx-auto px-5 md:px-8" style={{ maxWidth: 'var(--content-max)' }}>
          <Reveal className="mb-9">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="type-section">実績</h2>
              <span className="text-base numeric" style={{ color: T.muted }}>{projects.length}件（うち{videoCount}件にイメージ動画）</span>
            </div>
            <p className="type-caption mt-3 max-w-2xl" style={{ color: T.body }}>
              業務、個人開発、OSS、Web制作、模写・練習を掲載しています。
              動画はコンセプトを説明するためのイメージです。実際の画面やデータは使用していません。
              業務の実績は、お客様が分からないように社名・製品名を伏せて載せています。
            </p>
          </Reveal>

          <Reveal delay={0.1} className="space-y-4 mb-8">
            <div>
              <p className="type-caption font-medium mb-2" style={{ color: T.muted }}>種類</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="種類で絞り込む">
                {(['all', ...KIND_ORDER] as const).map((k) => {
                  const selected = kind === k;
                  return (
                    <motion.button key={k} type="button" onClick={() => setKind(k)} aria-pressed={selected} className={chipBase} style={chipStyle(selected)} whileTap={{ scale: 0.95 }}>
                      {selected && <Check size={14} />}
                      {k === 'all' ? `すべて ${projects.length}` : `${KIND_LABEL[k].jp} ${count(k)}`}
                    </motion.button>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-caption font-medium mb-2" style={{ color: T.muted }}>担当範囲</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="担当範囲で絞り込む">
                  <motion.button type="button" onClick={() => setScope('all')} aria-pressed={scope === 'all'} className={chipBase} style={chipStyle(scope === 'all')} whileTap={{ scale: 0.95 }}>
                    {scope === 'all' && <Check size={14} />}
                    すべて
                  </motion.button>
                  {scopesInUse.map((s) => {
                    const selected = scope === s;
                    return (
                      <motion.button key={s} type="button" onClick={() => setScope(s)} aria-pressed={selected} title={SCOPE_LABEL[s].hint} className={chipBase} style={chipStyle(selected)} whileTap={{ scale: 0.95 }}>
                        {selected && <Check size={14} />}
                        {SCOPE_LABEL[s].jp}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              <motion.button
                type="button"
                onClick={() => (allPaused ? registry.resumeAll() : registry.pauseAll())}
                className="inline-flex items-center gap-2 px-3.5 rounded-[5px] border text-sm font-medium transition-colors"
                style={{ minHeight: 40, borderColor: T.line, color: T.body, background: 'transparent' }}
                aria-pressed={allPaused}
                whileTap={{ scale: 0.95 }}
              >
                {allPaused ? <Play size={14} /> : <Pause size={14} />}
                {allPaused ? '動画をすべて再生' : '動画をすべて停止'}
              </motion.button>
            </div>
          </Reveal>

          <p aria-live="polite" className="type-caption mb-4" style={{ color: T.muted }}>
            {list.length}件を表示
          </p>

          <motion.ul layout className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 md:gap-6">
            <AnimatePresence mode="popLayout">
              {list.slice(0, visible).map((p) => (
                <motion.li key={p.id} layout>
                  <ProjectCard project={p} onOpen={setOpen} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>

          {list.length === 0 && (
            <div className="py-16 text-center space-y-4">
              <p className="type-body" style={{ color: T.muted }}>この条件の作品はありません。</p>
              <button
                type="button"
                onClick={() => { setKind('all'); setScope('all'); }}
                className="inline-flex items-center px-5 rounded-[5px] border text-sm font-medium"
                style={{ minHeight: 44, borderColor: T.lineStrong, color: T.ink, background: 'transparent' }}
              >
                条件を解除
              </button>
            </div>
          )}

          {list.length > visible && (
            <div className="flex justify-center">
              <motion.button
                type="button"
                onClick={() => setVisible((v) => v + 9)}
                className="mt-10 inline-flex items-center gap-2 px-6 rounded-[5px] border text-sm font-medium"
                style={{ minHeight: 48, borderColor: T.lineStrong, color: T.ink, background: 'transparent' }}
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={SPRING}
              >
                もっと見る（残り {list.length - visible} 件）
                <ChevronDown className="w-4 h-4" />
              </motion.button>
            </div>
          )}
        </div>

        <ProjectModal project={open} onClose={close} />
      </section>
    </VideoControlContext.Provider>
  );
};

// --- AI ---

const AISection = () => (
  <section id="ai" className="px-5 md:px-8 scroll-mt-20 relative" style={{ background: T.panel, paddingBlock: 'var(--section-space)', borderBlock: `1px solid ${T.lineSoft}` }}>
    <div className="mx-auto" style={{ maxWidth: 'var(--content-max)' }}>
      <Reveal>
        <header className="mb-12 max-w-3xl">
          <h2 className="type-section">AIとの歩み</h2>
          <p className="type-body mt-4" style={{ color: T.body }}>
            答えの精度がまだ低かった頃から、生成AIを仕事に取り入れてきました。
            いまは毎日、複数のAIに役割を分けて開発しています。
            新しいモデルやツールが出たら、できるだけその日のうちに公式の情報を読んで試し、社内にも共有しています。
          </p>
        </header>
      </Reveal>

      <div className="grid lg:grid-cols-12 gap-12 lg:gap-10">
        <div className="lg:col-span-5">
          <Reveal>
            <h3 className="text-base font-bold mb-7" style={{ color: T.ink }}>これまで</h3>
            <ol className="relative border-l pl-6 space-y-6" style={{ borderColor: T.line }}>
              {aiTimeline.map((t, i) => {
                const latest = i === aiTimeline.length - 1;
                return (
                  <motion.li
                    key={t.when + t.text} className="relative"
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.55, delay: i * 0.1, ease: EASE }}
                  >
                    <motion.span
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
                      initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.1 + 0.1, ...SPRING }}
                    />
                    <p className="text-sm font-medium numeric" style={{ color: latest ? T.accent : T.muted }}>{t.when}</p>
                    <p className="mt-1 text-base leading-[1.7]" style={{ color: T.body }}>{t.text}</p>
                  </motion.li>
                );
              })}
            </ol>
          </Reveal>
        </div>

        <div className="lg:col-span-7 space-y-12">
          <div>
            <Reveal><h3 className="text-base font-bold mb-6" style={{ color: T.ink }}>AIとの働き方</h3></Reveal>
            <div className="space-y-7">
              {aiPractices.map((p, i) => (
                <Reveal key={p.title} delay={i * 0.12}>
                  <div className={i > 0 ? 'pt-7 border-t' : ''} style={{ borderColor: T.lineSoft }}>
                    <h4 className="text-[17px] font-bold mb-2 jp-display" style={{ color: T.ink }}>{p.title}</h4>
                    <p className="text-[15px] leading-[1.8] max-w-2xl" style={{ color: T.body }}>{p.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <div>
            <Reveal><h3 className="text-base font-bold mb-4" style={{ color: T.ink }}>使い分けているAI</h3></Reveal>
            <ul>
              {aiServices.map((s, i) => (
                <motion.li
                  key={s.name}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3 border-b"
                  style={{ borderColor: T.lineSoft }}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, margin: '-20px' }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                >
                  <span className="text-base font-medium" style={{ color: T.ink }}>{s.name}</span>
                  <span className="type-caption" style={{ color: T.muted }}>{s.note}</span>
                </motion.li>
              ))}
            </ul>
          </div>

          <Reveal>
            <motion.a
              href={X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 rounded-lg border p-5"
              style={{ borderColor: T.line, background: T.bg }}
              whileHover={{ borderColor: 'var(--color-line-strong)', y: -2 }}
              transition={{ duration: 0.2 }}
            >
              <span className="flex items-center gap-4">
                <span className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0" style={{ borderColor: T.lineStrong, color: T.ink, background: T.panel }}>
                  <XLogo />
                </span>
                <span>
                  <span className="block text-[15px] font-medium" style={{ color: T.ink }}>@Kagura_AL_AI</span>
                  <span className="type-caption block mt-0.5" style={{ color: T.muted }}>個人開発の記録、AIやAIサービスを実際に使った感想と、その本質を発信しています</span>
                </span>
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0" style={{ color: T.accent }} />
            </motion.a>
          </Reveal>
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
  <section id="about" className="px-5 md:px-8 scroll-mt-20" style={{ background: T.bg, paddingBlock: 'var(--section-space)' }}>
    <div className="mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12" style={{ maxWidth: 'var(--content-max)' }}>
      <div className="lg:col-span-5">
        <Reveal><h2 className="type-section mb-9">私について</h2></Reveal>
        <Reveal delay={0.1}>
          <dl className="space-y-5 border-t pt-7" style={{ borderColor: T.line }}>
            {[
              ['名前', 'AL'],
              ['年齢', '22'],
              ['職業', 'AI駆動開発のエンジニア（業務委託）'],
              ['拠点', 'Tokyo, Japan'],
              ['言語', '日本語・英語（英検準1級）'],
              ['趣味', 'FPS、スポーツ観戦、映画、アウトドア'],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-4 items-baseline">
                <dt className="type-caption font-medium" style={{ color: T.muted }}>{k}</dt>
                <dd className="text-[15px]" style={{ color: T.ink }}>{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal delay={0.15}>
          <h3 className="text-base font-bold mt-10 mb-4" style={{ color: T.ink }}>スキル</h3>
          <dl className="space-y-3">
            {SKILL_GROUPS.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-4 items-baseline">
                <dt className="type-caption font-medium" style={{ color: T.muted }}>{k}</dt>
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
              <p className="leading-[1.9] max-w-2xl" style={{ color: T.body }}>
                AI×エンジニアのオンラインスクールで学び、Web制作の仕事から始めました。いまはWebサービス運営会社に業務委託のAIエンジニアとして所属しています。社内で使うWebアプリや業務を自動化する仕組みを作り、組織への生成AI活用の導入も進めています。AIに任せた部分が本当に正しいかを確かめる仕組みづくりを大切にしています。
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.2}>
            <div className="space-y-4">
              <h3 className="text-base font-bold pb-2 border-b" style={{ color: T.ink, borderColor: T.line }}>English</h3>
              <p className="leading-[1.9] max-w-2xl text-[15px]" style={{ color: T.muted }}>
                I learned at an AI-and-engineering online school and started out in web production. Today I work as a contract AI engineer at a company that runs web services, building internal web apps and automation systems and helping the organization adopt generative AI. I care most about checking that what the AI says it did is what it actually did.
              </p>
            </div>
          </Reveal>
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
    border: `1px solid ${T.line}`,
    borderRadius: 5,
    background: T.panelSubtle,
    color: T.ink,
    font: 'inherit',
    fontSize: 16,
    lineHeight: 1.5,
  };

  return (
    <section id="contact" className="px-5 md:px-8 scroll-mt-20" style={{ background: T.panel, borderTop: `1px solid ${T.lineSoft}`, paddingBlock: 'var(--section-space)' }}>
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
              <motion.button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center px-7 rounded-[5px] text-base font-medium disabled:cursor-not-allowed"
                style={{
                  minHeight: 48,
                  background: sending ? 'var(--color-disabled-bg)' : T.primary,
                  color: sending ? 'var(--color-disabled-text)' : T.inverse,
                }}
                whileHover={sending ? {} : { scale: 1.03 }} whileTap={sending ? {} : { scale: 0.97 }} transition={SPRING}
              >
                {sending ? '送信しています…' : 'メッセージを送信'}
              </motion.button>
              <button type="reset" className="text-sm font-medium px-2 py-2" style={{ color: T.muted, minHeight: 44 }}>
                入力をクリア
              </button>
            </div>
            {msg && (
              <motion.p
                aria-live="polite" className="text-[15px] font-medium flex items-center gap-2"
                style={{ color: msg.type === 'success' ? T.success : T.error }}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              >
                {msg.type === 'success' && <Check size={16} />}
                {msg.text}
              </motion.p>
            )}
          </form>
        </Reveal>

        <div className="flex items-center gap-5 mt-14 pt-8 border-t" style={{ borderColor: T.lineSoft }}>
          {[
            { icon: <XLogo size={15} />, href: X_URL, label: 'X（@Kagura_AL_AI）' },
            { icon: <Github size={15} />, href: GITHUB_URL, label: 'GitHub' },
          ].map((l) => (
            <motion.a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={l.label}
              className="flex items-center justify-center rounded-full border"
              style={{ width: 44, height: 44, borderColor: T.lineStrong, color: T.body, background: 'transparent' }}
              whileHover={{ scale: 1.1, borderColor: 'var(--color-ink)' }} whileTap={{ scale: 0.92 }} transition={SPRING}
            >
              {l.icon}
            </motion.a>
          ))}
          <p className="ml-auto type-caption" style={{ color: T.muted }}>&copy; {new Date().getFullYear()} AL Portfolio</p>
        </div>
      </div>
    </section>
  );
};

const App = () => (
  <div className="min-h-screen" style={{ background: T.bg, color: T.body }}>
    <Nav />
    <main>
      <Hero />
      <Work />
      <AISection />
      <About />
      <Contact />
    </main>
  </div>
);

createRoot(document.getElementById('root')!).render(<App />);
