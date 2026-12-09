'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react';

export interface ProductImageLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  images: string[];
  initialIndex?: number;
  productName: string;
  brandLabel?: string;
  subtitle?: string;
  priceLabel?: string;
  onIndexChange?: (index: number) => void;
}

const ZOOM_STEPS = [1, 1.5, 2, 2.6];

export default function ProductImageLightbox({
  isOpen,
  onClose,
  images,
  initialIndex = 0,
  productName,
  brandLabel,
  subtitle,
  priceLabel,
  onIndexChange,
}: ProductImageLightboxProps) {
  const validImages = images.filter(Boolean);
  const safeInitial =
    validImages.length > 0 ? Math.min(Math.max(0, initialIndex), validImages.length - 1) : 0;

  const [mounted, setMounted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(safeInitial);
  const [zoom, setZoom] = useState(1);
  const [panOrigin, setPanOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [darkStage, setDarkStage] = useState(false);

  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync index & reset zoom whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(safeInitial);
      setZoom(1);
      setPanOrigin({ x: 50, y: 50 });
    }
  }, [isOpen, safeInitial]);

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const goToIndex = useCallback(
    (next: number) => {
      if (validImages.length === 0) return;
      const wrapped = (next + validImages.length) % validImages.length;
      setCurrentIndex(wrapped);
      setZoom(1);
      setPanOrigin({ x: 50, y: 50 });
      onIndexChange?.(wrapped);
    },
    [validImages.length, onIndexChange]
  );

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => {
      const next = ZOOM_STEPS.find((s) => s > prev + 0.05);
      return next ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
    });
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const lower = [...ZOOM_STEPS].reverse().find((s) => s < prev - 0.05);
      const next = lower ?? 1;
      if (next === 1) setPanOrigin({ x: 50, y: 50 });
      return next;
    });
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoom(1);
    setPanOrigin({ x: 50, y: 50 });
  }, []);

  // Keyboard shortcuts: Esc, Arrows, +/-, 0
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && validImages.length > 1) {
        e.preventDefault();
        goToIndex(currentIndex + 1);
      } else if (e.key === 'ArrowLeft' && validImages.length > 1) {
        e.preventDefault();
        goToIndex(currentIndex - 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetZoom();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, validImages.length, currentIndex, goToIndex, handleZoomIn, handleZoomOut, handleResetZoom]);

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setPanOrigin({ x, y });
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    if (zoom <= 1) {
      setPanOrigin({ x, y });
      setZoom(1.85);
    } else {
      setZoom(1);
      setPanOrigin({ x: 50, y: 50 });
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoom > 1 || e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoom > 1 || touchStartX.current === null || validImages.length <= 1) {
      touchStartX.current = null;
      return;
    }
    const delta = touchStartX.current - e.changedTouches[0].clientX;
    if (delta > 45) goToIndex(currentIndex + 1);
    else if (delta < -45) goToIndex(currentIndex - 1);
    touchStartX.current = null;
  };

  if (!mounted || validImages.length === 0) return null;

  const activeSrc = validImages[currentIndex] || validImages[0];

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-md flex flex-col justify-between p-3 sm:p-5 select-none"
          role="dialog"
          aria-modal="true"
          aria-label={`Aperçu agrandi : ${productName}`}
        >
          {/* TOP BAR: Product Info + Zoom & Stage Controls */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xl text-white shrink-0"
          >
            <div className="min-w-0 flex items-center gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {brandLabel && (
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#38bdf8]">
                      {brandLabel}
                    </span>
                  )}
                  {validImages.length > 1 && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/15 text-white/90 tabular-nums">
                      {currentIndex + 1} / {validImages.length}
                    </span>
                  )}
                  {priceLabel && (
                    <span className="hidden sm:inline-flex text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#0ea5e9]/25 text-sky-200 border border-sky-400/30 tabular-nums">
                      {priceLabel}
                    </span>
                  )}
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {productName}
                </h3>
                {subtitle && (
                  <p className="hidden sm:block text-[11px] text-slate-300 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            {/* Right Toolbar */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="hidden sm:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-black/30 border border-white/10">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 1}
                  title="Dézoomer (-)"
                  aria-label="Dézoomer"
                  className="w-7 h-7 rounded-lg hover:bg-white/15 disabled:opacity-35 flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <ZoomOut size={14} />
                </button>
                <span className="min-w-[44px] text-center text-[11px] font-mono font-bold tabular-nums text-sky-200">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                  title="Zoomer (+)"
                  aria-label="Zoomer"
                  className="w-7 h-7 rounded-lg hover:bg-white/15 disabled:opacity-35 flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <ZoomIn size={14} />
                </button>
                {zoom > 1 && (
                  <button
                    type="button"
                    onClick={handleResetZoom}
                    title="Réinitialiser (0)"
                    aria-label="Réinitialiser le zoom"
                    className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center transition cursor-pointer text-sky-300"
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDarkStage((v) => !v)}
                title={darkStage ? 'Fond Studio Clair' : 'Fond Studio Sombre'}
                aria-label="Changer le fond du studio"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center transition cursor-pointer"
              >
                {darkStage ? <Sun size={15} className="text-sky-300" /> : <Moon size={15} />}
              </button>

              <a
                href={activeSrc}
                target="_blank"
                rel="noopener noreferrer"
                title="Ouvrir l'image originale en haute définition"
                aria-label="Ouvrir l'image originale"
                className="hidden sm:flex w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 items-center justify-center transition"
              >
                <ExternalLink size={15} />
              </a>

              <button
                type="button"
                onClick={onClose}
                title="Fermer (Échap)"
                aria-label="Fermer l'aperçu"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-[#0ea5e9] text-white border border-white/15 flex items-center justify-center transition cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* CENTER STAGE: Big Interactive Product Photo */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center my-3 sm:my-4">
            {/* Previous Button */}
            {validImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(currentIndex - 1);
                }}
                aria-label="Photo précédente"
                className="absolute left-1 sm:left-4 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-[#0ea5e9] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-lg transition active:scale-95 cursor-pointer"
              >
                <ChevronLeft size={22} />
              </button>
            )}

            {/* Studio Canvas */}
            <motion.div
              key={`${activeSrc}-${currentIndex}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              onClick={(e) => {
                e.stopPropagation();
                handleStageClick(e);
              }}
              onMouseMove={handleStageMouseMove}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`relative w-full max-w-[min(92vw,860px)] h-[min(70vh,720px)] rounded-3xl overflow-hidden shadow-2xl border transition-colors duration-200 ${
                darkStage
                  ? 'bg-[#0b1120] border-white/15'
                  : 'bg-[#FAF9F6] border-white/40'
              } ${zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
            >
              <Image
                src={activeSrc}
                alt={`${productName} — photo ${currentIndex + 1}`}
                fill
                sizes="(max-width: 768px) 95vw, 860px"
                priority
                unoptimized={activeSrc.startsWith('data:')}
                style={{
                  transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                  transform: `scale(${zoom})`,
                }}
                className="object-contain p-4 sm:p-8 transition-transform duration-200 ease-out"
              />

              {/* Subtle Interactive Hint Pill */}
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/70 text-white/90 text-[10.5px] font-medium backdrop-blur-md whitespace-nowrap">
                {zoom > 1
                  ? 'Déplacez la souris pour explorer • Cliquez pour réinitialiser'
                  : 'Cliquez sur la photo pour zoomer'}
              </div>
            </motion.div>

            {/* Next Button */}
            {validImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(currentIndex + 1);
                }}
                aria-label="Photo suivante"
                className="absolute right-1 sm:right-4 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-[#0ea5e9] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-lg transition active:scale-95 cursor-pointer"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          {/* BOTTOM FILMSTRIP: Thumbnails (when multiple photos) or Mobile Zoom Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-2.5 shrink-0"
          >
            {validImages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto max-w-full px-2 py-1.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xl">
                {validImages.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    aria-label={`Voir la photo ${idx + 1}`}
                    className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 shrink-0 bg-white transition-all cursor-pointer ${
                      idx === currentIndex
                        ? 'border-[#0ea5e9] ring-2 ring-[#0ea5e9]/40 scale-105 opacity-100'
                        : 'border-white/25 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={img}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Mobile Zoom Controls */}
            <div className="flex sm:hidden items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 1}
                className="w-7 h-7 rounded-full hover:bg-white/15 disabled:opacity-35 flex items-center justify-center"
              >
                <ZoomOut size={14} />
              </button>
              <span className="min-w-[44px] text-center text-[11px] font-mono font-bold tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                className="w-7 h-7 rounded-full hover:bg-white/15 disabled:opacity-35 flex items-center justify-center"
              >
                <ZoomIn size={14} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
