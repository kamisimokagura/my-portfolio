import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Github, ChevronDown, X as Close, Lock, Play } from 'lucide-react';
import {
  projects, KIND_LABEL, SCOPE_LABEL, aiStats, aiTimeline, aiServices, aiPractices,
  type Project, type Kind, type Scope,
} from './data';

type ContactSubmitMessage = { type: 'success' | 'error'; text: string };

const X_URL = 'https://x.com/Kagura_AL_AI';
const GITHUB_URL = 'https://github.com/kamisimokagura';

// ---------------------------------------------------------------------------
// Design tokens — "evidence engineering": deep navy, verification green,
// dense information, every claim backed by something visible.
// ---------------------------------------------------------------------------

const T = {
  bg: '#070b14',
  panel: '#0d1524',
  panel2: '#111c30',
  line: '#1c2942',
  lineSoft: '#152034',
  ink: '#e8eef7',
  dim: '#93a1b8',
  faint: '#5c6b84',
  verify: '#34d399',
  build: '#38bdf8',
  ai: '#a78bfa',
  amber: '#fbbf24',
};

// The X logo is not in this lucide version, so draw it.
const XLogo = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const SCOPE_COLOR: Record<Scope, string> = {
  fullstack: `border-emerald-400/50 text-emerald-300`,
  frontend: 'border-sky-400/50 text-sky-300',
  backend: 'border-amber-400/50 text-amber-300',
  tooling: 'border-violet-400/50 text-violet-300',
  cms: 'border-rose-400/50 text-rose-300',
  media: 'border-orange-400/50 text-orange-300',
  prototype: 'border-gray-400/50 text-gray-300',
  enablement: 'border-pink-400/50 text-pink-300',
};

const ScopeBadge = ({ scope }: { scope: Scope }) => (
  <span className={`inline-flex items-center gap-1.5 border rounded-full px-2.5 py-0.5 text-[10px] tracking-[0.1em] uppercase ${SCOPE_COLOR[scope]}`}>
    {SCOPE_LABEL[scope].en}
  </span>
);

// --- Nav ---

const SECTIONS = [
  { id: 'intro', label: 'Intro' },
  { id: 'work', label: 'Work' },
  { id: 'ai', label: 'AI' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

const scrollToId = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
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
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed top-0 left-0 w-full z-50 border-b"
      style={{
        background: 'rgba(7,11,20,0.82)',
        backdropFilter: 'blur(14px)',
        borderColor: T.lineSoft,
      }}
    >
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 h-14 flex justify-between items-center">
        <a href="#intro" onClick={scrollToId('intro')} className="flex items-center gap-3 group">
          <span className="w-7 h-7 rounded-md flex items-center justify-center text-[13px] font-bold text-black grotesk" style={{ background: T.verify }}>A</span>
          <span className="grotesk font-bold tracking-tight text-[17px]" style={{ color: T.ink }}>AL<span style={{ color: T.verify }}>.</span></span>
          <span className="hidden md:inline mono text-[10px] tracking-[0.18em] uppercase" style={{ color: T.faint }}>AI-driven engineer</span>
        </a>
        <ul className="flex gap-1 md:gap-2 mono text-[10px] md:text-[11px] tracking-[0.14em] uppercase">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={scrollToId(s.id)}
                className="block px-2.5 md:px-3.5 py-2 rounded-md transition-colors"
                style={{
                  color: active === s.id ? T.verify : T.dim,
                  background: active === s.id ? 'rgba(52,211,153,0.08)' : 'transparent',
                }}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </motion.nav>
  );
};

// --- Hero: the build-verify loop is the signature visual ---
// It draws his actual methodology: split the work across AI agents,
// verify by machine, ship, feed back. Not a stock illustration — the
// diagram IS the claim.

