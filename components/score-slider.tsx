"use client";

import { Slider } from "@/components/ui/slider";
import { SectionLabel } from "@/components/ui/section-label";

interface ScoreSliderProps {
  value: number;
  onChange: (value: number) => void;
}

export function ScoreSlider({ value, onChange }: ScoreSliderProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <SectionLabel className="mb-0">Score</SectionLabel>
        <span className="text-lg font-bold font-mono text-primary">{value}/100</span>
      </div>
      <Slider
        min={0}
        max={100}
        step={1}
        value={[value]}
        onValueChange={(val) => {
          const arr = Array.isArray(val) ? val : [val];
          onChange(arr[0]);
        }}
        className="[&_[data-slot=slider-range]]:bg-primary [&_[data-slot=slider-thumb]]:border-primary"
      />
    </div>
  );
}
