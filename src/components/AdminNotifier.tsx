'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  OrdersBagAnimIcon,
  AlertAnimIcon,
  TasksAnimIcon,
  ChatBubbleAnimIcon,
  BellAnimIcon,
} from '@/components/admin/AnimatedIcons';
import { X, ArrowRight } from 'lucide-react';

interface NotificationPayload {
  id: string;
  type: 'ORDER' | 'STOCK' | 'TASK' | 'MESSAGE' | 'SYSTEM' | string;
  title: string;
  message: string;
  link?: string | null;
  metadata?: any;
  createdAt?: string;
}

const DISPLAY_DURATION_MS = 7000;

/**
 * Luxury Web Audio Chime (Synthesizes an elegant double bell chime)
 */
function playLuxuryChime(type = 'ORDER') {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    if (type === 'ORDER') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1318.51, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.32, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.55);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1975.53, now + 0.12);
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.36, now + 0.14);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.85);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(783.99, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  } catch {
    // ignore browser autoplay restrictions
  }
}

export default function AdminNotifier() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [activeToast, setActiveToast] = useState<NotificationPayload | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [remainingMs, setRemainingMs] = useState(DISPLAY_DURATION_MS);

  const seenNotifIds = useRef<Set<string>>(new Set());
  const isFirstSync = useRef(true);
  const remainingRef = useRef(DISPLAY_DURATION_MS);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Countdown tick with smooth pause-on-hover (exact 7 seconds)
  useEffect(() => {
    if (!activeToast || isPaused) return;
    const stepMs = 100;
    const interval = setInterval(() => {
      remainingRef.current = Math.max(0, remainingRef.current - stepMs);
      setRemainingMs(remainingRef.current);
      if (remainingRef.current <= 0) {
        setActiveToast(null);
        clearInterval(interval);
      }
    }, stepMs);

    return () => clearInterval(interval);
  }, [activeToast, isPaused]);

  const dismissToast = useCallback(() => {
    setActiveToast(null);
    setIsPaused(false);
    remainingRef.current = DISPLAY_DURATION_MS;
    setRemainingMs(DISPLAY_DURATION_MS);
  }, []);

  const handleIncomingNotification = useCallback(
    (notif: NotificationPayload, playSound = true) => {
      if (!notif || !notif.id) return;
      if (seenNotifIds.current.has(notif.id)) return;
      seenNotifIds.current.add(notif.id);

      // Show 7-second bar for every real new notification (after initial historical sync)
      if (!isFirstSync.current) {
        if (playSound) {
          playLuxuryChime(notif.type);

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              const nativeNotif = new Notification(notif.title, {
                body: notif.message,
                icon: '/images/nay/nay-logo-blue.png',
                tag: notif.id,
              });
              nativeNotif.onclick = () => {
                window.focus();
                if (notif.link) router.push(notif.link);
              };
            } catch {
              // ignore
            }
          }
        }

        remainingRef.current = DISPLAY_DURATION_MS;
        setRemainingMs(DISPLAY_DURATION_MS);
        setIsPaused(false);
        setActiveToast(notif);
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nay_new_notification', { detail: notif }));
      }
    },
    [router]
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission().catch(() => {});
      }
    }

    let broadcastChannel: BroadcastChannel | null = null;
    try {
      broadcastChannel = new BroadcastChannel('nay_admin_notifs');
      broadcastChannel.onmessage = (event) => {
        if (event.data && event.data.type === 'NOTIF') {
          handleIncomingNotification(event.data.payload, false);
        }
      };
    } catch {
      // ignore
    }

    let eventSource: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

    const connectSSE = () => {
      try {
        eventSource = new EventSource('/api/admin/notifications/stream');

        eventSource.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (parsed.type === 'NOTIFICATION' && parsed.data) {
              handleIncomingNotification(parsed.data, true);
              broadcastChannel?.postMessage({ type: 'NOTIF', payload: parsed.data });
            }
          } catch {
            // ignore malformed frames
          }
        };

        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          if (reconnectTimeout) clearTimeout(reconnectTimeout);
          reconnectTimeout = setTimeout(connectSSE, 5000);
        };
      } catch (err) {
        console.error('SSE initialization error:', err);
      }
    };

    connectSSE();

    const fastPoll = async () => {
      try {
        const res = await fetch('/api/admin/notifications?limit=5&unreadOnly=true');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.notifications)) {
            data.notifications.forEach((notif: NotificationPayload) => {
              if (!seenNotifIds.current.has(notif.id)) {
                handleIncomingNotification(notif, true);
              }
            });
          }
        }
      } catch {
        // ignore network errors
      } finally {
        isFirstSync.current = false;
      }
    };

    fastPoll();
    const pollInterval = setInterval(fastPoll, 3000);

    const heartbeat = setInterval(() => {
      fetch('/api/admin/auth/heartbeat', { method: 'POST' }).catch(() => {});
    }, 30000);

    return () => {
      clearInterval(pollInterval);
      clearInterval(heartbeat);
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (eventSource) eventSource.close();
      if (broadcastChannel) broadcastChannel.close();
    };
  }, [handleIncomingNotification]);

  const getVisualMeta = (type: string) => {
    switch (type) {
      case 'ORDER':
        return {
          label: 'Nouvelle commande',
          barColor: 'bg-[#0ea5e9]',
          badgeCls: 'bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border-sky-500/25',
          iconWrap: 'bg-[#0ea5e9] text-white',
          icon: <OrdersBagAnimIcon size={18} active />,
        };
      case 'STOCK':
        return {
          label: 'Alerte stock',
          barColor: 'bg-rose-500',
          badgeCls: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
          iconWrap: 'bg-rose-600 text-white',
          icon: <AlertAnimIcon size={18} active />,
        };
      case 'TASK':
        return {
          label: 'Mission équipe',
          barColor: 'bg-teal-500',
          badgeCls: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
          iconWrap: 'bg-teal-600 text-white',
          icon: <TasksAnimIcon size={18} active />,
        };
      case 'MESSAGE':
        return {
          label: 'Nouveau message',
          barColor: 'bg-violet-500',
          badgeCls: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
          iconWrap: 'bg-violet-600 text-white',
          icon: <ChatBubbleAnimIcon size={18} active />,
        };
      default:
        return {
          label: 'Notification système',
          barColor: 'bg-slate-600',
          badgeCls: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25',
          iconWrap: 'bg-slate-900 dark:bg-white text-white dark:text-slate-950',
          icon: <BellAnimIcon size={18} active />,
        };
    }
  };

  if (!mounted) return null;

  const progressPct = Math.max(0, Math.min(100, (remainingMs / DISPLAY_DURATION_MS) * 100));
  const secondsLeft = Math.max(1, Math.ceil(remainingMs / 1000));

  return createPortal(
    <AnimatePresence>
      {activeToast && (() => {
        const meta = getVisualMeta(activeToast.type);
        return (
          <motion.div
            key={activeToast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[165] w-[min(560px,calc(100vw-2rem))] rounded-2xl bg-white/96 dark:bg-[#0b0f18]/96 backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.11] shadow-[0_24px_60px_-14px_rgba(15,23,42,0.24)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden"
          >
            <div className="px-4 py-3 flex items-center gap-3.5">
              {/* Category Icon Tile */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${meta.iconWrap}`}>
                {meta.icon}
              </div>

              {/* Message Body */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${meta.badgeCls}`}>
                    {meta.label}
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
                    {isPaused ? 'En pause' : `${secondsLeft}s`}
                  </span>
                </div>
                <div className="text-[13px] font-bold text-slate-950 dark:text-white truncate mt-0.5">
                  {activeToast.title}
                </div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                  {activeToast.message}
                </div>
              </div>

              {/* Right CTA & Close */}
              <div className="flex items-center gap-1.5 shrink-0">
                {activeToast.link && (
                  <Link
                    href={activeToast.link}
                    onClick={dismissToast}
                    className="h-8.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-[#0ea5e9] dark:hover:bg-[#0284c7] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Voir</span>
                    <ArrowRight size={12} />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={dismissToast}
                  aria-label="Fermer la notification"
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Smooth 7-Second Draining Progress Rail */}
            <div className="h-[3px] w-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-100 ease-linear ${meta.barColor}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </motion.div>
        );
      })()}
    </AnimatePresence>,
    document.body
  );
}
