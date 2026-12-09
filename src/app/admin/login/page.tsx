'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Clock,
  Package,
  BarChart3,
  Globe2,
  KeyRound,
  Loader2,
  Activity,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function AdminLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [casablancaTime, setCasablancaTime] = useState('');
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: 35, y: 30 });

  // Security cooldown protection
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Auto-redirect if session is already active
  useEffect(() => {
    fetch('/api/admin/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.user) {
          window.location.replace('/admin');
        }
      })
      .catch(() => {});
  }, []);

  // Live Casablanca operational clock (GMT+1)
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const ma = new Date(utcMs + 3600 * 1000);
      const hh = String(ma.getHours()).padStart(2, '0');
      const mm = String(ma.getMinutes()).padStart(2, '0');
      const ss = String(ma.getSeconds()).padStart(2, '0');
      setCasablancaTime(`${hh}:${mm}:${ss}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (cooldownSeconds > 0) {
      timer = setInterval(() => {
        setCooldownSeconds((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [cooldownSeconds]);

  const handleStageMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPointerPos({ x, y });
  }, []);

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cooldownSeconds > 0) {
      setErrorMessage(`Protection active : veuillez patienter ${cooldownSeconds}s.`);
      return;
    }

    const cleanIdentifier = identifier.trim();
    const cleanPassword = password.trim();

    if (!cleanIdentifier || !cleanPassword) {
      setErrorMessage('Veuillez renseigner votre identifiant et votre mot de passe.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: cleanIdentifier,
          password: cleanPassword,
          rememberMe,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        setLoginSuccess(true);
        setFailedAttempts(0);
        setTimeout(() => {
          window.location.replace('/admin');
        }, 220);
      } else {
        const attempts = failedAttempts + 1;
        setFailedAttempts(attempts);

        if (attempts >= 4) {
          const timeout = attempts * 5;
          setCooldownSeconds(timeout);
          setErrorMessage(`Protection temporaire activée : réessayez dans ${timeout} secondes.`);
        } else {
          setErrorMessage(data?.error || 'Identifiant ou mot de passe incorrect.');
        }
        setIsLoading(false);
      }
    } catch {
      setErrorMessage('Erreur de connexion réseau. Veuillez réessayer.');
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{ backgroundColor: '#050914', color: '#f8fafc' }}
      className="min-h-[100dvh] w-full grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden selection:bg-[#0ea5e9]/25 selection:text-[#38bdf8]"
    >
      {/* ════════════════════════════════════════════════════════════════════════
          LEFT STAGE (7 COLS ON DESKTOP): ENTERPRISE COMMAND IDENTITY & ARCHITECTURE
          ════════════════════════════════════════════════════════════════════════ */}
      <section
        onMouseMove={handleStageMouseMove}
        style={{ backgroundColor: '#050914' }}
        className="hidden lg:flex lg:col-span-7 relative flex-col justify-between p-10 xl:p-14 overflow-hidden border-r border-white/[0.08]"
      >
        {/* Interactive Subtle Cursor Skylight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(640px circle at ${pointerPos.x}% ${pointerPos.y}%, rgba(14, 165, 233, 0.14), transparent 65%)`,
          }}
        />

        {/* Crisp Architectural Engineering Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        {/* Ambient Horizon Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 w-[520px] h-[320px] rounded-full blur-[120px]"
          style={{ backgroundColor: 'rgba(14, 165, 233, 0.16)' }}
        />

        {/* Top Bar: Brand Identity + Live Casablanca Clock */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-white border border-sky-400/30 p-2 flex items-center justify-center shadow-[0_10px_28px_-8px_rgba(14,165,233,0.45)] group-hover:scale-105 transition-transform">
              <Image
                src="/images/nay/nay-emblem.png"
                alt="Maison NAY Parfums"
                width={26}
                height={26}
                className="object-contain"
                priority
              />
            </div>
            <div>
              <div className="text-[13px] font-extrabold tracking-[0.18em] uppercase text-white">
                NAY PARFUMS
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                Enterprise Retail &amp; Operations Suite
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] text-[11px] font-mono text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400 uppercase font-sans text-[10px] tracking-wider font-semibold">
                Casablanca
              </span>
              <span className="font-bold text-white tabular-nums">
                {casablancaTime || '--:--:--'}
              </span>
            </div>
          </div>
        </div>

        {/* Center Enterprise Statement & Capabilities Matrix */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-xl space-y-8 my-auto py-8"
        >
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0ea5e9]/12 border border-[#0ea5e9]/30 text-[#38bdf8] text-[10.5px] font-bold uppercase tracking-[0.18em]">
              <KeyRound size={12} />
              <span>Portail Interne · Accès Collaborateurs</span>
            </div>

            <h1 className="text-4xl xl:text-[44px] font-extrabold tracking-[-0.03em] text-white leading-[1.12]">
              Console de pilotage{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-[#7dd3fc]">
                Maison NAY
              </span>
            </h1>

            <p className="text-[14.5px] text-slate-300/90 leading-relaxed max-w-lg font-normal">
              Plateforme unifiée pour la gestion des commandes COD, l&apos;administration des collections
              Master Qualité &amp; Testeurs, la trésorerie et le référencement international.
            </p>
          </div>

          {/* 3 Enterprise Capability Architecture Cards */}
          <div className="grid grid-cols-3 gap-3.5">
            {[
              {
                icon: Package,
                title: 'Catalogue & Stocks',
                desc: 'Testeurs, Originaux, Coffrets & Master Qualité',
              },
              {
                icon: BarChart3,
                title: 'Flux COD & Finance',
                desc: 'Confirmation, expéditions & encaissements',
              },
              {
                icon: Globe2,
                title: 'Vitrine & SEO/GEO',
                desc: 'Pilotage trilingue FR · EN · AR temps réel',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
                  className="p-4 rounded-2xl border border-white/[0.08] backdrop-blur-md space-y-2.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#0ea5e9]/15 border border-[#0ea5e9]/30 text-[#38bdf8] flex items-center justify-center">
                    <Icon size={15} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-snug">{item.title}</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed mt-1">
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Enterprise Security Telemetry Strip */}
          <div
            style={{ backgroundColor: 'rgba(11, 18, 34, 0.72)' }}
            className="rounded-2xl border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
                <Activity size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Infrastructure opérationnelle</span>
                  <span className="text-[10px] font-mono font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                    99.9%
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  RBAC multi-rôles · Sessions HttpOnly chiffrées · Journal d&apos;audit actif
                </div>
              </div>
            </div>
            <span className="text-[10.5px] font-mono text-slate-400 shrink-0 border border-white/[0.08] px-2 py-1 rounded-lg">
              TLS 1.3
            </span>
          </div>
        </motion.div>

        {/* Bottom Enterprise Legal / Public Link Footer */}
        <div className="relative z-10 flex items-center justify-between gap-4 pt-6 border-t border-white/[0.08] text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>© 2026 Maison NAY Parfums · Maroc</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-[11px] text-slate-500">Console v3.0</span>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#38bdf8] font-semibold transition-colors"
          >
            <span>Boutique publique</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════════════
          RIGHT STAGE (5 COLS ON DESKTOP / FULL SCREEN ON PHONE): SIGN-IN PORTAL
          ════════════════════════════════════════════════════════════════════════ */}
      <section
        style={{ backgroundColor: '#090f1d' }}
        className="lg:col-span-5 relative flex flex-col justify-between min-h-[100dvh] p-5 sm:p-8 xl:p-12"
      >
        {/* Top Sky Blue Signature Hairline */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0ea5e9] to-transparent opacity-80" />

        {/* Mobile Brand Header (< lg only) */}
        <div className="lg:hidden flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-xs">
              <Image
                src="/images/nay/nay-emblem.png"
                alt="NAY Parfums"
                width={22}
                height={22}
                className="object-contain"
                priority
              />
            </div>
            <div>
              <div className="text-xs font-extrabold tracking-[0.16em] uppercase text-white">
                NAY PARFUMS
              </div>
              <div className="text-[10px] text-[#38bdf8] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Console Admin</span>
              </div>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.1] text-[11px] font-semibold text-slate-200"
          >
            <span>Vitrine</span>
            <ExternalLink size={11} />
          </Link>
        </div>

        {/* Desktop Subtle Top Utility Row */}
        <div className="hidden lg:flex items-center justify-end">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-medium text-slate-300">
            <ShieldCheck size={13} className="text-[#0ea5e9]" />
            <span>Connexion chiffrée AES-256</span>
          </div>
        </div>

        {/* Center Sign-In Form Container */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[400px] mx-auto my-auto py-8 space-y-6"
        >
          {/* Form Masthead */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#38bdf8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]" />
              <span>Authentification Collaborateur</span>
            </div>
            <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-[-0.025em] text-white leading-tight">
              Accéder à votre espace
            </h2>
            <p className="text-[13px] text-slate-400 leading-relaxed">
              Saisissez vos identifiants professionnels Maison NAY pour ouvrir la console.
            </p>
          </div>

          {/* Success Notification */}
          {loginSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-200 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={17} className="shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold text-white">Accès autorisé</p>
                  <p className="text-[11px] text-emerald-300">Ouverture de la console...</p>
                </div>
              </div>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  window.location.replace('/admin');
                }}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-[11px] font-extrabold shrink-0 cursor-pointer"
              >
                Ouvrir →
              </a>
            </div>
          )}

          {/* Error Notification */}
          {errorMessage && !loginSuccess && (
            <div className="p-3.5 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 text-rose-400 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-white">Échec de l&apos;authentification</p>
                <p className="text-[11.5px] text-rose-200/90 mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Cooldown Timer */}
          {cooldownSeconds > 0 && (
            <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2.5">
              <Clock size={15} className="text-amber-400 shrink-0" />
              <span>
                Protection active : patientez <strong className="font-mono">{cooldownSeconds}s</strong>.
              </span>
            </div>
          )}

          {/* Sign-In Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Identifier Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="admin-identifier"
                className="block text-xs font-semibold text-slate-300"
              >
                Email professionnel ou identifiant
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail size={16} />
                </div>
                <input
                  id="admin-identifier"
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  disabled={isLoading || loginSuccess || cooldownSeconds > 0}
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="nom@nayparfum.ma"
                  style={{
                    backgroundColor: '#050914',
                    color: '#ffffff',
                    borderColor: 'rgba(148, 163, 184, 0.22)',
                  }}
                  className="w-full h-12 pl-10 pr-4 rounded-xl border text-[15px] sm:text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#0ea5e9] focus:ring-2 focus:ring-[#0ea5e9]/25 transition-all font-medium disabled:opacity-55"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Mot de passe
                </label>
                {capsLockOn && (
                  <span className="text-[10.5px] font-semibold text-amber-400">
                    Verr. Maj activé
                  </span>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock size={16} />
                </div>
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  disabled={isLoading || loginSuccess || cooldownSeconds > 0}
                  value={password}
                  onKeyUp={handlePasswordKeyEvent}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="••••••••••••"
                  style={{
                    backgroundColor: '#050914',
                    color: '#ffffff',
                    borderColor: 'rgba(148, 163, 184, 0.22)',
                  }}
                  className="w-full h-12 pl-10 pr-11 rounded-xl border text-[15px] sm:text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#0ea5e9] focus:ring-2 focus:ring-[#0ea5e9]/25 transition-all font-medium disabled:opacity-55"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={isLoading || loginSuccess}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember Session Row */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading || loginSuccess}
                  className="w-4 h-4 rounded accent-[#0ea5e9] cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-300">
                  Maintenir ma session active (30 jours)
                </span>
              </label>
            </div>

            {/* Primary Enterprise Submit CTA */}
            <button
              type="submit"
              disabled={isLoading || loginSuccess || cooldownSeconds > 0}
              className="group w-full h-12 px-5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-sm font-bold tracking-tight flex items-center justify-center gap-2 transition-all shadow-[0_12px_28px_-8px_rgba(14,165,233,0.65)] hover:shadow-[0_14px_32px_-6px_rgba(14,165,233,0.75)] active:scale-[0.99] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Vérification en cours...</span>
                </>
              ) : loginSuccess ? (
                <>
                  <CheckCircle2 size={16} />
                  <span>Connexion validée</span>
                </>
              ) : (
                <>
                  <span>Se connecter à la console</span>
                  <ArrowRight
                    size={16}
                    className="group-hover:translate-x-0.5 transition-transform"
                  />
                </>
              )}
            </button>
          </form>

          {/* Subtle Compliance & Access Note */}
          <div className="pt-5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#0ea5e9] shrink-0" />
              <span>Accès protégé &amp; audité</span>
            </span>
            <span className="font-mono text-[10.5px] text-slate-500">nayparfum.ma</span>
          </div>
        </motion.div>

        {/* Bottom Mobile Legal Footer */}
        <div className="lg:hidden text-center text-[11px] text-slate-500 pt-4 border-t border-white/[0.06]">
          NAY Parfums Maroc © 2026 · Portail réservé à l&apos;équipe
        </div>
        <div className="hidden lg:block" />
      </section>
    </div>
  );
}
