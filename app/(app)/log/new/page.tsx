"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useForm, FormProvider, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import type { Recipe, MakingSession, StepState, RecipeVariables } from "@/types/recipe";
import { EMPTY_VARIABLES } from "@/types/recipe";
import { logFormSchema, type LogFormData } from "@/lib/schemas";
import { RecipePicker } from "@/components/recipe-picker";
import { ScoreSlider } from "@/components/score-slider";
import { VariableForm } from "@/components/variable-form";
import { VoiceTextInput } from "@/components/voice-text-input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Camera, ImageIcon, Info } from "lucide-react";
import { compressImages } from "@/lib/compress-image";
import { SectionLabel } from "@/components/ui/section-label";

function mergeActualValues(
  stepStates: StepState[]
): Partial<RecipeVariables> {
  const merged: Record<string, string | number> = {};
  for (const step of stepStates) {
    if (step.actual_values) {
      Object.assign(merged, step.actual_values);
    }
  }
  return merged as Partial<RecipeVariables>;
}

export default function NewLogPage() {
  return (
    <Suspense>
      <NewLogPageContent />
    </Suspense>
  );
}

function NewLogPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId");
  const { user } = useAuth();
  const supabase = createClient();
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showOverrides, setShowOverrides] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fromSession, setFromSession] = useState<MakingSession | null>(null);

  const form = useForm<LogFormData>({
    resolver: zodResolver(logFormSchema),
    defaultValues: {
      notes: "",
      score: 50,
      overrides: { ...EMPTY_VARIABLES },
    },
  });

  const loadFromSession = useCallback(async () => {
    if (!sessionId) return;
    const { data: sessionData } = await supabase
      .from("making_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();
    if (!sessionData) return;

    const session = sessionData as unknown as MakingSession;
    setFromSession(session);

    const { data: recipeData } = await supabase
      .from("recipes")
      .select("*")
      .eq("id", session.recipe_id)
      .single();
    if (recipeData) {
      setSelectedRecipe(recipeData as Recipe);
    }

    const overrides = mergeActualValues(session.step_states);
    if (Object.keys(overrides).length > 0) {
      const current = form.getValues("overrides");
      form.reset({
        ...form.getValues(),
        overrides: { ...current, ...overrides },
      });
      setShowOverrides(true);
    }
  }, [sessionId, supabase, form]);

  useEffect(() => {
    loadFromSession();
  }, [loadFromSession]);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const compressed = await compressImages(Array.from(files));
    setPhotos((prev) => [...prev, ...compressed]);
    compressed.forEach((file) => {
      setPhotoPreviewUrls((prev) => [...prev, URL.createObjectURL(file)]);
    });
  };

  const onSubmit = async (data: LogFormData) => {
    if (!user) return;
    setSaving(true);
    try {
      const nonNullOverrides = Object.fromEntries(
        Object.entries(data.overrides).filter(([, v]) => v != null)
      );

      const { data: log, error } = await supabase
        .from("pizza_logs")
        .insert({
          user_id: user.id,
          recipe_id: selectedRecipe?.id ?? null,
          making_session_id: fromSession?.id ?? null,
          score: data.score,
          notes: data.notes || null,
          variable_overrides:
            Object.keys(nonNullOverrides).length > 0
              ? nonNullOverrides
              : null,
        })
        .select()
        .single();

      if (error) throw error;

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

      if (fromSession) {
        router.push(`/making/${fromSession.id}`);
      } else {
        router.push("/log");
      }
    } catch {
      toast.error("Failed to save log");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="p-4 max-w-lg mx-auto"
      >
        <h1 className="text-2xl font-bold mb-6">New Log</h1>

        {fromSession && (
          <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-3 flex items-start gap-2">
            <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">
              Pre-filled from making session on{" "}
              <span className="font-medium text-foreground">
                {new Date(fromSession.started_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
              </span>
            </p>
          </div>
        )}

        {fromSession ? (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">Recipe</p>
            <p className="font-medium">{selectedRecipe?.name ?? "—"}</p>
          </div>
        ) : (
          <RecipePicker selected={selectedRecipe} onSelect={setSelectedRecipe} />
        )}

        <div className="mt-6">
          <SectionLabel>Photos</SectionLabel>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {photoPreviewUrls.map((url, i) => (
              <div
                key={i}
                className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden"
              >
                <Image
                  src={url}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="96px"
                />
              </div>
            ))}
            <label className="flex flex-col w-24 h-24 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-card cursor-pointer hover:border-primary/40 transition-colors">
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
            <label className="flex flex-col w-24 h-24 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-card cursor-pointer hover:border-primary/40 transition-colors">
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

        <div className="mt-6">
          <SectionLabel>Notes</SectionLabel>
          <Controller
            name="notes"
            control={form.control}
            render={({ field }) => (
              <VoiceTextInput value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <div className="mt-6">
          <Controller
            name="score"
            control={form.control}
            render={({ field }) => (
              <ScoreSlider value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full mt-6"
          onClick={() => setShowOverrides(!showOverrides)}
        >
          {showOverrides ? "Hide Variable Overrides" : "Add Variable Overrides"}
        </Button>

        {showOverrides && (
          <div className="mt-4">
            <VariableForm prefix="overrides" />
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full mt-6 mb-12"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Log"}
        </Button>
      </form>
    </FormProvider>
  );
}
