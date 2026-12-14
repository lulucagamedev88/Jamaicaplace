import React, { useCallback, useEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';

interface ImageLightboxProps {
  src: string;
  alt: string;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

function getTouchMidpoint(t1: React.Touch, t2: React.Touch): { x: number; y: number } {
  return {
    x: (t1.clientX + t2.clientX) / 2,
    y: (t1.clientY + t2.clientY) / 2,
  };
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ src, alt, onClose }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef<HTMLDivElement>(null);

  const scaleRef = useRef(1);
  const offsetRef = useRef({ x: 0, y: 0 });
  const [displayScale, setDisplayScale] = useState(1);

  const pinchRef = useRef<{
    startDist: number;
    startScale: number;
    startOffset: { x: number; y: number };
    startMid: { x: number; y: number };
  } | null>(null);

  const dragRef = useRef<{
    startX: number;
    startY: number;
    startOffset: { x: number; y: number };
    moved: boolean;
  } | null>(null);

  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const clampOffset = useCallback((x: number, y: number, scale: number) => {
    if (scale <= 1) return { x: 0, y: 0 };
    const stage = stageRef.current;
    if (!stage) return { x, y };
    const rect = stage.getBoundingClientRect();
    const maxX = ((rect.width * scale) - rect.width) / 2 + 48;
    const maxY = ((rect.height * scale) - rect.height) / 2 + 48;
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  }, []);

  const applyTransform = useCallback(
    (nextScale: number, nextOffset: { x: number; y: number }) => {
      const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
      const clampedOffset = clampOffset(nextOffset.x, nextOffset.y, clampedScale);
      scaleRef.current = clampedScale;
      offsetRef.current = clampedOffset;

      if (transformRef.current) {
        transformRef.current.style.transform = `translate3d(${clampedOffset.x}px, ${clampedOffset.y}px, 0) scale(${clampedScale})`;
      }

      const rounded = Math.round(clampedScale * 10) / 10;
      setDisplayScale((prev) => (prev === rounded ? prev : rounded));
    },
    [clampOffset]
  );

  const resetZoom = useCallback(() => {
    applyTransform(1, { x: 0, y: 0 });
  }, [applyTransform]);

  const zoomBy = useCallback(
    (delta: number) => {
      const next = clamp(scaleRef.current + delta, MIN_SCALE, MAX_SCALE);
      applyTransform(next, next <= 1 ? { x: 0, y: 0 } : offsetRef.current);
    },
    [applyTransform]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        zoomBy(0.5);
      } else if (e.key === '-') {
        zoomBy(-0.5);
      } else if (e.key === '0') {
        resetZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, resetZoom, zoomBy]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.35 : -0.35;
      const next = clamp(scaleRef.current + step, MIN_SCALE, MAX_SCALE);
      applyTransform(next, next <= 1 ? { x: 0, y: 0 } : offsetRef.current);
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [applyTransform]);

  const toggleDoubleTapZoom = useCallback(
    (clientX: number, clientY: number) => {
      if (scaleRef.current > 1.15) {
        resetZoom();
        return;
      }
      const stage = stageRef.current;
      if (!stage) {
        applyTransform(2.5, { x: 0, y: 0 });
        return;
      }
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const targetScale = 2.5;
      const dx = (cx - clientX) * (targetScale - 1);
      const dy = (cy - clientY) * (targetScale - 1);
      applyTransform(targetScale, { x: dx, y: dy });
    },
    [applyTransform, resetZoom]
  );

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      dragRef.current = null;
      pinchRef.current = {
        startDist: Math.max(1, getTouchDistance(e.touches[0], e.touches[1])),
        startScale: scaleRef.current,
        startOffset: { ...offsetRef.current },
        startMid: getTouchMidpoint(e.touches[0], e.touches[1]),
      };
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      pinchRef.current = null;
      dragRef.current = {
        startX: t.clientX,
        startY: t.clientY,
        startOffset: { ...offsetRef.current },
        moved: false,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
      const nextScale = clamp(
        pinchRef.current.startScale * (dist / pinchRef.current.startDist),
        MIN_SCALE,
        MAX_SCALE
      );

      const stage = stageRef.current;
      let nextOffset = pinchRef.current.startOffset;
      if (stage) {
        const rect = stage.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const scaleRatio = nextScale / pinchRef.current.startScale;
        const focalX = pinchRef.current.startMid.x - cx;
        const focalY = pinchRef.current.startMid.y - cy;
        const panDx = mid.x - pinchRef.current.startMid.x;
        const panDy = mid.y - pinchRef.current.startMid.y;

        nextOffset = {
          x: focalX - (focalX - pinchRef.current.startOffset.x) * scaleRatio + panDx,
          y: focalY - (focalY - pinchRef.current.startOffset.y) * scaleRatio + panDy,
        };
      }

      applyTransform(nextScale, nextOffset);
      return;
    }

    if (e.touches.length === 1 && dragRef.current) {
      const t = e.touches[0];
      const dx = t.clientX - dragRef.current.startX;
      const dy = t.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 6) {
        dragRef.current.moved = true;
      }

      if (scaleRef.current > 1) {
        applyTransform(scaleRef.current, {
          x: dragRef.current.startOffset.x + dx,
          y: dragRef.current.startOffset.y + dy,
        });
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      pinchRef.current = null;
      dragRef.current = {
        startX: t.clientX,
        startY: t.clientY,
        startOffset: { ...offsetRef.current },
        moved: true,
      };
      return;
    }

    if (e.touches.length === 0) {
      pinchRef.current = null;
      const wasDrag = dragRef.current?.moved;
      dragRef.current = null;

      if (!wasDrag && e.changedTouches.length === 1) {
        const t = e.changedTouches[0];
        const now = Date.now();
        const prev = lastTapRef.current;
        if (
          prev &&
          now - prev.time < 280 &&
          Math.hypot(t.clientX - prev.x, t.clientY - prev.y) < 32
        ) {
          lastTapRef.current = null;
          toggleDoubleTapZoom(t.clientX, t.clientY);
          return;
        }
        lastTapRef.current = { time: now, x: t.clientX, y: t.clientY };
      }

      if (scaleRef.current < 1.05) {
        resetZoom();
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOffset: { ...offsetRef.current },
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }
    if (scaleRef.current > 1) {
      applyTransform(scaleRef.current, {
        x: dragRef.current.startOffset.x + dx,
        y: dragRef.current.startOffset.y + dy,
      });
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    const moved = dragRef.current?.moved;
    dragRef.current = null;
    if (!moved && scaleRef.current <= 1 && e.target === stageRef.current) {
      onClose();
    }
  };

  return (
    <m.div
      data-allow-pinch-zoom="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Visualizador de fotografia: ${alt}`}
      className="fixed inset-0 z-50 bg-black/95 flex flex-col select-none touch-none"
    >
      {/* Top Controls (remain fixed at 1x) */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-white/10 border border-white/15 p-1 text-white">
          <button
            type="button"
            onClick={() => zoomBy(-0.5)}
            disabled={displayScale <= MIN_SCALE}
            aria-label="Reduzir imagem"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/15 disabled:opacity-40"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-2 font-sans text-xs font-bold tabular-nums min-w-[44px] text-center">
            {Math.round(displayScale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomBy(0.5)}
            disabled={displayScale >= MAX_SCALE}
            aria-label="Ampliar imagem"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/15 disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
          </button>
          {displayScale > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Repor tamanho original"
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/15 text-[#FF7900]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar ampliação"
          className="w-11 h-11 rounded-full bg-white/15 border border-white/20 text-white flex items-center justify-center hover:bg-white/25"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Pinch / Pan Stage */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={(e) => toggleDoubleTapZoom(e.clientX, e.clientY)}
        className={`flex-1 relative overflow-hidden flex items-center justify-center p-4 touch-none ${
          displayScale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        <div
          ref={transformRef}
          className="will-change-transform flex items-center justify-center max-w-full max-h-full pointer-events-none"
        >
          <OptimizedImage
            src={src}
            alt={alt}
            priority="hero"
            sizes="100vw"
            className="max-w-full max-h-[78vh] rounded-2xl object-contain pointer-events-none select-none"
          />
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="relative z-20 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2 text-center pointer-events-none">
        <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-white/80 font-sans text-[11px]">
          {displayScale > 1
            ? 'Arraste para explorar • Pinça para ajustar • Toque duplo para repor'
            : 'Pinça com dois dedos ou toque duplo para ampliar'}
        </span>
      </div>
    </m.div>
  );
};
