import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import humanizeDuration from "humanize-duration"
import type { RecipeVariables } from "@/types/recipe"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const shortHumanizer = humanizeDuration.humanizer({
  language: "shortEn",
  languages: {
    shortEn: {
      y: () => "y",
      mo: () => "mo",
      w: () => "w",
      d: () => "d",
      h: () => "h",
      m: () => "min",
      s: () => "s",
      ms: () => "ms",
    },
  },
  spacer: "",
  delimiter: " ",
  units: ["d", "h", "m"],
  round: true,
})

export function computeTotalTimeMinutes(vars: RecipeVariables): number | null {
  const minFields: (keyof RecipeVariables)[] = [
    "pref_mix_s1_time_min",
    "pref_mix_s2_time_min",
    "pref_ferm_rt_time_min",
    "close_mix_s1_time_min",
    "close_mix_s2_time_min",
    "close_mix_rest_min",
    "close_bulk_ferm_time_min",
    "close_ferm_rt_time_min",
    "close_tempering_time_min",
  ];
  const hourFields: (keyof RecipeVariables)[] = [
    "pref_ferm_ct_time_h",
    "close_ferm_ct_time_h",
  ];

  let total = 0;
  let hasAny = false;

  for (const key of minFields) {
    const v = vars[key];
    if (typeof v === "number") {
      total += v;
      hasAny = true;
    }
  }
  for (const key of hourFields) {
    const v = vars[key];
    if (typeof v === "number") {
      total += v * 60;
      hasAny = true;
    }
  }

  return hasAny ? total : null;
}

export function formatTotalTime(totalMinutes: number): string {
  return shortHumanizer(totalMinutes * 60 * 1000);
}
