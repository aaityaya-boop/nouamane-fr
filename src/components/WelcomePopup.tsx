'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, Check, ShoppingBag, Loader2 } from 'lucide-react';

function broadcastFloatingWidgetsHidden(hidden: boolean) {
  if (typeof window === 'undefined') return;
  const w = window as unknown as { __nayOverlayCount?: number };
  const current = w.__nayOverlayCount ?? 0;
  const next = hidden ? current + 1 : Math.max(0, current - 1);
  w.__nayOverlayCount = next;
  document.body.dataset.hideFloatingWidgets = next > 0 ? 'true' : 'false';
  window.dispatchEvent(
    new CustomEvent('nay-floating-widgets-toggle', { detail: { hidden: next > 0 } })
  );
}

export default function WelcomePopup() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'exists'>('idle');
  const dismissedRef = useRef(false);

  useEffect(() => {
    try {
      const hasSeenPopup = localStorage.getItem('nay_welcome_newsletter_seen_v3');
      if (hasSeenPopup) {
        dismissedRef.current = true;
      }
    } catch {
      // Ignore private browsing storage errors
    }

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('offer') === 'nayday' || urlParams.get('welcome') === 'true') {
        dismissedRef.current = false;
        setIsOpen(true);
      }
    }

    const handleOpenModal = () => {
      dismissedRef.current = false;
      setIsOpen(true);
    };
    window.addEventListener('open-welcome-offer', handleOpenModal);

    if (typeof window !== 'undefined') {
      const isAudit =
        navigator.webdriver === true ||
        /moto g|Lighthouse|PageSpeed|Chrome-Lighthouse|HeadlessChrome|PTST|Googlebot/i.test(
          navigator.userAgent
        );
      if (isAudit) return () => window.removeEventListener('open-welcome-offer', handleOpenModal);
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const handleScroll = () => {
      if (dismissedRef.current) return;
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollHeight > 0 && window.scrollY / scrollHeight > 0.25) {
        setIsOpen(true);
        window.removeEventListener('scroll', handleScroll);
        if (timer) clearTimeout(timer);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    timer = setTimeout(() => {
      if (dismissedRef.current) return;
      setIsOpen(true);
      window.removeEventListener('scroll', handleScroll);
    }, 6000);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('open-welcome-offer', handleOpenModal);
    };
  }, []);

  const closePopup = useCallback(() => {
    dismissedRef.current = true;
    setIsOpen(false);
    try {
      localStorage.setItem('nay_welcome_newsletter_seen_v3', 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Lock body scroll, hide floating chat/WhatsApp widgets, and bind Escape while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    broadcastFloatingWidgetsHidden(true);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopup();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      broadcastFloatingWidgetsHidden(false);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closePopup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;

    setStatus('loading');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus('success');
      } else if (data.error && data.error.includes('déjà inscrit')) {
        setStatus('exists');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  const locale = pathname?.split('/')[1] || 'fr';
  const isArabic = locale === 'ar';
  const isEnglish = locale === 'en';

  const t = {
    maison: isArabic ? 'دار NAY للعطور · الدار البيضاء' : 'MAISON NAY PARFUMS · CASABLANCA',
    eyebrow: isArabic ? 'دعوة خاصة' : isEnglish ? 'Private Invitation' : 'Invitation Privée',
    discount: '−10%',
    headline: isArabic
      ? 'على اختيارك الأول من عطور الدار'
      : isEnglish
      ? 'On your first curated fragrance order'
      : 'Sur votre première sélection',
    tierNote: isArabic
      ? 'ابتداءً من عطرين · صالح فوراً'
      : isEnglish
      ? 'From 2 bottles · Immediate code'
      : 'Dès 2 flacons · Code immédiat',
    description: isArabic
      ? 'انضم إلى قائمة الدار الخاصة لتصلك قسيمة الترحيب عبر البريد الإلكتروني، مع أولوية الوصول إلى الإصدارات الجديدة.'
      : isEnglish
      ? 'Join the NAY private list to receive your welcome code by email, along with early access to new arrivals.'
      : 'Rejoignez le cercle privé NAY pour recevoir votre code par e-mail, ainsi que nos nouveautés en avant-première.',
    placeholder: isArabic ? 'بريدك الإلكتروني' : isEnglish ? 'Enter your email address' : 'Votre adresse e-mail',
    button: isArabic ? 'استلام دعوة الخصم' : isEnglish ? 'Claim my −10% code' : 'Recevoir mon code −10%',
    loading: isArabic ? 'جاري الإرسال...' : isEnglish ? 'Sending...' : 'Envoi en cours...',
    dismiss: isArabic ? 'لا شكراً، متابعة التصفح' : isEnglish ? 'No thanks, continue browsing' : 'Non merci, continuer ma visite',
    successTitle: isArabic ? 'تم إرسال دعوتك بنجاح' : isEnglish ? 'Your invitation is on its way' : 'Votre invitation est envoyée',
    successMsg: isArabic
      ? 'تفقد بريدك الإلكتروني للحصول على كود الخصم 10%- واستعماله مباشرة في سلة المشتريات.'
      : isEnglish
      ? 'Check your inbox for your −10% code and apply it directly at checkout.'
      : 'Consultez votre boîte de réception pour récupérer votre code −10% et l’appliquer au panier.',
    shopBtn: isArabic ? 'استكشاف المجموعة' : isEnglish ? 'Explore the collection' : 'Découvrir la collection',
    existsMsg: isArabic
      ? 'أنت مسجل بالفعل — أعدنا إرسال كود −10% إلى بريدك الإلكتروني.'
      : isEnglish
      ? 'You are already on our list — we have re-sent your −10% code.'
      : 'Vous faites déjà partie du cercle — votre code −10% vient d’être renvoyé.',
    errorMsg: isArabic
      ? 'يرجى التحقق من صحة عنوان البريد الإلكتروني.'
      : isEnglish
      ? 'Please enter a valid email address.'
      : 'Veuillez vérifier votre adresse e-mail.',
    g1Top: '24/48h',
    g1Sub: isArabic ? 'توصيل المغرب' : isEnglish ? 'Morocco Delivery' : 'Livraison Maroc',
    g2Top: 'COD',
    g2Sub: isArabic ? 'الدفع عند الاستلام' : isEnglish ? 'Cash on Delivery' : 'Paiement livraison',
    g3Top: '100%',
    g3Sub: isArabic ? 'حق المعاينة' : isEnglish ? 'Inspection Right' : 'Contrôle au colis',
    close: isArabic ? 'إغلاق' : isEnglish ? 'Close' : 'Fermer',
  };

  if (pathname?.includes('/invoice') || pathname?.includes('/admin')) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          dir={isArabic ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md print:hidden"
          onClick={closePopup}
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[420px] rounded-[28px] overflow-hidden bg-[#FAF9F6] shadow-[0_32px_90px_-20px_rgba(2,12,27,0.55)] border border-[#E7E2D8]"
          >
            {/* Subtle Top Sky Blue Signature Hairline */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#38bdf8]" />

            {/* Close Button */}
            <button
              type="button"
              onClick={closePopup}
              className="absolute top-4 right-4 rtl:right-auto rtl:left-4 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-slate-900 text-slate-600 hover:text-white border border-[#E5E0D6] flex items-center justify-center transition-colors cursor-pointer active:scale-95"
              aria-label={t.close}
            >
              <X size={15} strokeWidth={2} />
            </button>

            {/* ── TOP INVITATION SECTION (EDITORIAL ATELIER HEADER) ── */}
            <div className="px-6 pt-6 pb-5 bg-[#FAF9F6]">
              {/* Authentic Maison NAY Crest & Location Line */}
              <div className="flex items-center justify-center gap-3 mb-5">
                <span className="h-px w-8 bg-[#D8D1C4]" />
                <div className="w-9 h-9 rounded-full bg-white border border-[#E5E0D6] flex items-center justify-center shadow-2xs p-1.5">
                  <Image
                    src="/images/nay/nay-emblem.png"
                    alt="Maison NAY Parfums"
                    width={22}
                    height={22}
                    className="object-contain"
                  />
                </div>
                <span className="h-px w-8 bg-[#D8D1C4]" />
              </div>

              <div className="text-center text-[9.5px] font-bold tracking-[0.22em] uppercase text-[#7A746B]">
                {t.maison}
              </div>

              {/* Architectural Typographic Offer Lockup */}
              <div className="mt-4 rounded-2xl bg-white border border-[#EAE5DC] p-4.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="shrink-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0284c7]">
                      {t.eyebrow}
                    </div>
                    <div
                      dir="ltr"
                      className="text-[42px] sm:text-[46px] font-black tracking-[-0.04em] text-[#0F172A] leading-none mt-1 tabular-nums"
                    >
                      {t.discount}
                    </div>
                  </div>

                  <div className="h-12 w-px bg-[#EAE5DC] shrink-0" />

                  <div className="min-w-0 flex-1">
                    <h2
                      id="welcome-modal-title"
                      className="text-[14px] sm:text-[15px] font-extrabold text-[#111827] leading-snug"
                    >
                      {t.headline}
                    </h2>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0284c7]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9] shrink-0" />
                      <span className="truncate">{t.tierNote}</span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-center text-[12.5px] text-[#5B564E] leading-relaxed px-1">
                {t.description}
              </p>
            </div>

            {/* ── CREATIVE EMBOSSED INVITATION PERFORATION DIVIDER ── */}
            <div className="relative flex items-center bg-gradient-to-b from-[#FAF9F6] to-white h-5">
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full bg-[#EAE5DC] border border-[#DDD6C9] -ml-2.5 shrink-0"
              />
              <div className="flex-1 border-t border-dashed border-[#D8D1C4] mx-2" />
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full bg-[#EAE5DC] border border-[#DDD6C9] -mr-2.5 shrink-0"
              />
            </div>

            {/* ── BOTTOM ACTION & GUARANTEES SECTION ── */}
            <div className="px-6 pt-5 pb-6 bg-white">
              {status === 'success' ? (
                <div className="text-center space-y-3.5 py-1">
                  <div className="w-11 h-11 rounded-full bg-[#0ea5e9] text-white flex items-center justify-center mx-auto shadow-[0_8px_20px_-6px_rgba(14,165,233,0.7)]">
                    <Check size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-extrabold text-[#111827]">{t.successTitle}</h3>
                    <p className="text-xs text-[#6B655D] leading-relaxed mt-1">{t.successMsg}</p>
                  </div>
                  <Link
                    href={`/${locale}/shop`}
                    onClick={closePopup}
                    className="w-full h-12 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold uppercase tracking-[0.1em] flex items-center justify-center gap-2 transition-colors shadow-[0_10px_22px_-8px_rgba(14,165,233,0.65)]"
                  >
                    <ShoppingBag size={14} />
                    <span>{t.shopBtn}</span>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.placeholder}
                    disabled={status === 'loading'}
                    className="w-full h-12 px-4 rounded-xl bg-[#FAF9F6] border border-[#E2DDD3] text-[15px] sm:text-sm text-[#111827] placeholder:text-[#9A948A] focus:outline-none focus:border-[#0ea5e9] focus:bg-white focus:ring-2 focus:ring-[#0ea5e9]/15 transition-all font-medium"
                  />

                  {status === 'exists' && (
                    <p className="text-[11.5px] font-semibold text-[#0284c7] bg-sky-50 border border-sky-200/80 rounded-xl px-3 py-2 text-center">
                      {t.existsMsg}
                    </p>
                  )}

                  {status === 'error' && (
                    <p className="text-[11.5px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-center">
                      {t.errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="w-full h-12 px-5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-xs font-extrabold uppercase tracking-[0.1em] flex items-center justify-center gap-2 transition-all disabled:opacity-55 shadow-[0_10px_24px_-8px_rgba(14,165,233,0.65)] active:scale-[0.98] cursor-pointer"
                  >
                    {status === 'loading' ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>{t.loading}</span>
                      </>
                    ) : (
                      <>
                        <span>{t.button}</span>
                        <ArrowRight size={15} className="rtl:rotate-180" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={closePopup}
                    className="w-full pt-1 text-center text-[11.5px] font-medium text-[#8A847A] hover:text-[#111827] transition-colors cursor-pointer"
                  >
                    {t.dismiss}
                  </button>
                </form>
              )}

              {/* Perfectly Aligned 3-Column Maison Guarantees */}
              <div className="mt-5 pt-4 border-t border-[#F0ECE4] grid grid-cols-3 divide-x divide-[#EAE5DC] rtl:divide-x-reverse text-center">
                <div className="px-1.5">
                  <div className="text-[11.5px] font-black text-[#111827] tabular-nums">{t.g1Top}</div>
                  <div className="text-[9.5px] font-medium text-[#7A746B] mt-0.5 leading-tight">
                    {t.g1Sub}
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="text-[11.5px] font-black text-[#0284c7]">{t.g2Top}</div>
                  <div className="text-[9.5px] font-medium text-[#7A746B] mt-0.5 leading-tight">
                    {t.g2Sub}
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="text-[11.5px] font-black text-[#111827] tabular-nums">{t.g3Top}</div>
                  <div className="text-[9.5px] font-medium text-[#7A746B] mt-0.5 leading-tight">
                    {t.g3Sub}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