const LoopDiagram = () => {
  // rect-left x positions; each node box is 124 wide, 92 high, centered on y=150
  const xs = [16, 216, 416, 616];
  const meta = [
    { label: '企画', sub: 'PLAN', color: T.build, note: '要件を整理する' },
    { label: '実装', sub: 'BUILD', color: T.ai, note: 'AIに任せて並行で' },
    { label: '検証', sub: 'VERIFY', color: T.verify, note: 'テストと機械の目' },
    { label: '公開', sub: 'SHIP', color: T.amber, note: '本番運用まで' },
  ];
  const y = 150;
  const h = 92;
  const top = y - h / 2;
  const bottom = y + h / 2;
  const verifyX = xs[2];
  const buildX = xs[1];
  const shipRight = xs[3] + 124;
  const planCenter = xs[0] + 62;
  return (
    <div className="relative w-full select-none" aria-hidden="true">
      <svg viewBox="0 0 756 300" className="w-full">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={T.line} />
          </marker>
          <marker id="arrG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={T.verify} />
          </marker>
          <marker id="arrR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#f87171" />
          </marker>
        </defs>

        {/* forward edges */}
        {[0, 1, 2].map((i) => (
          <line key={`e${i}`} x1={xs[i] + 124} y1={y} x2={xs[i + 1] - 8} y2={y} stroke={T.line} strokeWidth="1.5" markerEnd="url(#arr)" />
        ))}

        {/* feedback: verify -> build (fix loop) */}
        <path
          d={`M ${verifyX + 62} ${bottom} C ${verifyX + 62} ${bottom + 48} ${buildX + 62} ${bottom + 48} ${buildX + 62} ${bottom + 4}`}
          fill="none" stroke="#f87171" strokeWidth="1.5" strokeDasharray="4 5" opacity="0.75" markerEnd="url(#arrR)"
        />
        <text x={(verifyX + buildX) / 2 + 62} y={bottom + 42} textAnchor="middle" fontSize="10" fill="#f87171" opacity="0.9" fontFamily="ui-monospace,monospace">fail → 直して再検証</text>

        {/* feedback: ship -> plan (operations) */}
        <path
          d={`M ${xs[3] + 62} ${bottom} C ${xs[3] + 62} 288 ${planCenter} 288 ${planCenter} ${bottom + 4}`}
          fill="none" stroke={T.verify} strokeWidth="1.5" strokeDasharray="4 5" opacity="0.6" markerEnd="url(#arrG)"
        />
        <text x="378" y="282" textAnchor="middle" fontSize="10" fill={T.verify} opacity="0.9" fontFamily="ui-monospace,monospace">運用で見つけた要望を次の企画へ</text>

        {/* flowing particles along the forward path */}
        {[0, 1.3, 2.6].map((begin) => (
          <circle key={begin} r="3.5" fill={T.build} opacity="0.9">
            <animateMotion dur="4s" begin={`${begin}s`} repeatCount="indefinite" path={`M ${xs[0] + 124} ${y} L ${shipRight - 6} ${y}`} />
          </circle>
        ))}
        {/* red particle on fix loop */}
        <circle r="3" fill="#f87171" opacity="0.8">
          <animateMotion dur="3s" begin="0.8s" repeatCount="indefinite" path={`M ${verifyX + 62} ${bottom} C ${verifyX + 62} ${bottom + 48} ${buildX + 62} ${bottom + 48} ${buildX + 62} ${bottom + 4}`} />
        </circle>

        {/* nodes */}
        {meta.map((n, i) => (
          <g key={n.sub}>
            <rect x={xs[i]} y={top} width={124} height={h} rx="12" fill={T.panel} stroke={T.line} strokeWidth="1.5" />
            <rect x={xs[i]} y={top} width={124} height={h} rx="12" fill="none" stroke={n.color} strokeWidth="1.5" opacity="0.45" />
            <text x={xs[i] + 62} y={top + 32} textAnchor="middle" fontSize="19" fontWeight="700" fill={n.color} fontFamily="'Zen Kaku Gothic New',sans-serif">{n.label}</text>
            <text x={xs[i] + 62} y={top + 52} textAnchor="middle" fontSize="10" letterSpacing="2" fill={T.faint} fontFamily="ui-monospace,monospace">{n.sub}</text>
            <text x={xs[i] + 62} y={top + 75} textAnchor="middle" fontSize="10.5" fill={T.dim} fontFamily="'Zen Kaku Gothic New',sans-serif">{n.note}</text>
          </g>
        ))}

        {/* parallel-agent lanes inside BUILD */}
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={buildX + 37 + i * 25} cy={top + 10} r="2.5" fill={T.ai}>
            <animate attributeName="opacity" values="1;0.2;1" dur={`${1.1 + i * 0.35}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <p className="mono text-center text-[10px] tracking-[0.2em] uppercase mt-1" style={{ color: T.faint }}>
        AIが作る — 機械が確かめる — 私は判断する
      </p>
    </div>
  );
};

const Hero = () => (
  <section id="intro" className="min-h-screen w-full flex flex-col justify-center px-5 md:px-10 pt-24 pb-14 relative overflow-hidden" style={{ background: T.bg }}>
    {/* subtle grid backdrop */}
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        backgroundImage: `linear-gradient(${T.lineSoft} 1px, transparent 1px), linear-gradient(90deg, ${T.lineSoft} 1px, transparent 1px)`,
        backgroundSize: '72px 72px',
        maskImage: 'radial-gradient(ellipse 90% 80% at 50% 30%, black 30%, transparent 75%)',
        opacity: 0.5,
      }}
    />
    <div className="max-w-[1400px] mx-auto w-full relative z-10 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
      <div className="lg:col-span-6">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.7 }} className="mono text-[11px] tracking-[0.28em] uppercase mb-7 flex items-center gap-3" style={{ color: T.verify }}>
          <span className="inline-block w-8 h-px" style={{ background: T.verify }} />
          AL — AI駆動開発のエンジニア
        </motion.p>
        {['作る役と、', '確かめる役を、', '分ける。'].map((line, i) => (
          <div key={line} className="overflow-hidden">
            <motion.h1
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.9, delay: 0.25 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="text-[13.5vw] sm:text-[11vw] lg:text-[4.6rem] xl:text-[5.4rem] leading-[1.12] font-bold tracking-tight jp-display"
              style={{ color: i === 2 ? T.verify : T.ink }}
            >
              {line}
            </motion.h1>
          </div>
        ))}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }} className="mt-8 max-w-xl">
          <p className="text-[15px] md:text-base leading-[1.9]" style={{ color: T.dim }}>
            複数のAIエージェントに実装を任せ、テストと検証の仕組みで裏付けを取りながら、
            企画から本番運用まで一人で届ける。それが私の開発の形です。
          </p>
          <p className="mt-2.5 text-xs leading-relaxed mono" style={{ color: T.faint }}>
            I split work across AI agents, verify by machine, and ship from idea to production.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#work" onClick={scrollToId('work')} className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold transition-transform hover:-translate-y-0.5" style={{ background: T.verify, color: '#052e22' }}>
              実績を見る <ChevronDown className="w-4 h-4" />
            </a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm border transition-colors" style={{ borderColor: T.line, color: T.dim }}>
              <Github size={16} /> GitHub
            </a>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6, duration: 1 }}
        className="lg:col-span-6 rounded-2xl border p-5 md:p-8"
        style={{ background: `linear-gradient(160deg, ${T.panel}, ${T.bg})`, borderColor: T.line }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="mono text-[10px] tracking-[0.22em] uppercase" style={{ color: T.dim }}>how I ship — 開発の型</span>
          <span className="flex items-center gap-1.5 mono text-[10px]" style={{ color: T.verify }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: T.verify }} />
            loop running
          </span>
        </div>
        <LoopDiagram />
      </motion.div>
    </div>

    {/* stat strip */}
    <motion.dl
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.1, duration: 0.8 }}
      className="max-w-[1400px] mx-auto w-full relative z-10 mt-12 grid grid-cols-2 md:grid-cols-4 gap-px rounded-xl overflow-hidden border"
      style={{ background: T.lineSoft, borderColor: T.line }}
    >
      {aiStats.map((s) => (
        <div key={s.label} className="px-5 py-5" style={{ background: T.panel }}>
          <dd className="grotesk text-3xl md:text-4xl font-bold tabular-nums" style={{ color: T.ink }}>{s.value}</dd>
          <dd className="mt-1.5 text-[11px] leading-snug" style={{ color: T.dim }}>{s.label}</dd>
        </div>
      ))}
    </motion.dl>
  </section>
);

// --- Work ---

const KIND_ORDER: Kind[] = ['work', 'personal', 'oss', 'web', 'practice'];

const KIND_COLOR: Record<Kind, string> = {
  work: T.verify,
  personal: T.build,
  oss: T.ai,
  web: T.amber,
  practice: T.faint,
};

// Inline media: autoplay the concept video where one exists, otherwise the
// screenshot. Videos make the work imaginable — that is the point of this redesign.
const CardMedia = ({ project }: { project: Project }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!project.video || !videoRef.current) return;
    const el = videoRef.current;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [project.video]);

  if (project.video) {
    return (
      <video
        ref={videoRef}
        src={project.video}
        poster={project.image}
        muted
        loop
        playsInline
        preload="metadata"
        className="w-full aspect-video object-cover"
        aria-label={`${project.title} のイメージ動画`}
      />
    );
  }
  if (project.image) {
    return <img src={project.image} alt="" loading="lazy" className="w-full aspect-video object-cover" />;
  }
  // projects without visuals yet: quiet placeholder in the grid texture
  return (
    <div className="w-full aspect-video flex items-center justify-center" style={{ background: `repeating-linear-gradient(45deg, ${T.panel} 0 12px, ${T.bg} 12px 24px)` }}>
      <span className="mono text-[10px] tracking-[0.2em] uppercase" style={{ color: T.faint }}>visual in progress</span>
    </div>
  );
};

const ProjectCard: React.FC<{ project: Project; index: number; onOpen: (p: Project) => void }> = ({ project, index, onOpen }) => (
  <motion.li layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.4 }}>
    <button
      type="button"
      onClick={() => onOpen(project)}
      className="group w-full text-left rounded-xl border overflow-hidden transition-all duration-300 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 h-full flex flex-col"
      style={{
        background: T.panel,
        borderColor: T.line,
        ['--tw-ring-color' as string]: T.verify,
      }}
    >
      <div className="relative overflow-hidden border-b" style={{ borderColor: T.lineSoft }}>
        <div className="transition-transform duration-500 group-hover:scale-[1.03]">
          <CardMedia project={project} />
        </div>
        {project.video && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] mono backdrop-blur-md" style={{ background: 'rgba(7,11,20,0.75)', color: T.verify, border: `1px solid ${T.line}` }}>
            <Play size={9} fill="currentColor" /> イメージ動画
          </span>
        )}
        {project.privateNote && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] mono backdrop-blur-md" style={{ background: 'rgba(7,11,20,0.75)', color: T.faint, border: `1px solid ${T.line}` }}>
            <Lock size={9} /> 画面非公開
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col gap-3 flex-1">
        <div className="flex items-center gap-2.5 mono text-[10px] tracking-[0.14em] uppercase" style={{ color: T.faint }}>
          <span className="tabular-nums">{String(index + 1).padStart(2, '0')}</span>
          <span className="w-3 h-px" style={{ background: T.line }} />
          <span style={{ color: KIND_COLOR[project.kind] }}>{KIND_LABEL[project.kind].jp}</span>
          <span className="w-3 h-px" style={{ background: T.line }} />
          <span>{project.period}</span>
        </div>
        <h3 className="text-lg md:text-xl font-bold leading-snug jp-display transition-colors" style={{ color: T.ink }}>
          {project.title}
        </h3>
        <p className="text-[13px] leading-relaxed flex-1" style={{ color: T.dim }}>{project.summary}</p>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <ScopeBadge scope={project.scope} />
          {project.stack.flatMap((g) => g.items).slice(0, 3).map((t) => (
            <span key={t} className="text-[10px] mono px-2 py-0.5 rounded border" style={{ color: T.faint, borderColor: T.lineSoft, background: T.bg }}>{t}</span>
          ))}
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] mono transition-colors group-hover:text-white" style={{ color: T.dim }}>
            detail <ArrowUpRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </button>
  </motion.li>
);

const ProjectModal: React.FC<{ project: Project | null; onClose: () => void }> = ({ project, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-8"
          style={{ background: 'rgba(4,6,12,0.85)', backdropFilter: 'blur(6px)' }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.article
            role="dialog" aria-modal="true" aria-labelledby="project-title"
            className="relative w-full md:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-xl md:rounded-xl border"
            style={{ background: T.panel, borderColor: T.line }}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {project.video ? (
              <figure className="w-full" style={{ background: T.bg }}>
                <video src={project.video} poster={project.image} autoPlay muted loop playsInline className="w-full aspect-video" aria-label={`${project.title} のイメージ動画`} />
                <figcaption className="px-6 md:px-10 pt-3 text-[11px]" style={{ color: T.faint }}>イメージ動画です。実際の画面・データではありません。</figcaption>
              </figure>
            ) : project.image && (
              <div className="aspect-video w-full overflow-hidden" style={{ background: T.bg }}>
                <img src={project.image} alt={`${project.title} の画面`} className="w-full h-full object-cover" />
              </div>
            )}
            <button ref={closeRef} type="button" onClick={onClose} aria-label="閉じる" className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center transition-colors" style={{ background: 'rgba(7,11,20,0.8)', border: `1px solid ${T.line}`, color: T.dim }}>
              <Close size={18} />
            </button>

            <div className="p-6 md:p-10 space-y-8">
              <header className="space-y-3">
                <p className="mono text-[11px] tracking-wider uppercase" style={{ color: KIND_COLOR[project.kind] }}>{KIND_LABEL[project.kind].jp} ／ {project.period}</p>
                <h3 id="project-title" className="jp-display text-2xl md:text-4xl font-bold leading-tight" style={{ color: T.ink }}>{project.title}</h3>
                <p className="leading-relaxed" style={{ color: T.dim }}>{project.summary}</p>
              </header>

              <section className="rounded-lg border p-5 space-y-3" style={{ borderColor: T.line, background: T.bg }}>
                <div className="flex flex-wrap items-center gap-3">
                  <ScopeBadge scope={project.scope} />
                  <span className="text-xs" style={{ color: T.faint }}>{SCOPE_LABEL[project.scope].hint}</span>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: T.ink }}>{project.scopeNote}</p>
                <p className="text-xs" style={{ color: T.faint }}>担当：{project.role}</p>
              </section>

              <section>
                <h4 className="mono text-[11px] uppercase tracking-[0.2em] mb-3 flex items-center gap-2" style={{ color: T.verify }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: T.verify }} />
                  What I built ／ やったこと
                </h4>
                <ul className="space-y-2">
                  {project.highlights.map((h) => (
                    <li key={h} className="flex gap-3 text-sm leading-relaxed" style={{ color: T.ink }}>
                      <span className="mt-[9px] w-1 h-1 rounded-full shrink-0" style={{ background: T.verify }} />
                      {h}
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h4 className="mono text-[11px] uppercase tracking-[0.2em] mb-3" style={{ color: T.faint }}>Tech Stack ／ 使った技術</h4>
                <dl className="grid sm:grid-cols-2 gap-4">
                  {project.stack.map((g) => (
                    <div key={g.label}>
                      <dt className="text-[11px] mb-2" style={{ color: T.faint }}>{g.label}</dt>
                      <dd className="flex flex-wrap gap-2">
                        {g.items.map((t) => (
                          <span key={t} className="text-xs px-2.5 py-1 rounded border mono" style={{ color: T.dim, borderColor: T.lineSoft, background: T.bg }}>{t}</span>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <footer className="flex flex-wrap items-center gap-4 pt-4" style={{ borderTop: `1px solid ${T.lineSoft}` }}>
                {project.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold tracking-[0.12em] uppercase rounded-lg transition-transform hover:-translate-y-0.5" style={{ background: T.verify, color: '#052e22' }}>
                    {l.label} <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                ))}
                {project.privateNote && (
                  <span className="inline-flex items-center gap-2 text-xs" style={{ color: T.faint }}><Lock size={13} /> {project.privateNote}</span>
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
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => setVisible(9), [kind, scope]);

  const list = useMemo(
    () => projects.filter((p) => (kind === 'all' || p.kind === kind) && (scope === 'all' || p.scope === scope)),
    [kind, scope],
  );
  const scopesInUse = useMemo(() => Array.from(new Set(projects.map((p) => p.scope))) as Scope[], []);
  const count = (k: Kind) => projects.filter((p) => p.kind === k).length;

  return (
    <section id="work" className="w-full pt-24 pb-24" style={{ background: T.bg }}>
      <div className="max-w-[1400px] mx-auto px-5 md:px-10">
        <div className="mb-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-4">
                <h2 className="jp-display text-3xl md:text-4xl font-bold" style={{ color: T.ink }}>実績</h2>
                <span className="mono text-xs" style={{ color: T.faint }}>{projects.length} projects — 動画で見られます</span>
              </div>
              <p className="text-sm mt-3 max-w-xl leading-relaxed" style={{ color: T.dim }}>
                業務・個人開発・OSS・Web制作。動画はイメージで、実際の画面やデータではありません。
                業務の実績は、お客様が分からないように社名・製品名を伏せて載せています。
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="種類で絞り込む">
            {(['all', ...KIND_ORDER] as const).map((k) => {
              const active = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  aria-pressed={active}
                  className="px-4 py-2 rounded-full text-xs mono tracking-wider transition-colors border"
                  style={{
                    borderColor: active ? T.verify : T.line,
                    color: active ? T.verify : T.dim,
                    background: active ? 'rgba(52,211,153,0.08)' : 'transparent',
                  }}
                >
                  {k === 'all' ? `すべて ${projects.length}` : `${KIND_LABEL[k].jp} ${count(k)}`}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="担当範囲で絞り込む">
            <span className="text-[10px] mono uppercase tracking-widest mr-1" style={{ color: T.faint }}>scope</span>
            <button type="button" onClick={() => setScope('all')} aria-pressed={scope === 'all'} className="rounded-full border px-3 py-1 text-[10px] mono uppercase transition-colors" style={{ borderColor: scope === 'all' ? T.verify : T.lineSoft, color: scope === 'all' ? T.verify : T.faint }}>all</button>
            {scopesInUse.map((s) => (
              <button key={s} type="button" onClick={() => setScope(s)} aria-pressed={scope === s} title={SCOPE_LABEL[s].hint}
                className={`rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.1em] transition-opacity ${SCOPE_COLOR[s]} ${scope === s ? 'opacity-100 bg-white/5' : 'opacity-45 hover:opacity-90'}`}>
                {SCOPE_LABEL[s].en}
              </button>
            ))}
          </div>
        </div>

        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          <AnimatePresence mode="popLayout">
            {list.slice(0, visible).map((p, i) => <ProjectCard key={p.id} project={p} index={i} onOpen={setOpen} />)}
          </AnimatePresence>
        </ul>

        {list.length === 0 && <p className="py-20 text-center mono text-sm" style={{ color: T.faint }}>この条件の作品はありません。</p>}

        {list.length > visible && (
          <div className="flex justify-center">
            <button type="button" onClick={() => setVisible((v) => v + 9)} className="mt-12 flex flex-col items-center gap-2 transition-colors" style={{ color: T.dim }}>
              <span className="text-xs mono uppercase tracking-widest">もっと見る（残り {list.length - visible} 件）</span>
              <ChevronDown className="w-5 h-5 animate-bounce" />
            </button>
          </div>
        )}
      </div>

      <ProjectModal project={open} onClose={close} />
    </section>
  );
};

// --- AI ---

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7 },
} as const;

const AISection = () => (
  <section id="ai" className="px-5 md:px-10 py-24 border-t" style={{ background: T.bg, borderColor: T.lineSoft }}>
    <div className="max-w-[1400px] mx-auto space-y-14">
      <motion.header {...reveal} className="grid lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-6">
          <span className="mono text-[11px] uppercase tracking-[0.25em] mb-4 flex items-center gap-3" style={{ color: T.ai }}>
            <span className="inline-block w-8 h-px" style={{ background: T.ai }} />
            AI, since before it was easy
          </span>
          <h2 className="jp-display text-4xl md:text-5xl font-bold leading-tight" style={{ color: T.ink }}>AIと、本気で。</h2>
        </div>
        <p className="lg:col-span-6 leading-loose text-[15px]" style={{ color: T.dim }}>
          答えの精度がまだ低かった頃から、生成AIを仕事に取り入れてきました。
          いまは毎日、複数のAIに役割を分けて開発しています。
          新しいモデルやツールが出たら、できるだけその日のうちに公式の情報を読んで試し、社内にも共有しています。
        </p>
      </motion.header>

      <div className="grid lg:grid-cols-12 gap-10">
        <motion.div {...reveal} className="lg:col-span-5 rounded-xl border p-6 md:p-8" style={{ background: T.panel, borderColor: T.line }}>
          <h3 className="mono text-[11px] uppercase tracking-[0.2em] mb-7" style={{ color: T.faint }}>Timeline ／ AIとの歩み</h3>
          <ol className="relative border-l space-y-6 pl-6" style={{ borderColor: T.line }}>
            {aiTimeline.map((t) => (
              <li key={t.when + t.text} className="relative">
                <span className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-full border-2" style={{ background: T.bg, borderColor: T.ai }} />
                <p className="mono text-[11px] tabular-nums" style={{ color: T.ai }}>{t.when}</p>
                <p className="mt-1 text-sm leading-relaxed" style={{ color: T.ink }}>{t.text}</p>
              </li>
            ))}
          </ol>
        </motion.div>

        <motion.div {...reveal} className="lg:col-span-7 space-y-10">
          <div>
            <h3 className="mono text-[11px] uppercase tracking-[0.2em] mb-5" style={{ color: T.faint }}>How I work with AI ／ AIとの働き方</h3>
            <div className="grid md:grid-cols-3 gap-4">
              {aiPractices.map((p, i) => (
                <div key={p.title} className="rounded-xl border p-5" style={{ background: T.panel, borderColor: T.line }}>
                  <p className="mono text-[10px] mb-3 tabular-nums" style={{ color: T.verify }}>0{i + 1}</p>
                  <p className="text-sm font-bold mb-2 jp-display" style={{ color: T.ink }}>{p.title}</p>
                  <p className="text-xs leading-relaxed" style={{ color: T.dim }}>{p.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border p-6 md:p-7" style={{ background: T.panel, borderColor: T.line }}>
            <h3 className="mono text-[11px] uppercase tracking-[0.2em] mb-2" style={{ color: T.faint }}>Services ／ 使い分けているAI</h3>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {aiServices.map((s) => (
                <li key={s.name} className="flex items-baseline justify-between gap-4 py-2.5 border-b" style={{ borderColor: T.lineSoft }}>
                  <span className="text-sm mono" style={{ color: T.ink }}>{s.name}</span>
                  <span className="text-[11px] text-right" style={{ color: T.faint }}>{s.note}</span>
                </li>
              ))}
            </ul>
          </div>

          <a href={X_URL} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 border rounded-xl p-5 transition-colors" style={{ borderColor: T.line, background: T.panel }}>
            <span className="flex items-center gap-4">
              <span className="w-10 h-10 rounded-full border flex items-center justify-center" style={{ borderColor: T.line, color: T.ink }}><XLogo /></span>
              <span>
                <span className="block text-sm font-bold mono" style={{ color: T.ink }}>@Kagura_AL_AI</span>
                <span className="block text-xs mt-0.5" style={{ color: T.dim }}>個人開発の記録、AIやAIサービスを実際に使った感想と、その本質を発信しています</span>
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" style={{ color: T.dim }} />
          </a>
        </motion.div>
      </div>
    </div>
  </section>
);

// --- About ---

const About = () => (
  <section id="about" className="px-5 md:px-10 py-24 border-t" style={{ background: T.bg, borderColor: T.lineSoft }}>
    <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5 flex flex-col gap-10">
        <motion.div {...reveal}>
          <span className="mono text-[11px] uppercase tracking-[0.25em] mb-4 flex items-center gap-3" style={{ color: T.build }}>
            <span className="inline-block w-8 h-px" style={{ background: T.build }} />
            Who I am
          </span>
          <h2 className="jp-display text-4xl md:text-5xl font-bold leading-tight" style={{ color: T.ink }}>私について</h2>
        </motion.div>
        <motion.dl {...reveal} className="grid grid-cols-2 gap-y-7 gap-x-4 text-sm border-t pt-8" style={{ borderColor: T.line }}>
          {[
            ['Name / 名前', 'AL'],
            ['Age / 年齢', '22'],
            ['Role / 職業', 'AI駆動開発のエンジニア（業務委託）'],
            ['Based / 拠点', 'Tokyo, Japan'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="mb-2 text-[10px] uppercase tracking-wider mono" style={{ color: T.faint }}>{k}</dt>
              <dd style={{ color: T.ink }}>{v}</dd>
            </div>
          ))}
          <div className="col-span-2">
            <dt className="mb-2 text-[10px] uppercase tracking-wider mono" style={{ color: T.faint }}>Skills / スキル</dt>
            <dd className="text-sm leading-relaxed mono" style={{ color: T.ink }}>
              TypeScript, JavaScript, Next.js / React, Node.js<br />
              Claude Code, Codex, MCP, Gemini Live API<br />
              Vercel, Supabase, Upstash Redis, Google APIs, WordPress<br />
              Vitest, Playwright ／ Figma, Canva, Premiere Pro
            </dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="mb-2 text-[10px] uppercase tracking-wider mono" style={{ color: T.faint }}>Languages / 言語</dt>
            <dd className="text-xs leading-relaxed" style={{ color: T.ink }}>日本語・英語（英検準1級）</dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="mb-2 text-[10px] uppercase tracking-wider mono" style={{ color: T.faint }}>Interests / 趣味</dt>
            <dd className="text-xs leading-relaxed" style={{ color: T.ink }}>FPS、スポーツ観戦、映画、アウトドア</dd>
          </div>
        </motion.dl>
      </div>

      <div className="lg:col-span-7 flex flex-col gap-8">
        <motion.div {...reveal} className="w-full aspect-video overflow-hidden rounded-xl border" style={{ borderColor: T.line, background: T.panel }}>
          <img src="images/omggg1.png" alt="作業スペース" className="w-full h-full object-cover opacity-90 hover:opacity-100 transition-opacity" />
        </motion.div>
        <motion.div {...reveal} className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-[11px] mono uppercase tracking-widest pb-2 border-b" style={{ color: T.faint, borderColor: T.line }}>Japanese</h3>
            <p className="leading-loose text-sm" style={{ color: T.dim }}>
              AI×エンジニアのオンラインスクールで学び、Web制作の仕事から始めました。いまはWebサービス運営会社に業務委託のAIエンジニアとして所属しています。社内で使うWebアプリや業務を自動化する仕組みを作り、組織への生成AI活用の導入も進めています。AIに任せた部分が本当に正しいかを確かめる仕組みづくりを大切にしています。
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="text-[11px] mono uppercase tracking-widest pb-2 border-b" style={{ color: T.faint, borderColor: T.line }}>English</h3>
            <p className="leading-loose text-sm" style={{ color: T.faint }}>
              I learned at an AI-and-engineering online school and started out in web production. Today I work as a contract AI engineer at a company that runs web services, building internal web apps and automation systems and helping the organization adopt generative AI. I care most about checking that what the AI says it did is what it actually did.
            </p>
          </div>
        </motion.div>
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
      setMsg({ type: 'error', text: 'Contact form is not configured yet. Please try again later.' });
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
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        const errorText = Array.isArray(payload?.errors)
          ? payload.errors.map((item: { message?: string }) => item.message).filter(Boolean).join(' ')
          : null;
        throw new Error(errorText || 'Message could not be sent.');
      }
      form.reset();
      setMsg({ type: 'success', text: 'Message sent successfully. I will get back to you soon.' });
    } catch (error) {
      setMsg({ type: 'error', text: error instanceof Error ? error.message : 'Message could not be sent.' });
    } finally {
      setSending(false);
    }
  };

  const field = 'w-full text-sm p-3.5 rounded-lg outline-none transition-colors placeholder:text-[#3d4a61]';

  return (
    <section id="contact" className="py-24 px-5 md:px-10 border-t" style={{ background: T.bg, borderColor: T.lineSoft }}>
      <div className="max-w-3xl mx-auto">
        <motion.div {...reveal} className="mb-12">
          <span className="mono text-[11px] uppercase tracking-[0.25em] mb-4 flex items-center gap-3" style={{ color: T.verify }}>
            <span className="inline-block w-8 h-px" style={{ background: T.verify }} />
            Contact
          </span>
          <h2 className="jp-display text-3xl md:text-5xl font-bold mb-4" style={{ color: T.ink }}>一緒に作りませんか。</h2>
          <p className="text-sm leading-relaxed" style={{ color: T.dim }}>Webアプリ開発、AIを使った業務の自動化、社内へのAI導入のご相談など、お気軽にどうぞ。</p>
        </motion.div>

        <form className="w-full space-y-7" onSubmit={handleSubmit}>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="block text-[10px] mono uppercase tracking-widest mb-2" style={{ color: T.faint }}>Name</label>
              <input type="text" id="name" name="name" required className={field} placeholder="Your Name" style={{ background: T.panel, border: `1px solid ${T.line}`, color: T.ink }} />
            </div>
            <div>
              <label htmlFor="email" className="block text-[10px] mono uppercase tracking-widest mb-2" style={{ color: T.faint }}>Email</label>
              <input type="email" id="email" name="email" required className={field} placeholder="your@email.com" style={{ background: T.panel, border: `1px solid ${T.line}`, color: T.ink }} />
            </div>
          </div>
          <div>
            <label htmlFor="message" className="block text-[10px] mono uppercase tracking-widest mb-2" style={{ color: T.faint }}>Message</label>
            <textarea id="message" name="message" rows={6} required className={`${field} resize-none`} placeholder="Tell me about your project..." style={{ background: T.panel, border: `1px solid ${T.line}`, color: T.ink }} />
          </div>
          <div className="flex gap-4 pt-1">
            <button type="submit" disabled={sending || !endpoint} className="px-8 py-3 rounded-lg text-xs font-bold tracking-[0.18em] uppercase transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed" style={{ background: T.verify, color: '#052e22' }}>
              {sending ? 'Sending...' : 'Send Message'}
            </button>
            <button type="reset" className="px-8 py-3 rounded-lg border text-xs font-bold tracking-[0.18em] uppercase transition-colors" style={{ borderColor: T.line, color: T.dim }}>Reset</button>
          </div>
          {msg && <p aria-live="polite" className={`text-sm ${msg.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>{msg.text}</p>}
        </form>

        <div className="flex items-center gap-5 mt-14">
          {[
            { icon: <XLogo size={15} />, href: X_URL, label: 'X（@Kagura_AL_AI）' },
            { icon: <Github size={15} />, href: GITHUB_URL, label: 'GitHub' },
          ].map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label}
              className="flex items-center justify-center w-10 h-10 rounded-full border transition-colors"
              style={{ borderColor: T.line, color: T.dim }}>
              {l.icon}
            </a>
          ))}
          <p className="ml-auto text-[10px] mono uppercase tracking-widest" style={{ color: T.faint }}>&copy; {new Date().getFullYear()} AL Portfolio</p>
        </div>
      </div>
    </section>
  );
};

const App = () => (
  <div className="min-h-screen" style={{ background: T.bg, color: T.ink }}>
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
