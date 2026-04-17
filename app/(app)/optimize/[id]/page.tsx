"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { VARIABLE_META } from "@/lib/constants";
import type {
  OptimizationRun,
  GeneratedExperiment,
  Recipe,
} from "@/types/recipe";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Loader2, RefreshCw, Clock } from "lucide-react";
import { toast } from "sonner";
import { SectionLabel } from "@/components/ui/section-label";
import { Markdown } from "@/components/ui/markdown";
import { PIZZA_LOADING_JOKES } from "@/constants/pizza-jokes";
import { computeTotalTimeMinutes, formatTotalTime } from "@/lib/utils";

const POLL_INTERVAL_MS = 3000;

export default function OptimizationResultsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loadingJoke, setLoadingJoke] = useState("");
  const jokeInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const triggerFired = useRef(false);

  const pickRandomJoke = useCallback(() => {
    setLoadingJoke(
      PIZZA_LOADING_JOKES[Math.floor(Math.random() * PIZZA_LOADING_JOKES.length)]
    );
  }, []);

  const fetchRun = useCallback(async () => {
    const { data: runData } = await supabase
      .from("optimization_runs")
      .select("*")
      .eq("id", id)
      .single();
    if (!runData) return null;
    const typedRun = runData as OptimizationRun;
    setRun(typedRun);

    if (typedRun.status === "completed" && typedRun.generated_recipe_ids?.length) {
      const { data: recipeData } = await supabase
        .from("recipes")
        .select("*")
        .in("id", typedRun.generated_recipe_ids);
      if (recipeData) setRecipes(recipeData as Recipe[]);
    }

    return typedRun;
  }, [id, supabase]);

  useEffect(() => {
    fetchRun().then((r) => {
      if (r && r.status === "pending" && !triggerFired.current) {
        triggerFired.current = true;
        fetch(`/api/optimize/${id}/generate`, { method: "POST" });
      }
    });
  }, [fetchRun, id]);

  useEffect(() => {
    const isLoading = !run || run.status === "pending" || run.status === "generating";
    if (!isLoading) {
      if (jokeInterval.current) clearInterval(jokeInterval.current);
      return;
    }

    pickRandomJoke();
    jokeInterval.current = setInterval(pickRandomJoke, 4000);

    const poll = setInterval(() => {
      fetchRun();
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(poll);
      if (jokeInterval.current) clearInterval(jokeInterval.current);
    };
  }, [run?.status, fetchRun, pickRandomJoke]);

  const handleDeleteClick = () => {
    if (!run) return;
    setConfirmOpen(true);
  };

  const executeDelete = async () => {
    if (!run) return;

    const recipeIds = run.generated_recipe_ids ?? [];

    setConfirmOpen(false);
    setDeleting(true);
    try {
      if (recipeIds.length > 0) {
        await supabase
          .from("recipes")
          .update({ deleted_at: new Date().toISOString() })
          .in("id", recipeIds);
      }
      await supabase.from("optimization_runs").delete().eq("id", run.id);
      toast.success("Optimization run deleted");
      router.push("/optimize");
    } catch {
      toast.error("Failed to delete optimization run");
      setDeleting(false);
    }
  };

  const handleRetry = async () => {
    if (!run) return;
    await supabase
      .from("optimization_runs")
      .update({ status: "pending", error_message: null })
      .eq("id", run.id);
    setRun({ ...run, status: "pending", error_message: null });
    triggerFired.current = false;
    fetch(`/api/optimize/${run.id}/generate`, { method: "POST" });
  };

  if (!run) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (run.status === "pending" || run.status === "generating") {
    return (
      <div className="p-4 max-w-lg mx-auto flex flex-col items-center justify-center min-h-[60vh] text-center gap-6">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <div>
          <h1 className="text-xl font-bold mb-2">
            Generating {run.num_experiments} experiment{run.num_experiments > 1 ? "s" : ""}…
          </h1>
          <p className="text-muted-foreground text-sm min-h-[1.5rem] transition-opacity">
            {loadingJoke}
          </p>
        </div>
        <p className="text-xs text-muted-foreground/60">
          You can leave this page — generation continues in the background
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-2"
          onClick={handleDeleteClick}
          disabled={deleting}
        >
          <Trash2 className="h-4 w-4" />
          Cancel & Delete
        </Button>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this generation?</AlertDialogTitle>
              <AlertDialogDescription>
                This will delete the optimization run. Any generation in progress
                will be discarded.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep Waiting</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={executeDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  if (run.status === "failed") {
    return (
      <div className="p-4 max-w-lg mx-auto flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
        <div className="rounded-full bg-destructive/10 p-4">
          <span className="text-3xl">💥</span>
        </div>
        <h1 className="text-xl font-bold">Generation Failed</h1>
        <p className="text-sm text-muted-foreground max-w-sm">
          {run.error_message ?? "Something went wrong while generating experiments."}
        </p>
        <Button onClick={handleRetry} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const experiments =
    (run.response as { experiments: GeneratedExperiment[] } | null)
      ?.experiments ?? [];

  return (
    <div className="p-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold">Generated Experiments</h1>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDeleteClick}
          disabled={deleting}
          className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        {new Date(run.created_at).toLocaleString()} &middot;{" "}
        {run.num_experiments} experiments
      </p>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete optimization run?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this run and all its generated
              experiments. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={executeDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-4 mb-12">
        {experiments.map((exp, index) => {
          const matchingRecipe = run.generated_recipe_ids?.[index]
            ? recipes.find((r) => r.id === run.generated_recipe_ids[index])
            : undefined;
          const vars = exp.variables;
          const keyChanges = Object.entries(vars)
            .filter(([, v]) => v != null)
            .slice(0, 8);

          const totalMin = computeTotalTimeMinutes(vars);

          return (
            <div
              key={index}
              className="bg-card rounded-2xl border border-border p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <h2 className="font-bold text-lg">{exp.name}</h2>
                  {matchingRecipe && (
                    <p className="text-sm text-muted-foreground">{matchingRecipe.name}</p>
                  )}
                </div>
                <Badge
                  variant="secondary"
                  className="bg-purple-100 text-purple-700 shrink-0"
                >
                  AI
                </Badge>
              </div>

              {totalMin != null && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatTotalTime(totalMin)}</span>
                </div>
              )}

              {/* Rationale */}
              <div className="bg-purple-50 rounded-xl p-3 mb-3 border border-purple-200">
                <Markdown className="text-purple-700">{exp.rationale}</Markdown>
              </div>

              {/* Changes */}
              {exp.changes_from_best && (
                <div className="bg-secondary rounded-xl p-3 mb-3">
                  <SectionLabel className="mb-1">Changes From Best</SectionLabel>
                  <Markdown>{exp.changes_from_best}</Markdown>
                </div>
              )}

              {/* Key Variables */}
              <div className="mb-3">
                <SectionLabel className="mb-2">Key Variables</SectionLabel>
                {keyChanges.map(([key, val]) => {
                  const meta = VARIABLE_META[key];
                  const stagePrefix = meta?.section?.startsWith("Preferment")
                    ? "Pref."
                    : meta?.section?.startsWith("Closing Dough")
                      ? "Close."
                      : null;
                  return (
                    <div
                      key={key}
                      className="flex justify-between py-1 border-b border-border last:border-0"
                    >
                      <span className="text-sm text-muted-foreground">
                        {stagePrefix && (
                          <span className="text-xs font-medium text-primary mr-1">
                            {stagePrefix}
                          </span>
                        )}
                        {meta?.label ?? key}
                      </span>
                      <span className="text-sm font-medium font-mono">
                        {String(val)}
                        {meta?.unit ? ` ${meta.unit}` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Navigate to recipe */}
              {matchingRecipe && (
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-primary/20 text-primary hover:bg-primary/10"
                  onClick={() =>
                    router.push(`/recipes/${matchingRecipe.id}`)
                  }
                >
                  View Full Recipe
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
