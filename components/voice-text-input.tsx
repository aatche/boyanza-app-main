"use client";

import { useState } from "react";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { transcribeAudio } from "@/app/actions/gemini";
import { toast } from "sonner";
import { Mic, Square, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceTextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function VoiceTextInput({
  value,
  onChange,
  placeholder = "How did it turn out?",
}: VoiceTextInputProps) {
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();
  const [isTranscribing, setIsTranscribing] = useState(false);

  const handleRecordToggle = async () => {
    if (isRecording) {
      setIsTranscribing(true);
      try {
        const result = await stopRecording();
        if (result) {
          const text = await transcribeAudio(result.base64, result.mimeType);
          onChange(value ? value + "\n\n" + text : text);
        }
      } catch {
        toast.error("Failed to transcribe audio");
      } finally {
        setIsTranscribing(false);
      }
    } else {
      try {
        await startRecording();
      } catch {
        toast.error("Microphone access is required");
      }
    }
  };

  return (
    <div className="relative">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex field-sizing-content min-h-[120px] w-full rounded-lg border border-input bg-transparent px-2.5 py-2 pr-12 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
      />
      <button
        type="button"
        onClick={handleRecordToggle}
        disabled={isTranscribing}
        className={cn(
          "absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full transition-colors",
          isRecording
            ? "bg-destructive text-destructive-foreground animate-pulse"
            : isTranscribing
              ? "bg-muted text-muted-foreground"
              : "bg-primary/10 text-primary hover:bg-primary/20"
        )}
      >
        {isTranscribing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isRecording ? (
          <Square className="h-3.5 w-3.5" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}
