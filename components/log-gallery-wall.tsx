"use client";

import Image from "next/image";
import Link from "next/link";
import type { GalleryPhoto } from "@/types/recipe";

interface LogGalleryWallProps {
  photos: GalleryPhoto[];
}

export function LogGalleryWall({ photos }: LogGalleryWallProps) {
  if (photos.length === 0) {
    return (
      <div className="text-center pt-12">
        <p className="text-muted-foreground">No photos to display</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-0.5">
      {photos.map((photo, i) => (
        <Link
          key={`${photo.logId}-${photo.storagePath}-${i}`}
          href={`/log/${photo.logId}`}
          className="relative aspect-square overflow-hidden bg-muted"
        >
          <Image
            src={photo.photoUrl}
            alt=""
            fill
            className="object-cover transition-opacity hover:opacity-90"
            sizes="33vw"
          />
          {photo.score != null && (
            <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold font-mono text-white backdrop-blur-sm">
              {photo.score}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
