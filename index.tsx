import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Github, ChevronDown, Lock, Play, Pause, Check, RotateCcw, Search } from 'lucide-react';
import {
  projects, KIND_LABEL, SCOPE_LABEL, aiTimeline, aiServices, aiPractices,
  type Project, type Kind, type Scope,
} from './data';

type ContactSubmitMessage = { type: 'success' | 'error'; text: string };

const X_URL = 'https://x.com/Kagura_AL_AI';
const GITHUB_URL = 'https://github.com/kamisimokagura';

// ---------------------------------------------------------------------------
// 深夜の開発図録 第四稿「夜の下で開く本」— shigure design spec v5
// the night is the cover. the paper is where reading happens.
// ink for operations, mincho for his voice. bengara marks what a human
// asked; blue-green marks what was verified.
// ---------------------------------------------------------------------------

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

const XLogo = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const plateNo = (n: number) => `図版${String(n).padStart(2, '0')}`;

const SKY_IMG = 'url("/images/nebula.webp")';

// a few bright stars breathe over the cover — the sky is the world, alive
const TWINKLES: { left: string; top: string; size: number; dur: string; delay: string }[] = [
  { left: '7%',  top: '18%', size: 3, dur: '4.6s', delay: '0s' },
  { left: '13%', top: '42%', size: 2, dur: '5.8s', delay: '1.2s' },
  { left: '20%', top: '12%', size: 2, dur: '5.1s', delay: '0.6s' },
  { left: '27%', top: '58%', size: 3, dur: '6.4s', delay: '2.1s' },
  { left: '35%', top: '24%', size: 2, dur: '4.9s', delay: '0.9s' },
  { left: '44%', top: '10%', size: 2, dur: '5.5s', delay: '1.7s' },
  { left: '52%', top: '38%', size: 3, dur: '6.1s', delay: '0.3s' },
  { left: '63%', top: '16%', size: 2, dur: '4.4s', delay: '2.6s' },
  { left: '72%', top: '52%', size: 2, dur: '5.9s', delay: '1.4s' },
  { left: '81%', top: '22%', size: 3, dur: '5.2s', delay: '0.8s' },
  { left: '89%', top: '44%', size: 2, dur: '6.6s', delay: '1.9s' },
  { left: '16%', top: '70%', size: 2, dur: '5.4s', delay: '2.4s' },
];

// --- Nav -------------------------------------------------------------------
// quiet furniture. paper-white over the night of the cover, ink on paper
// once inside the book (spec v5 §表紙)

const SECTIONS = [
  { id: 'intro', label: 'はじめに' },
  { id: 'work', label: '実績' },
  { id: 'ai', label: 'AIとの歩み' },
  { id: 'about', label: '私について' },
  { id: 'contact', label: 'お問い合わせ' },
];

const scrollToId = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};

