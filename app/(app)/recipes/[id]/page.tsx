"use client";

import { useState, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { VARIABLE_META, SECTIONS } from "@/lib/constants";
import type { Recipe, PizzaPhoto, PizzaLog, RecipeVariables } from "@/types/recipe";
import { EMPTY_VARIABLES } from "@/types/recipe";
import { recipeFormSchema, type RecipeFormData } from "@/lib/schemas";
import { VariableForm } from "@/components/variable-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Link from "next/link";
import { ArrowLeft, Clock, Pencil, Trash2, X } from "lucide-react";
import { PhotoLightbox } from "@/components/photo-lightbox";
import { SectionLabel } from "@/components/ui/section-label";
import { Markdown } from "@/components/ui/markdown";
import { computeTotalTimeMinutes, formatTotalTime } from "@/lib/utils";

interface LogWithPhotos extends PizzaLog {
  pizza_photos: PizzaPhoto[];
}

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [logs, setLogs] = useState<LogWithPhotos[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const form = useForm<RecipeFormData>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: {
      name: "",
      description: "",
      variables: { ...EMPTY_VARIABLES },
    },
  });

  const fetchData = useCallback(async () => {
    const [recipeRes, logsRes] = await Promise.all([
      supabase.from("recipes").select("*").eq("id", id).single(),
      supabase
        .from("pizza_logs")
        .select("*, pizza_photos(*)")
        .eq("recipe_id", id)
        .order("created_at", { ascending: false }),
    ]);
    if (recipeRes.data) setRecipe(recipeRes.data as Recipe);
    if (logsRes.data) setLogs(logsRes.data as unknown as LogWithPhotos[]);
  }, [id, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const photos = logs.flatMap((log) => log.pizza_photos);

  const avgScore = logs.length
    ? Math.round(
        logs.reduce((sum, l) => sum + (l.score ?? 0), 0) /
          logs.filter((l) => l.score != null).length
      )
    : null;

  const startEditing = () => {
    if (!recipe) return;
    form.reset({
      name: recipe.name,
      description: recipe.description ?? "",
      variables: { ...EMPTY_VARIABLES, ...recipe.variables },
    });
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
  };

  const onSubmit = async (data: RecipeFormData) => {
    if (!recipe) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("recipes")
        .update({
          name: data.name.trim(),
          description: data.description.trim() || null,
          variables: data.variables,
        })
        .eq("id", recipe.id);

      if (error) throw error;

      setEditing(false);
      await fetchData();
      toast.success("Recipe updated");
    } catch {
      toast.error("Failed to update recipe");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!recipe) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from("recipes")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", recipe.id);
      if (error) throw error;
      toast.success("Recipe deleted");
      router.push("/recipes");
    } catch {
      toast.error("Failed to delete recipe");
    } finally {
      setDeleting(false);
    }
  };

  if (!recipe) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
        <div className="flex gap-3">
          <Skeleton className="h-24 flex-1 rounded-2xl" />
          <Skeleton className="h-24 flex-1 rounded-2xl" />
        </div>
        <Skeleton className="h-40 rounded-2xl" />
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
            <h1 className="text-2xl font-bold">Edit Recipe</h1>
            <button
              type="button"
              onClick={cancelEditing}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Name */}
          <div className="mb-6">
            <SectionLabel>Name</SectionLabel>
            <Input placeholder="Recipe name" {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive mt-1">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="mb-6">
            <SectionLabel>Description</SectionLabel>
            <Textarea
              placeholder="What makes this recipe special?"
              rows={3}
              {...form.register("description")}
            />
          </div>

          {/* Variables */}
          <div className="mb-6">
            <SectionLabel>Variables</SectionLabel>
            <VariableForm prefix="variables" />
          </div>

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
      <div className="mb-6">
        <Link
          href="/recipes"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Recipes
        </Link>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{recipe.name}</h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={startEditing}
            className="gap-1.5 shrink-0 mt-1"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        </div>
        {recipe.description && (
          <div className="mt-2">
            <Markdown className="text-muted-foreground">{recipe.description}</Markdown>
          </div>
        )}
        {recipe.is_llm_generated && recipe.llm_rationale && (
          <div className="bg-purple-50 rounded-xl p-3 mt-3 border border-purple-200">
            <p className="text-xs font-medium text-purple-700 mb-1">
              AI RATIONALE
            </p>
            <Markdown className="text-purple-700">{recipe.llm_rationale}</Markdown>
          </div>
        )}
        {(() => {
          const totalMin = computeTotalTimeMinutes(recipe.variables);
          if (totalMin == null) return null;
          return (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-3">
              <Clock className="h-3.5 w-3.5" />
              <span>Total time: {formatTotalTime(totalMin)}</span>
            </div>
          );
        })()}
      </div>

      {/* Stats */}
      <div className="flex gap-3 mb-6">
        {avgScore != null && (
          <div className="flex-1 bg-card rounded-2xl border border-border p-4 text-center">
            <p className="text-3xl font-bold font-mono text-primary">
              {avgScore}
            </p>
            <p className="text-xs text-muted-foreground mt-1">avg score</p>
          </div>
        )}
        <div className="flex-1 bg-card rounded-2xl border border-border p-4 text-center">
          <p className="text-3xl font-bold font-mono">{logs.length}</p>
          <p className="text-xs text-muted-foreground mt-1">logs</p>
        </div>
      </div>

      {/* Photos */}
      <div className="mb-6">
        <SectionLabel>Photos</SectionLabel>
        {photos.length > 0 ? (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {photos.map((photo, i) => {
              const url = supabase.storage
                .from("pizza-photos")
                .getPublicUrl(photo.storage_path).data.publicUrl;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(i)}
                  className="relative w-40 h-40 shrink-0 rounded-xl overflow-hidden focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <Image
                    src={url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="160px"
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground/60">No photos yet</p>
        )}
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          urls={photos.map(
            (p) =>
              supabase.storage.from("pizza-photos").getPublicUrl(p.storage_path)
                .data.publicUrl
          )}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      {/* Variables */}
      <div className="mb-6">
        <SectionLabel>Variables</SectionLabel>
        {(() => {
          const PCT_BASE: Record<string, string> = {
            pref_flour_backbone_pct: "of pref. flour",
            pref_flour_texture_pct: "of pref. flour",
            pref_flour_flavor_pct: "of pref. flour",
            pref_hydration_pct: "of pref. flour",
            pref_yeast_pct: "of pref. flour",
            pref_salt_pct: "of pref. flour",
            close_preferment_pct: "of total flour",
            close_flour_backbone_pct: "of closing flour",
            close_flour_texture_pct: "of closing flour",
            close_flour_flavor_pct: "of closing flour",
            close_hydration_pct: "of total flour",
            close_initial_hydration_pct: "of total flour",
            close_yeast_pct: "of total flour",
            close_salt_pct: "of total flour",
          };

          return SECTIONS.map((section) => {
            const fields = Object.entries(VARIABLE_META).filter(
              ([, meta]) => meta.section === section.key
            );
            const filledFields = fields.filter(
              ([key]) =>
                recipe.variables[key as keyof RecipeVariables] != null
            );

            if (filledFields.length === 0) return null;

            return (
              <div
                key={section.key}
                className="bg-card rounded-2xl border border-border p-4 mb-3"
              >
                <p className="font-semibold mb-3">{section.title}</p>
                {filledFields.map(([key, meta]) => {
                  const baseHint = PCT_BASE[key];
                  return (
                    <div
                      key={key}
                      className="flex justify-between py-1.5 border-b border-border last:border-0"
                    >
                      <span className="text-sm text-muted-foreground">
                        {meta.label}
                      </span>
                      <span className="text-sm font-medium font-mono">
                        {baseHint && (
                          <span className="text-[10px] font-normal font-sans text-muted-foreground/60 italic mr-1.5">{baseHint}</span>
                        )}
                        {String(
                          recipe.variables[key as keyof RecipeVariables]
                        )}
                        {meta.unit ? ` ${meta.unit}` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          });
        })()}
      </div>

      {/* Actions */}
      <div className="space-y-3 mb-12">
        <Button
          size="lg"
          className="w-full"
          onClick={() => router.push(`/making/new?recipeId=${recipe.id}`)}
        >
          Start Making
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          onClick={() => router.push(`/recipes/new?prefillId=${recipe.id}`)}
        >
          Duplicate as New Experiment
        </Button>

        <AlertDialog>
          <AlertDialogTrigger
            render={<Button variant="outline" size="lg" />}
            className="w-full text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Recipe
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete recipe?</AlertDialogTitle>
              <AlertDialogDescription>
                &ldquo;{recipe.name}&rdquo; will be removed from your recipe
                list. Your existing logs will be preserved.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
