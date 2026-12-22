import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  AlertCircle,
  Sparkles,
  GitBranch,
  FileSearch,
  CheckCircle2,
} from 'lucide-react';
import { api, type AuthUser } from '../lib/api';
import { BrandMark } from './UiPrimitives';

interface LoginPageProps {
  onAuthenticated: (user: AuthUser, token: string) => void;
}

const SHOWCASE_CARDS = [
  {
    icon: FileSearch,
    label: 'Character Continuity',
    title: 'Age shift flagged across 10 story days',
    detail: 'Episode 1, Scene 2 (34 yrs) ↔ Episode 4, Scene 1 (29 yrs)',
    accent: 'text-blue-400',
  },
  {
    icon: GitBranch,
    label: 'Object Tracking',
    title: 'Unique vault keycard ownership gap',
    detail: 'Locked to Julian in Ep 1 ↔ Used by Elena in Ep 3',
    accent: 'text-violet-400',
  },
  {
    icon: CheckCircle2,
    label: 'Flashback Intelligence',
    title: '2019 flashback automatically exempted',
    detail: 'Zero false timeline errors on non-linear storytelling',
    accent: 'text-emerald-400',
  },
];

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);

  // Rotate left-stage narrative insight cards smoothly
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const timer = window.setInterval(() => {
      setCardIndex((prev) => (prev + 1) % SHOWCASE_CARDS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  // Animated neural-constellation background canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const nodeCount = width < 768 ? 28 : 54;
    const nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.36,
      vy: (Math.random() - 0.5) * 0.36,
      r: Math.random() * 1.8 + 1,
      violet: Math.random() > 0.68,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!reduced) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < -10) a.x = width + 10;
          if (a.x > width + 10) a.x = -10;
          if (a.y < -10) a.y = height + 10;
          if (a.y > height + 10) a.y = -10;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 145) {
            const alpha = (1 - dist / 145) * 0.22;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle =
              a.violet || b.violet
                ? `rgba(139, 92, 246, ${alpha})`
                : `rgba(59, 130, 246, ${alpha})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = a.violet
          ? 'rgba(167, 139, 250, 0.58)'
          : 'rgba(96, 165, 250, 0.58)';
        ctx.fill();
      }

      if (!reduced) {
        animId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const triggerError = (message: string) => {
    setError(message);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && name.trim().length < 2) {
      triggerError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      triggerError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      triggerError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === 'signup'
          ? await api.register({
              name: name.trim(),
              email: email.trim(),
              password,
            })
          : await api.login({
              email: email.trim(),
              password,
            });
      onAuthenticated(res.user, res.token);
    } catch (err) {
      triggerError(
        err instanceof Error ? err.message : 'Unable to authenticate right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGuestAccess = async () => {
    setError(null);
    setGuestLoading(true);
    try {
      const res = await api.guestLogin();
      onAuthenticated(res.user, res.token);
    } catch (err) {
      triggerError(
        err instanceof Error ? err.message : 'Unable to open demo preview.'
      );
    } finally {
      setGuestLoading(false);
    }
  };

  const activeCard = SHOWCASE_CARDS[cardIndex];
  const ActiveIcon = activeCard.icon;

  return (
    <div
      data-testid="login-page"
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#070B14] text-slate-100"
    >
      {/* Animated canvas constellation backdrop */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Ambient drifting volumetric light orbs (transform/opacity only) */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 36, -24, 0], y: [0, -28, 20, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-600/20 blur-[110px]"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -32, 22, 0], y: [0, 26, -18, 0], scale: [1, 1.1, 0.94, 1] }}
        transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-28 -right-20 h-[28rem] w-[28rem] rounded-full bg-violet-600/20 blur-[120px]"
      />

      {/* Main split studio container */}
      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-5 py-10 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Cinematic Brand Showcase */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="hidden lg:col-span-6 lg:flex lg:flex-col lg:space-y-8"
        >
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
            >
              <BrandMark className="h-10 w-10" />
            </motion.div>
            <div className="relative overflow-hidden">
              <span className="font-display text-lg font-bold tracking-[0.04em] text-white">
                SCRIPTGUARD AI
              </span>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-blue-400/35 to-transparent animate-logo-sweep" />
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-white xl:text-5xl">
              Every Detail Connected. Every Story Consistent.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-slate-400">
              Sign in to analyze multi-episode scripts, surface character and timeline contradictions, and collaborate with source-grounded AI continuity intelligence.
            </p>
          </div>

          {/* Animated floating continuity preview card */}
          <div className="relative min-h-[124px] max-w-md overflow-hidden rounded-xl border border-slate-700/60 bg-[#0E1629]/80 p-5 backdrop-blur-xl">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/70 to-transparent" />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCard.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-2"
              >
                <div className={`flex items-center gap-2 font-mono text-xs ${activeCard.accent}`}>
                  <ActiveIcon className="h-3.5 w-3.5" />
                  <span>{activeCard.label}</span>
                </div>
                <p className="text-sm font-semibold text-white">{activeCard.title}</p>
                <p className="font-mono text-xs text-slate-400">{activeCard.detail}</p>
              </motion.div>
            </AnimatePresence>

            {/* Step progress bars */}
            <div className="mt-4 flex gap-1.5">
              {SHOWCASE_CARDS.map((card, i) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setCardIndex(i)}
                  aria-label={`Preview ${card.label}`}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800"
                >
                  <motion.div
                    initial={false}
                    animate={{ width: i === cardIndex ? '100%' : i < cardIndex ? '100%' : '0%' }}
                    transition={{ duration: i === cardIndex ? 3.5 : 0.25, ease: 'linear' }}
                    className={`h-full rounded-full ${
                      i === cardIndex ? 'bg-blue-500' : 'bg-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right Frosted Auth Panel */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto lg:mr-0"
        >
          {/* Mobile brand lockup */}
          <div className="mb-6 flex flex-col items-center text-center lg:hidden">
            <BrandMark className="mb-3 h-11 w-11" />
            <h1 className="font-display text-2xl font-bold tracking-[0.03em] text-white">
              SCRIPTGUARD AI
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Every Detail Connected. Every Story Consistent.
            </p>
          </div>

          <motion.div
            key={shakeKey}
            animate={shakeKey > 0 ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.36 }}
            className="relative overflow-hidden rounded-2xl border border-slate-700/60 bg-[#0F172A]/85 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8"
          >
            {/* Subtle top luminous border sweep */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/70 to-transparent" />

            {/* Sliding Mode Tabs */}
            <div className="relative mb-6 grid grid-cols-2 rounded-lg bg-[#080D1A] p-1 border border-slate-800">
              {(['signin', 'signup'] as const).map((tab) => {
                const active = mode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setMode(tab);
                      setError(null);
                    }}
                    className={`relative z-10 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-md bg-blue-600 shadow-sm"
                      />
                    )}
                    {tab === 'signin' ? 'Sign In' : 'Create Account'}
                  </button>
                );
              })}
            </div>

            <div className="mb-5">
              <h2 className="font-display text-xl font-bold text-white">
                {mode === 'signin' ? 'Welcome back' : 'Create your studio account'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {mode === 'signin'
                  ? 'Enter your credentials to open your script continuity workspace.'
                  : 'Set up an account to store projects, edits, and continuity reports.'}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="auth-error"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <AnimatePresence initial={false}>
                {mode === 'signup' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <label
                      htmlFor="auth-name"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Maya Vance"
                        className="w-full rounded-lg border border-slate-700/80 bg-[#080D1A] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="writer@studio.com"
                    className="w-full rounded-lg border border-slate-700/80 bg-[#080D1A] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-slate-700/80 bg-[#080D1A] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={loading || guestLoading}
                whileTap={{ scale: 0.985 }}
                className="group relative flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-lg bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : (
                  <>
                    <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </motion.button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-800" />
              <span className="text-[11px] text-slate-500">or preview immediately</span>
              <span className="h-px flex-1 bg-slate-800" />
            </div>

            <motion.button
              type="button"
              disabled={loading || guestLoading}
              onClick={handleGuestAccess}
              whileTap={{ scale: 0.985 }}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/60 hover:bg-slate-800 hover:text-white disabled:opacity-60"
            >
              {guestLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              )}
              Continue with Demo Access
            </motion.button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