const Nav = () => {
  const [active, setActive] = useState('intro');
  const [surface, setSurface] = useState<'night' | 'paper'>('night');

  // the surface turns when the cover is left behind
  useEffect(() => {
    const onScroll = () => {
      const cover = document.getElementById('intro');
      const boundary = cover ? cover.offsetTop + cover.offsetHeight - 57 : 400;
      setSurface(window.scrollY >= boundary ? 'paper' : 'night');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // the current chapter is read from what fills the viewport
  useEffect(() => {
    const onScroll = () => {
      const pos = window.scrollY + window.innerHeight * 0.35;
      let current = 'intro';
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.offsetTop <= pos) current = s.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className="site-nav" data-surface={surface} aria-label="サイト内の移動">
      <div
        className="canvas flex items-center gap-5 md:gap-7 overflow-x-auto"
        style={{ height: 56 }}
      >
        <a
          href="#intro"
          onClick={scrollToId('intro')}
          className="font-semibold text-[15px] tracking-wide shrink-0"
          style={{ fontFamily: 'var(--font-serif)', textDecoration: 'none', color: 'inherit', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}
        >
          AL
        </a>
        <span className="flex-1" />
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={scrollToId(s.id)}
            className="navlink text-[13px] md:text-sm font-medium shrink-0"
            data-current={active === s.id}
            aria-current={active === s.id ? 'true' : undefined}
            style={{ color: 'inherit', textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center', opacity: active === s.id ? 1 : 0.72 }}
          >
            {s.label}
          </a>
        ))}
      </div>
    </nav>
  );
};

// --- the cover -------------------------------------------------------------
// his nebula, once, full width. the composition keeps the bright star lane
// on the left open and gathers title, signature and path on the reading
// axis — the same axis the plates and records use inside the book.

// the night shows through between chapters — the paper parts and the
// same sky is there. each band looks at a different region of the nebula,
// like the night deepening as the hours pass (spec: 背景は透過して良い)

const BAND_STARS = [
  { left: '18%', top: '30%', size: 3, dur: '5.5s', delay: '0.4s' },
  { left: '52%', top: '58%', size: 2, dur: '6.5s', delay: '2.1s' },
  { left: '81%', top: '24%', size: 2.5, dur: '4.8s', delay: '1.2s' },
];

const NightBand = ({ pos }: { pos: string }) => (
  <div className="nightband" aria-hidden="true">
    <div className="nightband-sky" style={{ ['--sky-img' as string]: SKY_IMG, backgroundPosition: pos }} />
    {BAND_STARS.map((s, i) => (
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
);

const Cover = () => (
  <section id="intro" className="cover on-night" aria-label="表紙">
    <div className="cover-sky" aria-hidden="true" style={{ ['--sky-img' as string]: SKY_IMG }} />
    <div className="cover-veil" aria-hidden="true" />
    {TWINKLES.map((s, i) => (
      <span
        key={i}
        aria-hidden="true"
        className="star-twinkle"
        style={{
          left: s.left, top: s.top, width: s.size, height: s.size,
          ['--tw-dur' as string]: s.dur, ['--tw-delay' as string]: s.delay,
        }}
      />
    ))}
    <div
      className="canvas relative"
    >
      {/* the reading column begins on the book's axis — aligned with the
          stage inside (spec v5 §一冊を通す版面) */}
      <div className="lg:pl-[calc(384px+48px)]" style={{ paddingTop: 80, paddingBottom: 24 }}>
        <h1 className="t-cover-title" style={{ color: 'var(--paper)' }}>
          深夜の開発図録
        </h1>
        <p className="t-signature mt-6" style={{ color: 'var(--paper)' }}>
          AL　—　AI駆動開発のエンジニア
        </p>
        <p className="t-body measure mt-3" style={{ color: 'rgba(247,243,233,0.86)' }}>
          22歳のエンジニアです。Webアプリと業務の自動化を、企画から運用まで担当しています。
          複数のAIに役割を分けてチームのように開発を進め、AIの「できました」は実行記録で確かめてから届ける——それが私の仕事の進め方です。
        </p>
        <div className="flex flex-wrap items-center gap-4 mt-5">
          <a href="#work" onClick={scrollToId('work')} className="btn-primary" style={{ textDecoration: 'none' }}>
            実績を見る
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-quiet"
            style={{ textDecoration: 'none' }}
          >
            <Github size={16} aria-hidden="true" />
            GitHub
          </a>
        </div>
      </div>
    </div>
  </section>
);

// --- the video discipline --------------------------------------------------
// unchanged from the third edition: one automatic journey, exactly once,
// every other playback by the reader's hand alone. the registry survives
// remounts so intentions are never forgotten.

type VideoRegistry = {
  allPaused: boolean;
  pauseAll: () => void;
  resumeAll: () => void;
  playingId: string | null;
  requestPlay: (id: string) => void;
  releasePlay: (id: string) => void;
  modalOpen: boolean;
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

// One media plate, two disciplines:
//  - auto: the opening plate alone may play itself, exactly once, when half
//    visible — then the poster returns and replay is the reader's choice
//  - manual: everything else waits for an explicit press
const PlateMedia: React.FC<{ project: Project; mode: 'auto' | 'manual'; eager?: boolean }> = ({ project, mode, eager }) => {
  const registry = React.useContext(VideoControlContext);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [inView, setInView] = useState(false);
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

  useEffect(() => {
    if (autoState === 'idle' && eligible && inView && !registry.playingId && !document.hidden) {
      setAutoState('playing');
      registry.consumeAuto(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoState, eligible, inView, registry.playingId]);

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
      if (isManualPlaying) registry.releasePlay(id);
      setAutoState((s) => (s === 'playing' ? 'done' : s));
      videoRef.current?.pause();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isManualPlaying]);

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
      style={{ aspectRatio: '16 / 9' }}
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
            />
          )}
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? `${project.title}の映像を停止` : `${project.title}の概念映像を再生`}
            className="absolute bottom-2 right-2 z-10 inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold media-ctrl"
            style={{ minHeight: 44, minWidth: 44 }}
          >
            {playing ? <Pause size={14} /> : ended ? <RotateCcw size={14} /> : <Play size={14} />}
            <span className="hidden sm:inline">{playing ? '停止' : ended ? 'もう一度' : '再生'}</span>
          </button>
        </>
      ) : project.image ? (
        <img src={project.image} alt="" loading="lazy" className="block w-full h-full object-contain" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="t-note" style={{ color: 'rgba(247,243,233,0.6)' }}>画面非公開</span>
        </div>
      )}
    </div>
  );
};

// biblio line — 図版番号・種別・年月・公開区分, the catalogue's voice
const Biblio: React.FC<{ project: Project; className?: string }> = ({ project, className }) => (
  <p className={`t-biblio flex flex-wrap gap-x-4 gap-y-0.5 ${className ?? ''}`} style={{ color: 'var(--ink-note)' }}>
    <span className="font-semibold" style={{ color: 'var(--ink)' }}>{plateNo(project.plate)}</span>
    <span>{KIND_LABEL[project.kind].jp}</span>
    {project.period && <span>{project.period}</span>}
    {project.privateNote ? (
      <span className="inline-flex items-center gap-1"><Lock size={11} aria-hidden="true" /> 画面非公開</span>
    ) : project.links.length > 0 ? (
      <span>公開先あり</span>
    ) : null}
  </p>
);

const DetailLink: React.FC<{ onClick: () => void; children?: React.ReactNode }> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="lnk inline-flex items-center gap-1 text-[15px] font-semibold detail-open"
    style={{ minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
  >
    {children ?? '詳細を読む'}
  </button>
);

const ConceptNote: React.FC<{ className?: string }> = ({ className }) => (
  <span className={`t-note ${className ?? ''}`} style={{ color: 'var(--ink-note)' }}>
    概念映像。実際の画面・データではありません。
  </span>
);

// the note belongs to moving images only — a still image is not a concept video
const MediaNote: React.FC<{ project: Project; className?: string }> = ({ project, className }) =>
  project.video ? <ConceptNote className={className} /> : null;

// --- focus discipline ------------------------------------------------------

const useFocusTrap = (active: boolean, ref: React.RefObject<HTMLElement | null>, onClose: () => void) => {
  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el) return;
    const focusables = () =>
      Array.from(
        el.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, video[controls], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((n) => !n.hasAttribute('disabled') && n.tabIndex !== -1);
    const first = focusables()[0];
    const target = el.querySelector<HTMLElement>('[data-autofocus]') ?? first;
    target?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!current || current === firstItem || !el.contains(current)) {
          e.preventDefault();
          lastItem.focus();
        }
      } else if (!current || current === lastItem || !el.contains(current)) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [active, ref, onClose]);
};

// --- the catalogue ---------------------------------------------------------
// an index of plates in type on the left, one stage on the right where the
// selected work is seen large. the stage follows the scroll; choosing a line
// exchanges title, note and poster in a single draw (spec v5 §実績の目次)

const KIND_ORDER: Kind[] = ['work', 'personal', 'oss', 'web', 'practice'];
const INITIAL_PLATE_ID = 'w-vote';

