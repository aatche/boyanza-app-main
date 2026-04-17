"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useForm, FormProvider, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import type { PizzaLogWithPhotos, Recipe, RecipeVariables } from "@/types/recipe";
import { EMPTY_VARIABLES } from "@/types/recipe";
import { VARIABLE_META } from "@/lib/constants";
import { logEditFormSchema, type LogEditFormData } from "@/lib/schemas";
import { RecipePicker } from "@/components/recipe-picker";
import { ScoreSlider } from "@/components/score-slider";
import { VariableForm } from "@/components/variable-form";
import { VoiceTextInput } from "@/components/voice-text-input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, Camera, ImageIcon, Pencil, X } from "lucide-react";
import { compressImages } from "@/lib/compress-image";
import { SectionLabel } from "@/components/ui/section-label";

export default function LogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const supabase = createClient();
  const [log, setLog] = useState<PizzaLogWithPhotos | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showOverrides, setShowOverrides] = useState(false);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [newPhotoUrls, setNewPhotoUrls] = useState<string[]>([]);

  const form = useForm<LogEditFormData>({
    resolver: zodResolver(logEditFormSchema),
    defaultValues: {
      notes: "",
      score: 50,
      overrides: { ...EMPTY_VARIABLES },
    },
  });

  const fetchLog = useCallback(async () => {
    const { data } = await supabase
      .from("pizza_logs")
      .select("*, pizza_photos(*), recipe:recipes(id, name)")
      .eq("id", id)
      .single();
    if (data) setLog(data as unknown as PizzaLogWithPhotos);
  }, [id, supabase]);

  useEffect(() => {
    fetchLog();
  }, [fetchLog]);

  const startEditing = () => {
    if (!log) return;
    form.reset({
      score: log.score ?? 50,
      notes: log.notes ?? "",
      overrides: { ...EMPTY_VARIABLES, ...(log.variable_overrides ?? {}) },
    });
    setSelectedRecipe(
      log.recipe
        ? ({ id: log.recipe.id, name: log.recipe.name } as Recipe)
        : null
    );
    setShowOverrides(
      !!log.variable_overrides &&
        Object.keys(log.variable_overrides).length > 0
    );
    setNewPhotos([]);
    setNewPhotoUrls([]);
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setNewPhotos([]);
    setNewPhotoUrls([]);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const compressed = await compressImages(Array.from(files));
    setNewPhotos((prev) => [...prev, ...compressed]);
    compressed.forEach((file) => {
      setNewPhotoUrls((prev) => [...prev, URL.createObjectURL(file)]);
    });
  };

  const onSubmit = async (data: LogEditFormData) => {
    if (!user || !log) return;
    setSaving(true);
    try {
      const nonNullOverrides = Object.fromEntries(
        Object.entries(data.overrides).filter(([, v]) => v != null)
      );

      const { error } = await supabase
        .from("pizza_logs")
        .update({
          score: data.score,
          notes: data.notes || null,
          recipe_id: selectedRecipe?.id ?? null,
          variable_overrides:
            Object.keys(nonNullOverrides).length > 0
              ? nonNullOverrides
              : null,
        })
        .eq("id", log.id);

      if (error) throw error;

      for (const photo of newPhotos) {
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

      setEditing(false);
      setNewPhotos([]);
      setNewPhotoUrls([]);
      await fetchLog();
      toast.success("Log updated");
    } catch {
      toast.error("Failed to update log");
    } finally {
      setSaving(false);
    }
  };

  if (!log) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-16 rounded-2xl" />
      </div>
    );
  }

  if (editing) {
    return (
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="p-4 max-w-lg mx-auto"
        >
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold">Edit Log</h1>
            <button
              type="button"
              onClick={cancelEditing}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Recipe */}
          <div className="mb-6">
            <SectionLabel>Recipe</SectionLabel>
            <RecipePicker
              selected={selectedRecipe}
              onSelect={setSelectedRecipe}
            />
          </div>

          {/* Photos */}
          <div className="mb-6">
            <SectionLabel>Photos</SectionLabel>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {log.pizza_photos.map((photo) => {
                const url = supabase.storage
                  .from("pizza-photos")
                  .getPublicUrl(photo.storage_path).data.publicUrl;
                return (
                  <div
                    key={photo.id}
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
                );
              })}
              {newPhotoUrls.map((url, i) => (
                <div
                  key={`new-${i}`}
                  className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden ring-2 ring-ring"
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

          {/* Notes */}
          <div className="mb-6">
            <SectionLabel>Notes</SectionLabel>
            <Controller
              name="notes"
              control={form.control}
              render={({ field }) => (
                <VoiceTextInput value={field.value} onChange={field.onChange} />
              )}
            />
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

          {/* Variable Overrides */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full mb-4"
            onClick={() => setShowOverrides(!showOverrides)}
          >
            {showOverrides ? "Hide Variable Overrides" : "Variable Overrides"}
          </Button>

          {showOverrides && (
            <div className="mb-6">
              <VariableForm prefix="overrides" />
            </div>
          )}

          {/* Save */}
          <Button
            type="submit"
            size="lg"
            className="w-full mb-12"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </FormProvider>
    );
  }

  return (
    <div className="p-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <Link
          href="/log"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Logs
        </Link>
        <Button
          variant="outline"
          size="sm"
          onClick={startEditing}
          className="gap-1.5"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
      </div>

      {/* Photos */}
      {log.pizza_photos.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-2 mb-6">
          {log.pizza_photos.map((photo) => {
            const url = supabase.storage
              .from("pizza-photos")
              .getPublicUrl(photo.storage_path).data.publicUrl;
            return (
              <div
                key={photo.id}
                className="relative w-64 h-64 shrink-0 rounded-2xl overflow-hidden"
              >
                <Image
                  src={url}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="256px"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Score */}
      {log.score != null && (
        <div className="bg-card rounded-2xl border border-border p-6 mb-4 text-center">
          <p className="text-5xl font-bold font-mono text-primary">
            {log.score}
          </p>
          <p className="text-muted-foreground mt-1">/ 100</p>
        </div>
      )}

      {/* Recipe */}
      {log.recipe && (
        <Link
          href={`/recipes/${log.recipe.id}`}
          className="block bg-card rounded-2xl border border-border p-4 mb-4 hover:border-primary/40 transition-colors"
        >
          <SectionLabel className="mb-1">Recipe</SectionLabel>
          <p className="font-semibold">{log.recipe.name}</p>
        </Link>
      )}

      {/* Notes */}
      {log.notes && (
        <div className="bg-card rounded-2xl border border-border p-4 mb-4">
          <SectionLabel className="mb-2">Notes</SectionLabel>
          <p className="leading-6 whitespace-pre-wrap">{log.notes}</p>
        </div>
      )}

      {/* Variable Overrides */}
      {log.variable_overrides &&
        Object.keys(log.variable_overrides).length > 0 && (() => {
          const entries = Object.entries(log.variable_overrides as Partial<RecipeVariables>)
            .filter(([, v]) => v != null);
          if (entries.length === 0) return null;
          return (
            <div className="bg-card rounded-2xl border border-amber-500/30 p-4 mb-4">
              <SectionLabel className="mb-3 text-amber-500">Overrides</SectionLabel>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                {entries.map(([key, value]) => {
                  const meta = VARIABLE_META[key];
                  const label = meta?.label ?? key;
                  const unit = meta?.unit ?? "";
                  const isText = typeof value === "string";
                  return (
                    <div key={key} className={isText ? "col-span-2" : ""}>
                      <p className="text-xs text-muted-foreground truncate">{label}</p>
                      <p className={`text-sm font-medium text-amber-500 ${isText ? "" : "font-mono"}`}>
                        {String(value)}{unit ? ` ${unit}` : ""}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

      {/* Date */}
      <div className="bg-card rounded-2xl border border-border p-4 mb-12">
        <SectionLabel className="mb-1">Date</SectionLabel>
        <p>{new Date(log.created_at).toLocaleString()}</p>
      </div>
    </div>
  );
}
