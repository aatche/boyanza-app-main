"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { GalleryPhoto } from "@/types/recipe";

interface LogGalleryFocusedProps {
  photos: GalleryPhoto[];
}

const THUMB_SIZE = 48;
const THUMB_GAP = 6;

export function LogGalleryFocused({ photos }: LogGalleryFocusedProps) {
  const router = useRouter();
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const thumbScrollRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const isScrollingFromThumb = useRef(false);

  const scrollMainTo = useCallback(
    (idx: number) => {
      const el = mainScrollRef.current;
      if (!el) return;
      isScrollingFromThumb.current = true;
      el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
      setTimeout(() => {
        isScrollingFromThumb.current = false;
      }, 400);
    },
    []
  );

  const centerThumb = useCallback(
    (idx: number) => {
      const el = thumbScrollRef.current;
      if (!el) return;
      const thumbWidth = THUMB_SIZE + THUMB_GAP;
      const center = idx * thumbWidth + THUMB_SIZE / 2 - el.clientWidth / 2;
      el.scrollTo({ left: center, behavior: "smooth" });
    },
    []
  );

  const handleMainScroll = useCallback(() => {
    const el = mainScrollRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(idx, photos.length - 1));
    setCurrentIndex((prev) => {
      if (prev !== clamped) {
        centerThumb(clamped);
      }
      return clamped;
    });
  }, [photos.length, centerThumb]);

  useEffect(() => {
    const el = mainScrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleMainScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleMainScroll);
  }, [handleMainScroll]);

  if (photos.length === 0) {
    return (
      <div className="text-center pt-12">
        <p className="text-muted-foreground">No photos to display</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Main carousel */}
      <div
        ref={mainScrollRef}
        className="flex w-full snap-x snap-mandatory overflow-x-auto scrollbar-hide"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {photos.map((photo, i) => (
          <div
            key={`main-${photo.logId}-${photo.storagePath}-${i}`}
            className="w-full shrink-0 snap-center px-4"
          >
            <button
              type="button"
              onClick={() => router.push(`/log/${photo.logId}`)}
              className="relative w-full overflow-hidden rounded-2xl bg-muted"
              style={{ aspectRatio: "3 / 4" }}
            >
              <Image
                src={photo.photoUrl}
                alt=""
                fill
                className="object-cover"
                sizes="100vw"
                priority={i < 2}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-4 pt-12">
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {photo.recipeName ?? "No recipe"}
                    </p>
                    <p className="text-xs text-white/70">
                      {new Date(photo.date).toLocaleDateString()}
                    </p>
                  </div>
                  {photo.score != null && (
                    <span className="shrink-0 rounded-lg bg-white/20 px-2 py-0.5 text-sm font-bold font-mono text-white backdrop-blur-sm">
                      {photo.score}/100
                    </span>
                  )}
                </div>
              </div>
            </button>
          </div>
        ))}
      </div>

      {/* Thumbnail strip */}
      <div
        ref={thumbScrollRef}
        className="flex w-full overflow-x-auto scrollbar-hide px-4"
        style={{
          gap: `${THUMB_GAP}px`,
          WebkitOverflowScrolling: "touch",
        }}
      >
        {photos.map((photo, i) => (
          <button
            key={`thumb-${photo.logId}-${photo.storagePath}-${i}`}
            type="button"
            onClick={() => {
              setCurrentIndex(i);
              scrollMainTo(i);
              centerThumb(i);
            }}
            className={`relative shrink-0 overflow-hidden rounded-lg transition-all duration-200 ${
              i === currentIndex
                ? "ring-2 ring-primary opacity-100 scale-105"
                : "opacity-50 hover:opacity-75"
            }`}
            style={{ width: THUMB_SIZE, height: THUMB_SIZE }}
          >
            <Image
              src={photo.photoUrl}
              alt=""
              fill
              className="object-cover"
              sizes={`${THUMB_SIZE}px`}
            />
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground tabular-nums">
        {currentIndex + 1} / {photos.length}
      </p>
    </div>
  );
}