const Work: React.FC<{ leafOpen: boolean }> = ({ leafOpen }) => {
  const [kind, setKind] = useState<'all' | Kind>('all');
  const [scope, setScope] = useState<'all' | Scope>('all');
  const [queryRaw, setQueryRaw] = useState('');
  const [query, setQuery] = useState('');
  const [allPaused, setAllPaused] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [selectedId, setSelectedId] = useState(INITIAL_PLATE_ID);
  const openLeafPage = useCallback((p: Project) => navigate(`/work/${p.id}`, true), []);
  const [stoppedIds, setStoppedIds] = useState<ReadonlySet<string>>(new Set());
  const [autoConsumedIds, setAutoConsumedIds] = useState<ReadonlySet<string>>(new Set());
  const reduceMotion = useReducedMotion();
  const composing = useRef(false);

  // the search reflects 150ms after the input settles — and never mid-composition
  useEffect(() => {
    if (composing.current) return;
    const t = window.setTimeout(() => setQuery(queryRaw), 150);
    return () => window.clearTimeout(t);
  }, [queryRaw]);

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (kind !== 'all' && p.kind !== kind) return false;
      if (scope !== 'all' && p.scope !== scope) return false;
      if (!q) return true;
      const hay = `${p.title} ${plateNo(p.plate)} ${String(p.plate)} ${p.summary}`.toLowerCase();
      return hay.includes(q);
    });
  }, [kind, scope, query]);

  const ordered = useMemo(() => [...filtered].sort((a, b) => a.plate - b.plate), [filtered]);

  // the selection must always be a work that meets the conditions —
  // falling out means the first match takes the stage, at rest
  useEffect(() => {
    if (ordered.length === 0) return;
    if (!ordered.some((p) => p.id === selectedId)) {
      setSelectedId(ordered[0].id);
    }
  }, [ordered, selectedId]);

  const selected = ordered.find((p) => p.id === selectedId) ?? ordered[0] ?? null;

  const scopesInUse = useMemo(() => Array.from(new Set(projects.map((p) => p.scope))) as Scope[], []);
  const count = (k: Kind) => projects.filter((p) => p.kind === k).length;
  const videoCount = useMemo(() => projects.filter((p) => Boolean(p.video)).length, []);
  const filtering = kind !== 'all' || scope !== 'all' || query.trim() !== '';

  const resetFilters = () => {
    setKind('all');
    setScope('all');
    setQueryRaw('');
    setQuery('');
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('#filter-disclosure')?.focus();
    });
  };

  const selectWork = (p: Project) => {
    if (p.id === selectedId) return;
    setTouched(true);
    // the old film stops at once — never resumed by a later click
    setPlayingId(null);
    setSelectedId(p.id);
    // mobile: the index closes after a choice, and focus moves to the title
    if (window.innerWidth < 1100) {
      setIndexOpen(false);
      requestAnimationFrame(() => {
        document.getElementById('stage-title')?.focus({ preventScroll: true });
        document.getElementById('plate-stage')?.scrollIntoView({ block: 'nearest' });
      });
    }
  };

  const stageHeadingRef = useRef<HTMLHeadingElement>(null);

  return (
    <VideoControlContext.Provider value={registry}>
      <section id="work" className="paper" style={{ padding: '28px 0 96px' }}>
        <div className="canvas">
          {/* the chapter opening */}
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="t-section">実績</h2>
            <span className="t-biblio" style={{ color: 'var(--ink-note)' }}>
              {projects.length}件　うち映像{videoCount}件
            </span>
          </div>
          <p className="t-note mt-2" style={{ color: 'var(--ink-note)' }}>
            業務は匿名で掲載。映像はすべてイメージです。
          </p>

          <div className="flex flex-col lg:grid lg:grid-cols-[384px_minmax(0,1fr)] lg:gap-12 mt-4">
            {/* ------- the index column ------- */}
            <div className="order-2 lg:order-1 mt-10 lg:mt-0">
              {/* search — always present */}
              <div className="relative">
                <label htmlFor="plate-search" className="t-note block mb-1.5" style={{ color: 'var(--ink-note)' }}>
                  作品を検索
                </label>
                <div className="relative">
                  <input
                    id="plate-search"
                    type="search"
                    value={queryRaw}
                    onChange={(e) => setQueryRaw(e.target.value)}
                    onCompositionStart={() => { composing.current = true; }}
                    onCompositionEnd={(e) => {
                      composing.current = false;
                      window.setTimeout(() => setQuery((e.target as HTMLInputElement).value), 150);
                    }}
                    className="form-input"
                    style={{ paddingRight: 40, minHeight: 48 }}
                    placeholder="作品名・図版番号"
                    autoComplete="off"
                  />
                  <Search
                    size={16} aria-hidden="true"
                    style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-note)', pointerEvents: 'none' }}
                  />
                </div>
              </div>

              {/* the filter disclosure — one line, opening into fold paper */}
              <button
                type="button"
                id="filter-disclosure"
                className="t-note font-semibold inline-flex items-center gap-2 mt-4"
                style={{ color: 'var(--ink)', minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                aria-expanded={filterOpen}
                aria-controls="filter-panel"
                onClick={() => setFilterOpen((v) => !v)}
              >
                種類・担当範囲を選ぶ
                <ChevronDown size={15} aria-hidden="true" style={{ transform: filterOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }} />
              </button>
              {filterOpen && (
                <div id="filter-panel" className="fold mt-1 p-4 space-y-3" style={{ border: '1px solid var(--line-print)' }}>
                  <div>
                    <span className="t-note font-semibold block mb-2" style={{ color: 'var(--ink-note)' }}>種類</span>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="種類で絞り込む">
                      {(['all', ...KIND_ORDER] as const).map((k) => (
                        <button key={k} type="button" className="chip" data-on={kind === k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                          {k === 'all' ? `すべて ${projects.length}` : `${KIND_LABEL[k].jp} ${count(k)}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="t-note font-semibold block mb-2" style={{ color: 'var(--ink-note)' }}>担当範囲</span>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="担当範囲で絞り込む">
                      <button type="button" className="chip" data-on={scope === 'all'} aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
                        すべて
                      </button>
                      {scopesInUse.map((s) => (
                        <button key={s} type="button" className="chip" data-on={scope === s} aria-pressed={scope === s} title={SCOPE_LABEL[s].hint} onClick={() => setScope(s)}>
                          {SCOPE_LABEL[s].jp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* conditions and count stay visible after the panel closes */}
              {filtering && (
                <p className="t-note mt-3 flex flex-wrap items-center gap-x-4" style={{ color: 'var(--ink-note)' }}>
                  <span>
                    抽出中：
                    {kind !== 'all' && <>種類　{KIND_LABEL[kind as Kind].jp}</>}
                    {kind !== 'all' && scope !== 'all' && '　/　'}
                    {scope !== 'all' && <>担当範囲　{SCOPE_LABEL[scope as Scope].jp}</>}
                    {(kind !== 'all' || scope !== 'all') && query.trim() !== '' && '　/　'}
                    {query.trim() !== '' && <>「{query.trim()}」</>}
                  </span>
                  <button type="button" onClick={resetFilters} className="lnk font-semibold" style={{ minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    条件をすべて解除
                  </button>
                </p>
              )}
              <p aria-live="polite" className="t-note mt-2" style={{ color: 'var(--ink-note)' }}>
                {filtering ? `${ordered.length}件一致` : `${projects.length}件`}
              </p>

              {/* stop control — the one switch for every film */}
              {(reduceMotion ? playingId !== null : true) && (
                <button
                  type="button"
                  onClick={() => {
                    if (playingId !== null || !allPaused) registry.pauseAll();
                    else registry.resumeAll();
                  }}
                  className="t-note font-semibold inline-flex items-center gap-2 mt-2"
                  style={{ color: 'var(--ink)', minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  aria-pressed={allPaused}
                >
                  {playingId !== null || !allPaused ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                  {playingId !== null || !allPaused ? '映像をすべて停止' : '自動再生を許可'}
                </button>
              )}

              {/* the index itself — mobile folds it behind one disclosure */}
              <div className="mt-4 lg:hidden">
                <button
                  type="button"
                  className="t-note font-semibold inline-flex items-center gap-2"
                  style={{ color: 'var(--ink)', minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  aria-expanded={indexOpen}
                  aria-controls="plate-index"
                  onClick={() => setIndexOpen((v) => !v)}
                >
                  {indexOpen ? '目次を閉じる' : '目次を開く'}
                  <ChevronDown size={15} aria-hidden="true" style={{ transform: indexOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }} />
                </button>
              </div>
              <div id="plate-index" className={`${indexOpen ? '' : 'hidden'} lg:block`}>
                {ordered.length === 0 ? (
                  <p className="t-body py-10" style={{ color: 'var(--ink-note)' }}>
                    この条件の作品はありません。
                  </p>
                ) : (
                  <ul className="list-none p-0 m-0" style={{ borderTop: '1px solid var(--line-print)' }}>
                    {ordered.map((p) => {
                      const isSel = p.id === selected?.id;
                      return (
                        <li key={p.id} style={{ borderBottom: '1px solid var(--line-print)' }}>
                          <button
                            type="button"
                            className="plate-index-row"
                            data-selected={isSel}
                            aria-current={isSel ? 'true' : undefined}
                            onClick={() => selectWork(p)}
                          >
                            <img
                              className="row-thumb"
                              src={p.image}
                              alt=""
                              loading="lazy"
                              width={76}
                              height={46}
                            />
                            <span className="t-biblio" style={{ color: isSel ? 'var(--seigreen)' : 'var(--ink-note)', fontSize: 12 }}>
                              {plateNo(p.plate)}
                            </span>
                            <span>
                              <span className="row-title block text-[15px] font-medium leading-snug" style={{ color: 'var(--ink)' }}>
                                {p.title}
                                {isSel && <span className="sr-only">（表示中）</span>}
                              </span>
                              <span className="t-note block mt-0.5" style={{ color: 'var(--ink-note)', fontSize: 13 }}>
                                {KIND_LABEL[p.kind].jp}{p.video ? '　映像' : ''}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {/* a way to jump straight to what was chosen */}
                <a
                  href="#plate-stage"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('plate-stage')?.scrollIntoView({ block: 'start' });
                    stageHeadingRef.current?.focus({ preventScroll: true });
                  }}
                  className="lnk t-note inline-block mt-3"
                >
                  選んだ図版へ
                </a>
              </div>
            </div>

            {/* ------- the stage ------- */}
            <div className="order-1 lg:order-2">
              {selected ? (
                <div id="plate-stage" className="plate-stage" key={selected.id}>
                  <h3
                    id="stage-title"
                    ref={stageHeadingRef}
                    tabIndex={-1}
                    className="t-work-title"
                    style={{ color: 'var(--ink)', outline: 'none' }}
                  >
                    {selected.title}
                  </h3>
                  <div className="mt-4">
                    <figure className="m-0">
                      <PlateMedia
                        project={selected}
                        mode={!touched && selected.id === INITIAL_PLATE_ID ? 'auto' : 'manual'}
                        eager={selected.id === INITIAL_PLATE_ID}
                      />
                      {/* the caption band is sewn to the plate's lower edge */}
                      <figcaption className="caption-band flex flex-wrap items-center gap-x-4 gap-y-1">
                        <Biblio project={selected} />
                        <MediaNote project={selected} className="block" />
                      </figcaption>
                    </figure>
                  </div>
                  <div className="mt-6">
                    {selected.designQuestion ? (
                      <div className="question-block max-w-xl">
                        <p className="t-question" style={{ color: 'var(--ink)' }}>
                          {selected.designQuestion}
                        </p>
                      </div>
                    ) : (
                      <p className="t-body measure" style={{ color: 'var(--ink)' }}>
                        {selected.summary}
                      </p>
                    )}
                    <div className="mt-4">
                      <DetailLink onClick={() => openLeafPage(selected)} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-16">
                  <p className="t-body" style={{ color: 'var(--ink-note)' }}>
                    条件に合う作品がありません。
                  </p>
                  <button type="button" onClick={resetFilters} className="lnk font-semibold mt-2" style={{ minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    条件をすべて解除
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </VideoControlContext.Provider>
  );
};

// --- the leaf --------------------------------------------------------------
// a work's own page. paper, printed composition: the question sits left in
// his voice, the answer in evidence on the right, their tops aligned.
// the plate keeps the same dimensions it had in the catalogue (spec v5)

// the workflow as a printed diagram — numbered steps in ink, no signals
const WorkflowPipeline: React.FC<{ steps: { label: string; note: string }[] }> = ({ steps }) => (
  <ol className="list-none p-0 m-0">
    {steps.map((s, i) => (
      <li
        key={s.label}
        className="relative grid grid-cols-[32px_1fr] gap-3 items-start"
        style={{ paddingBottom: i === steps.length - 1 ? 0 : 18 }}
      >
        {i < steps.length - 1 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute', left: 15, top: 34, bottom: 0, width: 1,
              background: 'var(--line-print)',
            }}
          />
        )}
        <span
          aria-hidden="true"
          className="t-biblio inline-flex items-center justify-center font-semibold"
          style={{
            width: 32, height: 32, borderRadius: '50%',
            border: '1px solid var(--line-input)', color: 'var(--ink)',
            background: 'var(--paper)',
          }}
        >
          {i + 1}
        </span>
        <span>
          <span className="block text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>{s.label}</span>
          <span className="t-note block mt-0.5" style={{ color: 'var(--ink-note)' }}>{s.note}</span>
        </span>
      </li>
    ))}
  </ol>
);

// the leaf's film uses the browser's own controls — every operation is on
// the keyboard already, and seeking is the reader's to command
const LeafMedia: React.FC<{ project: Project }> = ({ project }) => (
  <figure className="m-0">
    <div className="overflow-hidden relative plate-media-frame" style={{ aspectRatio: '16 / 9' }}>
      {project.video ? (
        <video
          src={project.video}
          poster={project.image}
          controls
          playsInline
          preload="metadata"
          className="block w-full h-full object-contain"
          aria-label={`${project.title}の概念映像`}
        />
      ) : project.image ? (
        <img src={project.image} alt="" loading="lazy" className="block w-full h-full object-contain" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="t-note" style={{ color: 'rgba(247,243,233,0.6)' }}>画面非公開</span>
        </div>
      )}
    </div>
    <figcaption className="caption-band flex flex-wrap items-center gap-x-4 gap-y-1">
      <Biblio project={project} />
      <MediaNote project={project} className="block" />
    </figcaption>
  </figure>
);

const LeafBody: React.FC<{
  project: Project;
  titleId?: string;
  closeLeaf: () => void;
  openLeaf: (p: Project) => void;
}> = ({ project, titleId, closeLeaf, openLeaf }) => {
  const idx = PLATE_ORDER.findIndex((p) => p.id === project.id);
  const prev = idx > 0 ? PLATE_ORDER[idx - 1] : null;
  const next = idx < PLATE_ORDER.length - 1 ? PLATE_ORDER[idx + 1] : null;

  return (
    <div className="mx-auto" style={{ maxWidth: 1040, padding: '32px 24px 64px' }}>
      {/* the four blocks in reading order — desktop places them in two
          columns: text on the left axis, evidence on the right axis */}
      <div className="lg:grid lg:grid-cols-[44%_1fr] lg:gap-x-[6%]">
        <header className="lg:col-start-1 lg:row-start-1">
          <h2 id={titleId} className="t-work-title" data-autofocus tabIndex={-1} style={{ color: 'var(--ink)', outline: 'none' }}>
            {project.title}
          </h2>
          <p className="t-body mt-4" style={{ color: 'var(--ink)' }}>{project.role}</p>
          <p className="t-note mt-4 measure" style={{ color: 'var(--ink-note)' }}>{project.summary}</p>
        </header>

        <div className="mt-8 lg:mt-0 lg:col-start-2 lg:row-start-1">
          <LeafMedia project={project} />
        </div>

        <div className="mt-10 lg:mt-12 lg:col-start-1 lg:row-start-2">
          {project.designQuestion && (
            <div className="question-block">
              <p className="t-note font-semibold mb-5" style={{ color: 'var(--bengara)' }}>設計上の問い</p>
              <p className="t-question" style={{ color: 'var(--ink)' }}>{project.designQuestion}</p>
            </div>
          )}
          <div className="mt-8">
            <h3 className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>担当範囲</h3>
            <p className="t-body mt-2" style={{ color: 'var(--ink)' }}>{project.scopeNote}</p>
          </div>
          {project.privateNote && (
            <p className="t-note mt-6 inline-flex items-start gap-1.5" style={{ color: 'var(--ink-note)' }}>
              <Lock size={13} aria-hidden="true" style={{ marginTop: 4, flexShrink: 0 }} />
              {project.privateNote}
            </p>
          )}
        </div>

        <div className="mt-10 lg:mt-12 lg:col-start-2 lg:row-start-2 space-y-10">
          {project.workflow && project.workflow.length > 0 && (
            <div>
              <h3 className="t-note font-semibold mb-5" style={{ color: 'var(--ink-note)' }}>仕組みと工程</h3>
              <WorkflowPipeline steps={project.workflow} />
            </div>
          )}
          {project.highlights.length > 0 && (
            <div>
              <h3 className="t-note font-semibold mb-3" style={{ color: 'var(--ink-note)' }}>作り込んだところ</h3>
              <ul className="list-none p-0 m-0 space-y-2.5">
                {project.highlights.map((h) => (
                  <li key={h} className="t-body flex gap-2.5" style={{ color: 'var(--ink)' }}>
                    <span aria-hidden="true" style={{ color: 'var(--seigreen)', flexShrink: 0 }}>—</span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {project.stack.length > 0 && (
            <div>
              <h3 className="t-note font-semibold mb-3" style={{ color: 'var(--ink-note)' }}>技術構成</h3>
              <dl className="space-y-2">
                {project.stack.map((g) => (
                  <div key={g.label} className="grid grid-cols-[7rem_1fr] gap-2 items-baseline">
                    <dt className="t-note" style={{ color: 'var(--ink-note)' }}>{g.label}</dt>
                    <dd className="t-body" style={{ color: 'var(--ink)', fontSize: 15 }}>{g.items.join('、')}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {project.links.length > 0 && (
            <div>
              <h3 className="t-note font-semibold mb-3" style={{ color: 'var(--ink-note)' }}>公開先</h3>
              <ul className="list-none p-0 m-0 space-y-1">
                {project.links.map((l) => (
                  <li key={l.href + l.label}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="lnk text-[15px] font-medium inline-flex items-center gap-1">
                      {l.label} <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* turning onward — the book continues in both directions */}
      <nav aria-label="前後の図版" className="mt-16 pt-8 grid gap-6 md:grid-cols-2" style={{ borderTop: '1px solid var(--line-print)' }}>
        {prev ? (
          <button
            type="button"
            onClick={() => openLeaf(prev)}
            className="text-left group"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <span className="t-note block" style={{ color: 'var(--ink-note)' }}>‹ 前の図版　{plateNo(prev.plate)}</span>
            <span className="lnk block mt-1 text-[15px] font-semibold">{prev.title}</span>
          </button>
        ) : <span />}
        {next ? (
          <button
            type="button"
            onClick={() => openLeaf(next)}
            className="text-left md:text-right group"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <span className="t-note block" style={{ color: 'var(--ink-note)' }}>次の図版　{plateNo(next.plate)} ›</span>
            <span className="lnk block mt-1 text-[15px] font-semibold">{next.title}</span>
          </button>
        ) : <span />}
      </nav>
      <div className="mt-8">
        <button
          type="button"
          onClick={() => {
            closeLeaf();
            window.setTimeout(() => {
              document.getElementById('contact')?.scrollIntoView({ behavior: 'auto' });
            }, 500);
          }}
          className="lnk text-[15px] font-semibold"
          style={{ minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          この作品について連絡する
        </button>
      </div>
    </div>
  );
};

// --- the leaf overlay: mechanics unchanged from spec v4 ---------------------
// the new page never moves. the departing page alone turns, once, away from
// the reader; at 90° the paper's edge vanishes. the endpaper is the night.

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

  // the endpaper — opening the book. the night bears only the plate number,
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
      <div className="leaf-chrome on-night">
        <button
          type="button"
          onClick={closeLeaf}
          className="inline-flex items-center gap-1.5 text-sm font-semibold"
          style={{ color: 'var(--paper)', minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          <span aria-hidden="true">←</span> 実績にもどる
        </button>
        <p className="t-biblio hidden sm:block" style={{ color: 'rgba(247,243,233,0.72)' }}>
          {plateNo(project.plate)} — 全{PLATE_ORDER.length}図版
        </p>
        <div className="flex items-center gap-1">
          {prevC ? (
            <button
              type="button"
              onClick={() => openLeaf(prevC)}
              disabled={turning}
              aria-label={`前の図版、${prevC.title}`}
              className="inline-flex items-center justify-center"
              style={{ color: 'var(--paper)', minWidth: 44, minHeight: 44, fontSize: 18, opacity: turning ? 0.35 : 1, background: 'none', border: 'none', cursor: 'pointer' }}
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
              className="inline-flex items-center justify-center"
              style={{ color: 'var(--paper)', minWidth: 44, minHeight: 44, fontSize: 18, opacity: turning ? 0.35 : 1, background: 'none', border: 'none', cursor: 'pointer' }}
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
            <span className="t-biblio" style={{ color: 'rgba(247,243,233,0.6)', fontSize: 15, letterSpacing: '0.3em' }}>
              {plateNo(project.plate)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// --- AIとの歩み --------------------------------------------------------------
// the opening fact is his own: a report of "done" that was never run.
// the record beneath it is that incident, set in the same type the leaves
// use — roles on the left, what was handed over on the right, and the
// re-check path marked in bengara (spec v5 §「できました」の後を見せる)

const AISection = () => (
  <section id="ai" className="paper" style={{ padding: '96px 0', borderTop: '1px solid var(--line-print)' }}>
    <div className="canvas">
      <div className="lg:grid lg:grid-cols-[384px_minmax(0,1fr)] lg:gap-12">
        <div>
          <h2 className="t-section">AIとの歩み</h2>
          <p className="t-body measure mt-5" style={{ color: 'var(--ink)' }}>
            答えの精度がまだ低かった頃から、生成AIを仕事に取り入れてきました。
            いまは毎日、複数のAIに役割を分けて開発しています。
          </p>
          <p className="t-note mt-4" style={{ color: 'var(--ink-note)' }}>
            生成AIの利用は約3年。10以上のAIサービスを使い分け、AIの動作を確認する自作のフックは75以上。
          </p>
        </div>

        <div className="mt-10 lg:mt-0">
          {/* the incident, in his own words — then the shape of what he does about it */}
          <p className="t-question measure" style={{ color: 'var(--ink)' }}>
            AIが実際には実行していない作業を「完了」と報告したことがありました。
          </p>
          <p className="t-body measure mt-4" style={{ color: 'var(--ink)' }}>
            それ以来、報告を実行記録と照らし合わせる仕組みを毎日使っています。
            同じAIに自分の作ったものを確かめさせない——作る役と確かめる役を分けるのが基本です。
          </p>

          {/* the verification record — how a piece of work actually closes */}
          <div className="vrecord mt-10" aria-label="確認の記録の例">
            <div className="vrecord-row">
              <span className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>ALが決める条件</span>
              <span className="t-body" style={{ color: 'var(--ink)' }}>
                何が起きたら正しくて、何が起きたら間違いかを、実装の前に決めます。
              </span>
            </div>
            <div className="vrecord-row">
              <span className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>調べる役</span>
              <span className="t-body" style={{ color: 'var(--ink)' }}>
                失敗しうるパターンを洗い出し、確かめるべき条件を挙げます。
              </span>
            </div>
            <div className="vrecord-row">
              <span className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>作る役</span>
              <span className="t-body" style={{ color: 'var(--ink)' }}>
                実装し、完了を報告します。<span style={{ color: 'var(--ink-note)' }}>——あるとき、実行していない作業が「完了」と報告されました。</span>
              </span>
            </div>
            <div className="vrecord-row">
              <span className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>確かめる役</span>
              <span className="t-body" style={{ color: 'var(--ink)' }}>
                作る役とは別のAIが、同じ条件で実行します。報告ではなく記録を見ます。
              </span>
            </div>
            <div className="vrecord-row">
              <span className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>ALが照合する</span>
              <span className="t-body" style={{ color: 'var(--ink)' }}>
                報告と実行記録がずれていたら、<span className="recheck-mark">再確認</span>——作る役へ戻します。
                直った後も、ずれていた記録は残します。
              </span>
            </div>
          </div>
          <p className="t-note mt-3" style={{ color: 'var(--ink-note)' }}>
            実行記録は非公開の業務に紐づくため掲載していません。仕組み自体は公開している図版（devin-harnessなど）で読めます。
          </p>

          {/* the journey so far */}
          <h3 className="t-work-title mt-14" style={{ color: 'var(--ink)', fontSize: 24 }}>これまで</h3>
          <ol className="list-none p-0 m-0 mt-6">
            {aiTimeline.map((t) => (
              <li key={t.when + t.text} className="grid grid-cols-[5.5rem_1fr] gap-3 items-baseline py-2.5" style={{ borderBottom: '1px solid var(--line-print)' }}>
                <span className="t-biblio" style={{ color: 'var(--ink-note)' }}>{t.when}</span>
                <span className="t-body" style={{ color: 'var(--ink)', fontSize: 15, lineHeight: '27px' }}>{t.text}</span>
              </li>
            ))}
          </ol>

          {/* how he works with them */}
          <h3 className="t-work-title mt-14" style={{ color: 'var(--ink)', fontSize: 24 }}>AIとの働き方</h3>
          <div className="mt-4">
            {aiPractices.map((p) => (
              <div key={p.title} className="py-5" style={{ borderBottom: '1px solid var(--line-print)' }}>
                <h4 className="t-signature" style={{ color: 'var(--ink)' }}>{p.title}</h4>
                <p className="t-body measure mt-2" style={{ color: 'var(--ink)', fontSize: 15, lineHeight: '28px' }}>
                  {p.text}
                </p>
              </div>
            ))}
          </div>

          {/* the instruments */}
          <h3 className="t-work-title mt-14" style={{ color: 'var(--ink)', fontSize: 24 }}>使い分けているAI</h3>
          <ul className="list-none p-0 m-0 mt-4">
            {aiServices.map((s) => (
              <li key={s.name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3" style={{ borderBottom: '1px solid var(--line-print)' }}>
                <span className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>{s.name}</span>
                <span className="t-note" style={{ color: 'var(--ink-note)' }}>{s.note}</span>
              </li>
            ))}
          </ul>

          <a
            href={X_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-4 mt-10 p-5"
            style={{ border: '1px solid var(--line-input)', textDecoration: 'none', color: 'var(--ink)' }}
          >
            <span className="flex items-center gap-4">
              <span className="w-10 h-10 flex items-center justify-center shrink-0" style={{ border: '1px solid var(--line-input)' }}>
                <XLogo />
              </span>
              <span>
                <span className="block text-[15px] font-semibold">@Kagura_AL_AI</span>
                <span className="t-note block mt-0.5" style={{ color: 'var(--ink-note)' }}>
                  個人開発の記録、AIサービスを実際に使った感想とその本質を発信しています
                </span>
              </span>
            </span>
            <ArrowUpRight size={16} className="shrink-0" style={{ color: 'var(--seigreen)' }} />
          </a>
        </div>
      </div>
    </div>
  </section>
);

// --- 私について ---------------------------------------------------------------

const SKILL_GROUPS: [string, string][] = [
  ['開発言語', 'TypeScript、JavaScript'],
  ['Web開発', 'Next.js、React、Node.js'],
  ['データ・基盤', 'Supabase、Vercel、Upstash Redis、Google APIs、WordPress'],
  ['テスト', 'Vitest、Playwright'],
  ['AI開発', 'Claude Code、Codex、MCP、Gemini Live API'],
  ['制作', 'Figma、Canva、Premiere Pro'],
];

const About = () => (
  <section id="about" className="paper" style={{ padding: '96px 0', borderTop: '1px solid var(--line-print)' }}>
    <div className="canvas">
      <h2 className="t-section">私について</h2>
      <p className="t-question measure mt-6" style={{ color: 'var(--ink)', fontSize: 20, lineHeight: '33px' }}>
        AIに出会って10年。いまはAIとチームを組んで、毎日開発しています。
      </p>
      <div className="lg:grid lg:grid-cols-[384px_minmax(0,1fr)] lg:gap-12 mt-10">
        <div>
          <dl className="space-y-3.5">
            {[
              ['名前', 'AL'],
              ['年齢', '22'],
              ['職業', 'AI駆動開発のエンジニア\u2060（業務委託）'],
              ['拠点', 'Tokyo, Japan'],
              ['言語', '日本語・英語（英検準1級）'],
              ['趣味', 'FPS、スポーツ観戦、映画、アウトドア'],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[4.5rem_1fr] gap-2 items-baseline">
                <dt className="t-note font-semibold" style={{ color: 'var(--ink-note)' }}>{k}</dt>
                <dd className="text-[15px]" style={{ color: 'var(--ink)' }}>{v}</dd>
              </div>
            ))}
          </dl>
          <h3 className="t-note font-semibold mt-10 mb-3" style={{ color: 'var(--ink-note)' }}>スキル</h3>
          <dl className="space-y-2.5">
            {SKILL_GROUPS.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[4.5rem_1fr] gap-2 items-baseline">
                <dt className="t-note" style={{ color: 'var(--ink-note)' }}>{k}</dt>
                <dd className="text-[15px]" style={{ color: 'var(--ink)' }}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-10 lg:mt-1 space-y-10">
          <div>
            <h3 className="t-note font-semibold pb-2" style={{ color: 'var(--ink-note)', borderBottom: '1px solid var(--line-print)' }}>ここまでの道</h3>
            <div className="space-y-4 mt-4 measure">
              <p className="t-body" style={{ color: 'var(--ink)' }}>
                きっかけは、YouTubeでTransformer——いまの生成AIの土台——の仕組みを知ったことでした。答えの精度がまだ低かった頃から触り続け、AI×エンジニアのオンラインスクールで学び、Web制作の仕事から実務を始めました。
              </p>
              <p className="t-body" style={{ color: 'var(--ink)' }}>
                いまはWebサービス運営会社で業務委託のAIエンジニアとして、社内のWebアプリや業務の自動化を企画から運用まで担当し、組織へのAI導入も進めています。利用者の要望をその日のうちに直して、5日間で初版から9版まで公開したこともあります。
              </p>
              <p className="t-body" style={{ color: 'var(--ink)' }}>
                一番大切にしているのは「確かめる」ことです。AIが実行していない作業を「完了」と報告したことがあって以来、報告を実行記録と照らし合わせる仕組みを毎日使っています。速く作ることと、正しく届けることを、両立させたいと思っています。
              </p>
            </div>
          </div>
          <div>
            <h3 className="t-note font-semibold pb-2" style={{ color: 'var(--ink-note)', borderBottom: '1px solid var(--line-print)' }}>やってきたことと、引き受けられる仕事</h3>
            <p className="t-body measure mt-4" style={{ color: 'var(--ink)', fontSize: 15, lineHeight: '27px' }}>
              企画から運用まで一人で届けられます。フロントエンド・バックエンド・運用のすべての工程を、AIのチームと一緒に。
            </p>
            <ul className="list-none p-0 m-0 mt-5 space-y-6">
              {([
                {
                  t: '社内Webアプリの企画・設計・実装・運用',
                  e: ['Next.jsとSupabaseで作り運用しています。フロントエンドからデータベース・認証まで一人で担当しました。'],
                  refs: [['図版01', 'w-vote', '情報検索・意思決定支援アプリ'], ['図版04', 'w-visualization', '社内業務可視化Webアプリ'], ['図版06', 'w-media', '音声・動画コンテンツの制作支援']],
                },
                {
                  t: '業務の自動化——収集・集計・配信の仕組みづくり',
                  e: ['情報の収集・検証・配信を支える自動化や、勤怠・日報の自動記録など。'],
                  refs: [['図版02', 'w-ai-news', '情報収集・検証・配信支援の自動化'], ['図版10', 'p-kintai', '勤怠・日報の自動記録アプリ']],
                },
                {
                  t: 'AI駆動開発の環境づくり',
                  e: ['複数のAIに役割を分けて開発する環境、AIの実行を検証する仕組み、ブラウザを操作するエージェントを自作し、日々使っています。同じ形を導入できます。'],
                  refs: [['図版08', 'p-devin-harness', 'devin-harness'], ['図版11', 'p-agent-env', '複数のAIが分担して開発する環境'], ['図版12', 'p-browser-agent', 'browser-agent']],
                },
                {
                  t: '生成AIの導入支援と、社内での活用設計',
                  e: ['社内の生成AI活用推進を担当しています。商談を支援するリアルタイムAIの試作も。'],
                  refs: [['図版07', 'w-ai-adoption', '社内の生成AI活用推進'], ['図版05', 'w-meeting', '商談を支援するリアルタイムAIツール']],
                },
                {
                  t: 'Web制作——LP・ブログ・小規模サイト',
                  e: ['5件の制作実績。再現の制作で組み方の引き出しを蓄積しています。'],
                  refs: [['図版15〜19', 'web-jiwa', '制作実績の最初の図版'], ['図版20〜24', 'pr-apple', '再現の制作の最初の図版']],
                },
              ] as { t: string; e: string[]; refs: [string, string, string][] }[]).map((item) => (
                <li key={item.t}>
                  <p className="t-body flex gap-2.5" style={{ color: 'var(--ink)', fontSize: 15, lineHeight: '26px', fontWeight: 500 }}>
                    <span aria-hidden="true" style={{ color: 'var(--seigreen)', flexShrink: 0 }}>—</span>
                    {item.t}
                  </p>
                  <p className="t-note mt-1.5" style={{ color: 'var(--ink-note)', fontSize: 13.5, lineHeight: '24px', paddingLeft: 20 }}>
                    {item.e[0]}
                  </p>
                  <p className="t-note mt-1 flex flex-wrap gap-x-3 gap-y-1" style={{ paddingLeft: 20 }}>
                    {item.refs.map(([label, id, cap]) => (
                      <a
                        key={id + label}
                        href={`/work/${id}`}
                        onClick={(ev) => { ev.preventDefault(); navigate(`/work/${id}`, true); }}
                        className="plate-ref"
                        style={{ color: 'var(--seigreen)', fontSize: 13, textDecoration: 'none', borderBottom: '1px solid rgba(18,99,94,0.4)' }}
                        aria-label={`${label}を開く——${cap}`}
                      >
                        {label}
                      </a>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="t-note font-semibold pb-2" style={{ color: 'var(--ink-note)', borderBottom: '1px solid var(--line-print)' }}>English</h3>
            <p className="t-body mt-4" style={{ color: 'var(--ink-note)', maxWidth: '42em', fontSize: 15, lineHeight: '28px' }}>
              I am a 22-year-old engineer who builds with a team of AIs, each given its own role. Three years ago I started with AI when its answers were still unreliable; today I work as a contract AI engineer, shipping internal web apps and automation end to end. What I care about most is verification: I check what the AI claims it did against the execution record before I call anything done.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
);

// --- お問い合わせ -------------------------------------------------------------
// printed form discipline: labels always visible, 1px ink borders, errors
// carry their reasons, the paper never ends before the answer (spec v5)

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
      setMsg({ type: 'error', text: '送信できませんでした。入力内容は残っています。もう一度お試しください。' });
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" className="paper" style={{ padding: '96px 0 112px', borderTop: '1px solid var(--line-print)' }}>
      <div className="canvas">
        <div className="lg:grid lg:grid-cols-[384px_minmax(0,1fr)] lg:gap-12">
          <div>
            <h2 className="t-section">お問い合わせ</h2>
            <p className="t-body measure mt-5" style={{ color: 'var(--ink)' }}>
              採用・面談のご連絡、Webアプリ開発や業務自動化のご相談など、お気軽にご連絡ください。
            </p>
          </div>

          <form className="w-full mt-10 lg:mt-0" style={{ maxWidth: 640 }} onSubmit={handleSubmit}>
            <div className="space-y-6">
              <div>
                <label htmlFor="name" className="t-note font-semibold block mb-1.5" style={{ color: 'var(--ink)' }}>
                  お名前<span style={{ color: 'var(--ink-note)' }}>（必須）</span>
                </label>
                <input type="text" id="name" name="name" required className="form-input" placeholder="山田 太郎" />
              </div>
              <div>
                <label htmlFor="email" className="t-note font-semibold block mb-1.5" style={{ color: 'var(--ink)' }}>
                  メールアドレス<span style={{ color: 'var(--ink-note)' }}>（必須）</span>
                </label>
                <input type="email" id="email" name="email" required className="form-input" placeholder="you@example.com" />
              </div>
              <div>
                <label htmlFor="message" className="t-note font-semibold block mb-1.5" style={{ color: 'var(--ink)' }}>
                  お問い合わせ内容<span style={{ color: 'var(--ink-note)' }}>（必須）</span>
                </label>
                <textarea
                  id="message" name="message" required rows={6}
                  className="form-input"
                  style={{ minHeight: 168, resize: 'vertical' }}
                  placeholder="ご用件をお聞かせください"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-7">
              <button type="submit" disabled={sending} className="btn-primary" style={{ opacity: sending ? 0.55 : 1 }}>
                {sending ? '送信しています…' : 'メッセージを送信'}
              </button>
              <button
                type="reset"
                className="t-note font-semibold"
                style={{ color: 'var(--ink-note)', minHeight: 44, background: 'none', border: 'none', cursor: 'pointer' }}
              >
                入力をクリア
              </button>
            </div>
            {msg && (
              <p
                aria-live="polite"
                className="text-[15px] font-semibold flex items-center gap-2 mt-4"
                style={{ color: msg.type === 'success' ? 'var(--seigreen)' : 'var(--bengara)' }}
              >
                {msg.type === 'success' && <Check size={16} aria-hidden="true" />}
                {msg.text}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
};

// --- the back cover -----------------------------------------------------------
// the paper ends and the same sky continues once, briefly — the book closes.
// the same bright star is never placed twice (spec v5)

const BackCover = () => (
  <footer className="backcover on-night" aria-label="裏表紙">
    <div
      className="cover-sky" aria-hidden="true"
      style={{ ['--sky-img' as string]: SKY_IMG, backgroundPosition: 'center 78%', animation: 'none' }}
    />
    <div
      aria-hidden="true"
      style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(180deg, rgba(11,21,36,0.5) 0%, rgba(11,21,36,0.1) 60%, rgba(11,21,36,0.4) 100%)',
      }}
    />
    <div
      className="canvas relative flex flex-wrap items-center gap-x-8 gap-y-3"
      style={{ paddingTop: 44, paddingBottom: 44, minHeight: 128 }}
    >
      <span className="font-semibold text-[15px]" style={{ fontFamily: 'var(--font-serif)', color: 'var(--paper)' }}>AL</span>
      <span className="flex items-center gap-3">
        <a
          href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="X（@Kagura_AL_AI）"
          className="inline-flex items-center justify-center"
          style={{ width: 44, height: 44, color: 'var(--paper)', border: '1px solid rgba(247,243,233,0.4)' }}
        >
          <XLogo size={14} />
        </a>
        <a
          href={GITHUB_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub"
          className="inline-flex items-center justify-center"
          style={{ width: 44, height: 44, color: 'var(--paper)', border: '1px solid rgba(247,243,233,0.4)' }}
        >
          <Github size={15} />
        </a>
      </span>
      <a
        href="#intro"
        onClick={scrollToId('intro')}
        className="t-note font-semibold"
        style={{ color: 'rgba(247,243,233,0.85)', textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}
      >
        表紙へ
      </a>
      <div className="w-full mt-3 pt-3" style={{ borderTop: '1px solid rgba(247,243,233,0.18)' }}>
        <p className="t-note" style={{ color: 'rgba(247,243,233,0.72)' }}>
          奥付——この図録は、ALがAIに役割を分けて制作したものです。設計の役、実装の役、検証の役。
          頁の捲れ方も、この文章も、その協働で生まれました。
        </p>
      </div>
      <p className="t-note ml-auto" style={{ color: 'rgba(247,243,233,0.6)' }}>
        &copy; {new Date().getFullYear()} AL — 深夜の開発図録
      </p>
    </div>
  </footer>
);

// --- the book -----------------------------------------------------------------

const App = () => {
  const leafId = useLeafRoute();
  const leafProject = leafId ? projects.find((p) => p.id === leafId) ?? null : null;

  // an unknown page address folds back to the catalogue
  useEffect(() => {
    if (leafId && !leafProject) navigate('/');
  }, [leafId, leafProject]);

  return (
    <div className="min-h-screen">
      <div className="world-sky" aria-hidden="true">
        <div className="world-sky-img" style={{ ['--sky-img' as string]: SKY_IMG }} />
        <div className="world-sky-veil" />
        {TWINKLES.map((s, i) => (
          <span
            key={i}
            aria-hidden="true"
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
        <Cover />
        <Work leafOpen={leafProject !== null} />
        <NightBand pos="center 68%" />
        <AISection />
        <NightBand pos="center 22%" />
        <About />
        <NightBand pos="center 45%" />
        <Contact />
      </main>
      <BackCover />
      {leafProject && createPortal(<LeafOverlay project={leafProject} />, document.body)}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
