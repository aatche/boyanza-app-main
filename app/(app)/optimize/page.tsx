"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import type { Recipe, PizzaLog, OptimizationRun } from "@/types/recipe";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { SectionLabel } from "@/components/ui/section-label";
import { NumberSelector } from "@/components/ui/number-selector";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function OptimizeIndex() {
  const router = useRouter();
  const { user } = useAuth();
  const supabase = createClient();
  const [numExperiments, setNumExperiments] = useState(3);
  const [userHint, setUserHint] = useState("");
  const [launching, setLaunching] = useState(false);
  const [pastRuns, setPastRuns] = useState<OptimizationRun[]>([]);

  const fetchRuns = useCallback(async () => {
    const { data } = await supabase
      .from("optimization_runs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);
    if (data) setPastRuns(data as OptimizationRun[]);
  }, [supabase]);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  const runOptimization = async () => {
    if (!user) return;
    setLaunching(true);
    try {
      const [recipesRes, logsRes] = await Promise.all([
        supabase
          .from("recipes")
          .select("*")
          .eq("user_id", user.id)
          .is("deleted_at", null)
          .order("created_at", { ascending: false }),
        supabase
          .from("pizza_logs")
          .select("*, recipe:recipes(name)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      const recipes = (recipesRes.data ?? []) as Recipe[];
      const logs = (logsRes.data ?? []) as (PizzaLog & {
        recipe: { name: string } | null;
      })[];

      const recipeHistory = recipes
        .map((r) => {
          const recipeLogs = logs.filter((l) => l.recipe_id === r.id);
          const scores = recipeLogs
            .filter((l) => l.score != null)
            .map((l) => l.score!);
          const avgScore = scores.length
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : null;
          const notes = recipeLogs
            .filter((l) => l.notes)
            .map((l) => `- ${l.notes}`)
            .join("\n");

          return `### ${r.name}${r.is_llm_generated ? " (AI-generated)" : ""}
Variables: ${JSON.stringify(r.variables, null, 2)}
Average Score: ${avgScore ?? "no logs yet"}
Log count: ${recipeLogs.length}
${notes ? `Notes:\n${notes}` : ""}`;
        })
        .join("\n\n---\n\n");

      const { data: run, error: insertError } = await supabase
        .from("optimization_runs")
        .insert({
          user_id: user.id,
          num_experiments: numExperiments,
          prompt_context: recipeHistory.substring(0, 10000),
          user_hint: userHint.trim() || null,
          status: "pending",
        })
        .select()
        .single();

      if (insertError) throw new Error(insertError.message);
      if (!run) throw new Error("Failed to create optimization run");

      fetch(`/api/optimize/${run.id}/generate`, { method: "POST" });

      router.push(`/optimize/${run.id}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to launch optimization";
      toast.error(message);
      setLaunching(false);
    }
  };

  const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    pending: { label: "Queued", variant: "secondary" },
    generating: { label: "Generating…", variant: "default" },
    completed: { label: "Done", variant: "outline" },
    failed: { label: "Failed", variant: "destructive" },
  };

  return (
    <div className="p-4 max-w-lg mx-auto">
      <PageHeader
        title="Optimization Lab"
        description="AI-powered experiment generation using your recipe history and pizza science guide. Balances exploration of new approaches with exploitation of what works."
      />

      <SectionCard className="mb-6">
        <SectionLabel>Experiments to Generate</SectionLabel>
        <NumberSelector
          options={[1, 2, 3, 5]}
          value={numExperiments}
          onChange={setNumExperiments}
          disabled={launching}
        />
      </SectionCard>

      <SectionCard className="mb-6">
        <SectionLabel>Directions (Optional)</SectionLabel>
        <textarea
          className="w-full rounded-xl bg-secondary text-sm p-3 placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring/40"
          rows={3}
          placeholder="e.g. Try higher hydration, explore a biga-based preferment, reduce salt..."
          value={userHint}
          onChange={(e) => setUserHint(e.target.value)}
          disabled={launching}
        />
      </SectionCard>

      <Button
        size="lg"
        className="w-full mb-8"
        onClick={runOptimization}
        disabled={launching}
      >
        {launching ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Launching…
          </span>
        ) : (
          `Generate ${numExperiments} Experiment${numExperiments > 1 ? "s" : ""}`
        )}
      </Button>

      {pastRuns.length > 0 && (
        <div>
          <SectionLabel>Past Runs</SectionLabel>
          <div className="space-y-3">
            {pastRuns.map((run) => {
              const meta = STATUS_LABELS[run.status] ?? STATUS_LABELS.completed;
              return (
                <button
                  key={run.id}
                  className="w-full text-left rounded-2xl border border-border bg-card p-4 hover:border-primary/40 transition-colors"
                  onClick={() => router.push(`/optimize/${run.id}`)}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium flex items-center gap-2">
                      {run.num_experiments} experiment
                      {run.num_experiments > 1 ? "s" : ""}
                      <Badge variant={meta.variant} className="text-xs">
                        {meta.label}
                      </Badge>
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {new Date(run.created_at).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
