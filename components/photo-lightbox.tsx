"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface PhotoLightboxProps {
  urls: string[];
  initialIndex: number;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function pinchDistance(touches: React.TouchList | TouchList): number {
  const [a, b] = [touches[0], touches[1]];
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

export function PhotoLightbox({
  urls,
  initialIndex,
  onClose,
}: PhotoLightboxProps) {
  const [index, setIndex] = useState(initialIndex);

  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const lastTapRef = useRef(0);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const translateStartRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const isPanningRef = useRef(false);

  const isZoomed = scale > 1.05;

  const resetZoom = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, []);

  const prev = useCallback(() => {
    setIndex((i) => (i > 0 ? i - 1 : urls.length - 1));
    resetZoom();
  }, [urls.length, resetZoom]);

  const next = useCallback(() => {
    setIndex((i) => (i < urls.length - 1 ? i + 1 : 0));
    resetZoom();
  }, [urls.length, resetZoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        isZoomed ? resetZoom() : onClose();
      }
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next, isZoomed, resetZoom]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener("gesturestart", prevent);
    el.addEventListener("gesturechange", prevent);
    return () => {
      el.removeEventListener("gesturestart", prevent);
      el.removeEventListener("gesturechange", prevent);
    };
  }, []);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isZoomed) {
      resetZoom();
    } else {
      setScale(DOUBLE_TAP_SCALE);
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        setTranslate({
          x: (cx - e.clientX) * (DOUBLE_TAP_SCALE - 1),
          y: (cy - e.clientY) * (DOUBLE_TAP_SCALE - 1),
        });
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = pinchDistance(e.touches);
      pinchStartScaleRef.current = scale;
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      const dt = now - lastTapRef.current;
      lastTapRef.current = now;

      if (dt < 300 && dt > 0) {
        if (isZoomed) {
          resetZoom();
        } else {
          const touch = e.touches[0];
          setScale(DOUBLE_TAP_SCALE);
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            setTranslate({
              x: (cx - touch.clientX) * (DOUBLE_TAP_SCALE - 1),
              y: (cy - touch.clientY) * (DOUBLE_TAP_SCALE - 1),
            });
          }
        }
        return;
      }

      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      translateStartRef.current = { ...translate };
      movedRef.current = false;
      isPanningRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      const dist = pinchDistance(e.touches);
      const newScale = clamp(
        pinchStartScaleRef.current * (dist / pinchStartDistRef.current),
        MIN_SCALE,
        MAX_SCALE
      );
      setScale(newScale);
      if (newScale <= 1.05) setTranslate({ x: 0, y: 0 });
      return;
    }

    if (e.touches.length === 1 && touchStartRef.current) {
      const dx = e.touches[0].clientX - touchStartRef.current.x;
      const dy = e.touches[0].clientY - touchStartRef.current.y;

      if (!movedRef.current && Math.hypot(dx, dy) > 5) {
        movedRef.current = true;
        isPanningRef.current = isZoomed;
      }

      if (isPanningRef.current) {
        setTranslate({
          x: translateStartRef.current.x + dx,
          y: translateStartRef.current.y + dy,
        });
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (pinchStartDistRef.current !== null && e.touches.length < 2) {
      pinchStartDistRef.current = null;
      if (scale <= 1.05) resetZoom();
      return;
    }

    if (touchStartRef.current && e.changedTouches.length === 1) {
      if (!isPanningRef.current && movedRef.current && !isZoomed) {
        const dx =
          e.changedTouches[0].clientX - touchStartRef.current.x;
        if (Math.abs(dx) > 50) {
          dx > 0 ? prev() : next();
        }
      }
    }

    touchStartRef.current = null;
    movedRef.current = false;
    isPanningRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    const delta = -e.deltaY * 0.005;
    const newScale = clamp(scale + delta, MIN_SCALE, MAX_SCALE);
    setScale(newScale);
    if (newScale <= 1.05) {
      setTranslate({ x: 0, y: 0 });
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 touch-none"
      onClick={() => !isZoomed && onClose()}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
      >
        <X className="h-5 w-5" />
      </button>

      {urls.length > 1 && !isZoomed && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            className="absolute left-3 z-10 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            className="absolute right-3 z-10 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div
        className="relative h-[80vh] w-[90vw] max-w-2xl"
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        style={{
          transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
          transition: isPanningRef.current ? "none" : "transform 0.2s ease-out",
          willChange: "transform",
        }}
      >
        <Image
          src={urls[index]}
          alt=""
          fill
          className="object-contain"
          sizes="90vw"
          priority
          draggable={false}
        />
      </div>

      {urls.length > 1 && !isZoomed && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
          {urls.map((_, i) => (
            <button
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                setIndex(i);
                resetZoom();
              }}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-6 bg-white" : "w-1.5 bg-white/40"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
