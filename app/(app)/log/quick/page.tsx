"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import type { Recipe } from "@/types/recipe";
import { quickLogFormSchema, type QuickLogFormData } from "@/lib/schemas";
import { RecipePicker } from "@/components/recipe-picker";
import { ScoreSlider } from "@/components/score-slider";
import { VoiceTextInput } from "@/components/voice-text-input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Camera, ImageIcon, X } from "lucide-react";
import { compressImages } from "@/lib/compress-image";
import { SectionLabel } from "@/components/ui/section-label";

export default function QuickLogPage() {
  const router = useRouter();
  const { user } = useAuth();
  const supabase = createClient();
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [saving, setSaving] = useState(false);

  const form = useForm<QuickLogFormData>({
    resolver: zodResolver(quickLogFormSchema),
    defaultValues: { score: 50 },
  });

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const compressed = await compressImages(Array.from(files));
    setPhotos((prev) => [...prev, ...compressed]);
    compressed.forEach((file) => {
      setPhotoPreviewUrls((prev) => [...prev, URL.createObjectURL(file)]);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: QuickLogFormData) => {
    if (!user) return;
    setSaving(true);
    try {
      const { data: log, error: logError } = await supabase
        .from("pizza_logs")
        .insert({
          user_id: user.id,
          recipe_id: selectedRecipe?.id ?? null,
          score: data.score,
          notes: notes || null,
          audio_transcript: notes || null,
        })
        .select()
        .single();

      if (logError) throw logError;

      for (const photo of photos) {
        const path = `${user.id}/${log.id}/${Date.now()}.jpg`;
        const arrayBuffer = await photo.arrayBuffer();

        await supabase.storage
          .from("pizza-photos")
          .upload(path, arrayBuffer, { contentType: "image/jpeg" });

        await supabase.from("pizza_photos").insert({
          pizza_log_id: log.id,
          storage_path: path,
        });
      }

      router.push("/log");
    } catch {
      toast.error("Failed to save log");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="p-4 max-w-lg mx-auto"
    >
      <h1 className="text-2xl font-bold mb-6">Quick Log</h1>

      {/* Photos */}
      <div className="mb-6">
        <SectionLabel>Photos</SectionLabel>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {photoPreviewUrls.map((url, i) => (
            <div
              key={i}
              className="relative w-28 h-28 shrink-0 rounded-xl overflow-hidden group"
            >
              <Image
                src={url}
                alt=""
                fill
                className="object-cover"
                sizes="112px"
              />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <label className="flex flex-col w-28 h-28 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-card cursor-pointer hover:border-primary/40 transition-colors">
            <Camera className="h-5 w-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Camera</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
          <label className="flex flex-col w-28 h-28 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-card cursor-pointer hover:border-primary/40 transition-colors">
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Gallery</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
        </div>
      </div>

      {/* Notes */}
      <div className="mb-6">
        <SectionLabel>Notes</SectionLabel>
        <VoiceTextInput value={notes} onChange={setNotes} />
      </div>

      {/* Recipe Picker */}
      <div className="mb-6">
        <SectionLabel>Recipe</SectionLabel>
        <RecipePicker selected={selectedRecipe} onSelect={setSelectedRecipe} />
      </div>

      {/* Score */}
      <div className="mb-6">
        <Controller
          name="score"
          control={form.control}
          render={({ field }) => (
            <ScoreSlider value={field.value} onChange={field.onChange} />
          )}
        />
      </div>

      {/* Save */}
      <Button
        type="submit"
        size="lg"
        className="w-full mb-12"
        disabled={saving}
      >
        {saving ? "Saving..." : "Save Log"}
      </Button>
    </form>
  );
}
