"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import { MAKING_STEPS, VARIABLE_META } from "@/lib/constants";
import {
  useStopwatches,
  formatDuration,
  formatEta,
  requestNotificationPermission,
  sendNotification,
} from "@/hooks/use-timer";
import type {
  MakingSession,
  Recipe,
  StepState,
  TimerState,
  RecipeVariables,
} from "@/types/recipe";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Check, CheckCircle2, ChevronLeft, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function MakingSessionPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const recipeId = searchParams.get("recipeId");
  const router = useRouter();
  const { user } = useAuth();
  const supabase = createClient();
  const [session, setSession] = useState<MakingSession | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [totalFlourG, setTotalFlourG] = useState<number>(0);
  const [logCount, setLogCount] = useState(0);

  const elapsedTimes = useStopwatches(session?.step_states ?? []);

  const createSession = useCallback(async () => {
    if (!user || !recipeId || id !== "new") return;
    const { data: recipeData } = await supabase
      .from("recipes")
      .select("*")
      .eq("id", recipeId)
      .single();
    if (!recipeData) return;

    const stepStates: StepState[] = MAKING_STEPS.map((_, index) => ({
      index,
      status: index === 0 ? "active" : "pending",
      timer_started_at: null,
      timer_duration_sec: null,
      timer_finished: false,
      notes: null,
      actual_values: null,
    }));

    const { data: newSession } = await supabase
      .from("making_sessions")
      .insert({
        user_id: user.id,
        recipe_id: recipeId,
        batch_size: 1,
        current_step: 0,
        step_states: stepStates,
        status: "active",
      })
      .select()
      .single();

    if (newSession) {
      const s = newSession as unknown as MakingSession;
      setSession(s);
      setRecipe(recipeData as Recipe);
      if (s.batch_size > 1) setTotalFlourG(s.batch_size);
      router.replace(`/making/${newSession.id}`);
    }
  }, [user, recipeId, id, router, supabase]);

  const fetchLogCount = useCallback(async (sessionId: string) => {
    const { count } = await supabase
      .from("pizza_logs")
      .select("*", { count: "exact", head: true })
      .eq("making_session_id", sessionId);
    setLogCount(count ?? 0);
  }, [supabase]);

  const fetchSession = useCallback(async () => {
    if (id === "new") return;
    const { data } = await supabase
      .from("making_sessions")
      .select("*")
      .eq("id", id)
      .single();
    if (data) {
      const s = data as unknown as MakingSession;
      setSession(s);
      if (s.batch_size > 1) setTotalFlourG(s.batch_size);
      const { data: recipeData } = await supabase
        .from("recipes")
        .select("*")
        .eq("id", data.recipe_id)
        .single();
      if (recipeData) setRecipe(recipeData as Recipe);
      if (s.status === "completed") fetchLogCount(s.id);
    }
  }, [id, supabase, fetchLogCount]);

  useEffect(() => {
    if (id === "new") {
      createSession();
    } else {
      fetchSession();
    }
  }, [id, createSession, fetchSession]);

  const updateStepStates = async (newStates: StepState[]) => {
    if (!session) return;
    const updated = { ...session, step_states: newStates };
    setSession(updated);
    await supabase
      .from("making_sessions")
      .update({ step_states: newStates, current_step: updated.current_step })
      .eq("id", session.id);
  };

  const startTimer = async (stepIndex: number, timerIndex?: number) => {
    if (!session || !recipe) return;

    const granted = await requestNotificationPermission();
    if (!granted) {
      toast.info("Enable notifications in your browser for timer alerts");
    }

    const stepDef = MAKING_STEPS[stepIndex];
    const timers = (stepDef as { timers?: Array<{ var: string; unit: string; label: string }> }).timers;

    if (timers && timerIndex != null) {
      const timer = timers[timerIndex];
      const rawValue = (recipe.variables[timer.var as keyof RecipeVariables] as number | null) ?? 0;
      const durationSec = timer.unit === "h" ? rawValue * 3600 : rawValue * 60;

      if (durationSec > 0) {
        setTimeout(() => {
          sendNotification(
            `${timer.label} — Target reached`,
            `${recipe.name}: ${timer.label} has reached its target time`
          );
        }, durationSec * 1000);
      }

      const newStates = [...session.step_states];
      const current = newStates[stepIndex];
      const timerStates: TimerState[] = current.timer_states
        ? [...current.timer_states]
        : timers.map(() => ({ started_at: null, duration_sec: null, finished: false }));
      timerStates[timerIndex] = {
        ...timerStates[timerIndex],
        started_at: new Date().toISOString(),
        duration_sec: durationSec,
      };
      newStates[stepIndex] = { ...current, timer_states: timerStates };
      await updateStepStates(newStates);
      return;
    }

    if (!stepDef.timerVar) return;

    const rawValue =
      (recipe.variables[stepDef.timerVar as keyof RecipeVariables] as
        | number
        | null) ?? 0;

    const durationSec =
      stepDef.timerUnit === "h" ? rawValue * 3600 : rawValue * 60;

    if (durationSec > 0) {
      setTimeout(() => {
        sendNotification(
          `${stepDef.name} — Target reached`,
          `${recipe.name}: ${stepDef.name} has reached its target time`
        );
      }, durationSec * 1000);
    }

    const newStates = [...session.step_states];
    newStates[stepIndex] = {
      ...newStates[stepIndex],
      timer_started_at: new Date().toISOString(),
      timer_duration_sec: durationSec,
    };
    await updateStepStates(newStates);
  };

  const finishMultiTimer = async (stepIndex: number, timerIndex: number) => {
    if (!session || !recipe) return;
    const stepDef = MAKING_STEPS[stepIndex];
    const timers = (stepDef as { timers?: Array<{ var: string; unit: string; label: string }> }).timers;
    if (!timers) return;

    const newStates = [...session.step_states];
    const current = newStates[stepIndex];
    const timerStates: TimerState[] = current.timer_states
      ? [...current.timer_states]
      : timers.map(() => ({ started_at: null, duration_sec: null, finished: false }));

    const ts = timerStates[timerIndex];
    if (ts.started_at) {
      const elapsedSec = (Date.now() - new Date(ts.started_at).getTime()) / 1000;
      const timer = timers[timerIndex];
      const actualInUnit = timer.unit === "h"
        ? Math.round((elapsedSec / 3600) * 100) / 100
        : Math.round(elapsedSec / 60 * 10) / 10;
      const plannedValue = recipe.variables[timer.var as keyof RecipeVariables] as number | null;
      if (plannedValue == null || Math.abs(actualInUnit - plannedValue) > 0.05) {
        const actualValues = { ...(current.actual_values ?? {}), [timer.var]: actualInUnit };
        newStates[stepIndex] = { ...current, actual_values: actualValues };
      }
    }

    timerStates[timerIndex] = { ...timerStates[timerIndex], finished: true };
    newStates[stepIndex] = { ...newStates[stepIndex], timer_states: timerStates };
    await updateStepStates(newStates);
  };

  const completeStep = async (stepIndex: number) => {
    if (!session) return;
    const newStates = [...session.step_states];
    const stepDef = MAKING_STEPS[stepIndex];
    const currentState = newStates[stepIndex];

    let actualValues = currentState.actual_values
      ? { ...currentState.actual_values }
      : null;

    if (stepDef.timerVar && currentState.timer_started_at) {
      const elapsedSec =
        (Date.now() - new Date(currentState.timer_started_at).getTime()) / 1000;
      const actualInUnit =
        stepDef.timerUnit === "h"
          ? Math.round((elapsedSec / 3600) * 100) / 100
          : Math.round(elapsedSec / 60 * 10) / 10;
      const plannedValue = recipe?.variables[
        stepDef.timerVar as keyof RecipeVariables
      ] as number | null;
      if (plannedValue == null || Math.abs(actualInUnit - plannedValue) > 0.05) {
        actualValues = { ...(actualValues ?? {}), [stepDef.timerVar]: actualInUnit };
      }
    }

    newStates[stepIndex] = {
      ...currentState,
      status: "completed",
      timer_finished: true,
      actual_values: actualValues,
    };

    const nextStep = stepIndex + 1;
    if (nextStep < MAKING_STEPS.length) {
      newStates[nextStep] = { ...newStates[nextStep], status: "active" };
    }

    const updatedSession = {
      ...session,
      step_states: newStates,
      current_step: Math.min(nextStep, MAKING_STEPS.length - 1),
    };
    setSession(updatedSession);
    await supabase
      .from("making_sessions")
      .update({
        step_states: newStates,
        current_step: updatedSession.current_step,
        ...(nextStep >= MAKING_STEPS.length && {
          status: "completed",
          completed_at: new Date().toISOString(),
        }),
      })
      .eq("id", session.id);
  };

  const goBackToStep = async (targetIndex: number) => {
    if (!session || targetIndex < 0) return;
    const newStates = session.step_states.map((s, i) => {
      if (i === targetIndex) {
        return {
          ...s,
          status: "active" as const,
          timer_started_at: null,
          timer_duration_sec: null,
          timer_finished: false,
          timer_states: null,
        };
      }
      if (i > targetIndex) {
        return {
          ...s,
          status: "pending" as const,
          timer_started_at: null,
          timer_duration_sec: null,
          timer_finished: false,
          timer_states: null,
        };
      }
      return s;
    });

    const updatedSession = {
      ...session,
      step_states: newStates,
      current_step: targetIndex,
      status: "active" as const,
      completed_at: null,
    };
    setSession(updatedSession);
    await supabase
      .from("making_sessions")
      .update({
        step_states: newStates,
        current_step: targetIndex,
        status: "active",
        completed_at: null,
      })
      .eq("id", session.id);
  };

  const PCT_BASE: Record<string, "preferment_flour" | "closing_flour" | "total_flour"> = {
    pref_flour_backbone_pct: "preferment_flour",
    pref_flour_texture_pct: "preferment_flour",
    pref_flour_flavor_pct: "preferment_flour",
    pref_hydration_pct: "preferment_flour",
    pref_yeast_pct: "preferment_flour",
    pref_salt_pct: "preferment_flour",
    close_preferment_pct: "total_flour",
    close_flour_backbone_pct: "closing_flour",
    close_flour_texture_pct: "closing_flour",
    close_flour_flavor_pct: "closing_flour",
    close_hydration_pct: "total_flour",
    close_initial_hydration_pct: "total_flour",
    close_yeast_pct: "total_flour",
    close_salt_pct: "total_flour",
  };

  const computeFlourBases = (): { preferment: number; closing: number } => {
    if (!recipe || totalFlourG <= 0) return { preferment: 0, closing: 0 };
    const prefPct = (recipe.variables.close_preferment_pct ?? 0) as number;
    const preferment = totalFlourG * prefPct / 100;
    return { preferment, closing: totalFlourG - preferment };
  };

  const fmtGrams = (g: number, varKey: string) => {
    const isYeast = varKey.includes("yeast");
    return isYeast ? g.toFixed(2) : Math.round(g).toString();
  };

  const formatVarDisplay = (
    key: string,
    value: string | number | null,
  ): { label: string; display: string; baseHint?: string; fullWidth?: boolean; addDisplay?: string; totalDisplay?: string; addLabel?: string } => {
    const meta = VARIABLE_META[key];
    const label = meta?.label ?? key;
    if (value == null || value === "") return { label, display: "—" };
    if (typeof value === "string") return { label, display: value };

    const base = PCT_BASE[key];
    const SPLIT_VARS: Record<string, keyof RecipeVariables> = {
      close_initial_hydration_pct: "pref_hydration_pct",
      close_salt_pct: "pref_salt_pct",
      close_yeast_pct: "pref_yeast_pct",
    };
    const isSplitVar = key in SPLIT_VARS;
    const isBassinage = key === "close_hydration_pct";

    if (base) {
      const baseHint = base === "preferment_flour" ? "of pref. flour" : base === "closing_flour" ? "of closing flour" : "of total flour";

      // Percentage display mode
      if (displayUnit === "%") {
        const pctFormatted = parseFloat((value as number).toPrecision(3)).toString();
        return { label: label.replace(" %", ""), display: `${pctFormatted} %`, baseHint, fullWidth: isSplitVar || isBassinage };
      }

      // Grams display mode — need flour weight
      if (totalFlourG > 0) {
        const { preferment, closing } = computeFlourBases();
        let flourBase = totalFlourG;
        if (base === "preferment_flour") flourBase = preferment;
        else if (base === "closing_flour") flourBase = closing;

        const grams = flourBase * (value as number) / 100;
        const formatted = fmtGrams(grams, key);

        if (isSplitVar && recipe) {
          const prefPct = (recipe.variables[SPLIT_VARS[key]] ?? 0) as number;
          const prefGrams = preferment * prefPct / 100;
          const toAdd = grams - prefGrams;
          const fmtAdd = fmtGrams(toAdd, key);
          return { label: label.replace(" %", ""), display: `${fmtAdd} g`, addDisplay: `${fmtAdd} g`, totalDisplay: `${formatted} g`, fullWidth: true };
        }

        // Hydration: "to add" = total water - initial hydration water (bassinage portion)
        if (isBassinage && recipe) {
          const initialPct = (recipe.variables.close_initial_hydration_pct ?? 0) as number;
          const initialGrams = totalFlourG * initialPct / 100;
          const toAdd = grams - initialGrams;
          const fmtAdd = fmtGrams(toAdd, key);
          return { label: label.replace(" %", ""), display: `${fmtAdd} g`, addDisplay: `${fmtAdd} g`, totalDisplay: `${formatted} g`, fullWidth: true, addLabel: "to add after initial" };
        }

        return { label: label.replace(" %", ""), display: `${formatted} g` };
      }
    }

    if (meta?.unit) return { label, display: `${value} ${meta.unit}` };
    return { label, display: String(value) };
  };

  const computeWeightSummary = () => {
    if (!recipe || totalFlourG <= 0) return null;
    const v = recipe.variables;
    const prefPct = (v.close_preferment_pct ?? 0) as number;
    const prefFlour = totalFlourG * prefPct / 100;
    const prefWater = prefFlour * ((v.pref_hydration_pct ?? 0) as number) / 100;
    const prefYeast = prefFlour * ((v.pref_yeast_pct ?? 0) as number) / 100;
    const prefSalt = prefFlour * ((v.pref_salt_pct ?? 0) as number) / 100;
    const prefermentTotal = prefFlour + prefWater + prefYeast + prefSalt;

    const closeFlour = totalFlourG - prefFlour;
    const totalWater = totalFlourG * ((v.close_hydration_pct ?? 0) as number) / 100;
    const totalSalt = totalFlourG * ((v.close_salt_pct ?? 0) as number) / 100;
    const totalYeast = totalFlourG * ((v.close_yeast_pct ?? 0) as number) / 100;
    const closeWater = totalWater - prefWater;
    const closeSalt = totalSalt - prefSalt;
    const closeYeast = totalYeast - prefYeast;
    const closingTotal = closeFlour + closeWater + closeSalt + closeYeast;

    const doughTotal = totalFlourG + totalWater + totalSalt + totalYeast;

    return { prefermentTotal, closingTotal, doughTotal };
  };

  const saveTotalFlour = async (grams: number) => {
    setTotalFlourG(grams);
    if (!session) return;
    await supabase
      .from("making_sessions")
      .update({ batch_size: grams || 1 })
      .eq("id", session.id);
  };

  const deleteSession = async () => {
    if (!session) return;
    await supabase.from("making_sessions").delete().eq("id", session.id);
    toast.success("Session deleted");
    router.push("/making");
  };

  const [displayUnit, setDisplayUnit] = useState<"g" | "%">("g");
  const [editingVar, setEditingVar] = useState<{ step: number; key: string } | null>(null);

  const setActualValue = async (stepIndex: number, varKey: string, value: number) => {
    if (!session) return;
    const newStates = [...session.step_states];
    const current = newStates[stepIndex];
    newStates[stepIndex] = {
      ...current,
      actual_values: { ...(current.actual_values ?? {}), [varKey]: value },
    };
    setSession({ ...session, step_states: newStates });
    setEditingVar(null);
    await supabase
      .from("making_sessions")
      .update({ step_states: newStates })
      .eq("id", session.id);
  };

  const clearActualValue = async (stepIndex: number, varKey: string) => {
    if (!session) return;
    const newStates = [...session.step_states];
    const current = newStates[stepIndex];
    if (!current.actual_values) return;
    const { [varKey]: _, ...rest } = current.actual_values;
    newStates[stepIndex] = {
      ...current,
      actual_values: Object.keys(rest).length > 0 ? rest : null,
    };
    setSession({ ...session, step_states: newStates });
    setEditingVar(null);
    await supabase
      .from("making_sessions")
      .update({ step_states: newStates })
      .eq("id", session.id);
  };

  if (!session || !recipe) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-3 rounded-full" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  }

  const completedCount = session.step_states.filter(
    (s) => s.status === "completed"
  ).length;


  return (
    <div className="flex flex-col h-[100dvh] max-w-lg mx-auto">
      {/* Header — sticky */}
      <div className="shrink-0 p-4 pb-3 bg-background z-10 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/making"
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0 -ml-1 p-1"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-xl font-bold truncate">{recipe.name}</h1>
            <Link
              href={`/recipes/${recipe.id}`}
              className="text-muted-foreground hover:text-primary transition-colors shrink-0"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive h-8 w-8"
                />
              }
            >
              <Trash2 className="h-4 w-4" />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete session?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this making session. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={deleteSession}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex-1 bg-secondary rounded-full h-3 overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all"
              style={{
                width: `${(completedCount / MAKING_STEPS.length) * 100}%`,
              }}
            />
          </div>
          <span className="text-sm text-muted-foreground">
            <span className="font-mono">{completedCount}/{MAKING_STEPS.length}</span>
          </span>
        </div>

        {/* Total flour input */}
        <div className="flex items-center gap-2 mt-3">
          <label htmlFor="flour" className="text-sm text-muted-foreground whitespace-nowrap">
            Total flour
          </label>
          <div className="relative flex-1">
            <Input
              id="flour"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 1000"
              className="h-8 pr-8 font-mono text-sm"
              value={totalFlourG || ""}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                saveTotalFlour(isNaN(v) ? 0 : v);
              }}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">g</span>
          </div>
          <div className="flex h-8 rounded-md border border-input overflow-hidden shrink-0">
            <button
              onClick={() => setDisplayUnit("g")}
              className={`px-2.5 text-xs font-medium transition-colors ${
                displayUnit === "g"
                  ? "bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              g
            </button>
            <button
              onClick={() => setDisplayUnit("%")}
              className={`px-2.5 text-xs font-medium transition-colors ${
                displayUnit === "%"
                  ? "bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              %
            </button>
          </div>
        </div>


      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
      {/* Completion card */}
      {session.status === "completed" && (() => {
        const overrideCount = session.step_states.reduce((acc, s) => {
          return acc + (s.actual_values ? Object.keys(s.actual_values).length : 0);
        }, 0);
        return (
          <div className="mb-4 rounded-2xl border border-green-600/30 bg-green-600/5 p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <h2 className="font-semibold text-green-600">Session completed</h2>
            </div>
            {session.completed_at && (
              <p className="text-xs text-muted-foreground mb-2">
                Finished {new Date(session.completed_at).toLocaleDateString(undefined, { dateStyle: "medium" })} at {new Date(session.completed_at).toLocaleTimeString(undefined, { timeStyle: "short" })}
              </p>
            )}
            {overrideCount > 0 && (
              <p className="text-sm text-muted-foreground mb-3">
                {overrideCount} value{overrideCount > 1 ? "s" : ""} differed from recipe
              </p>
            )}
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {logCount > 0
                  ? `${logCount} pizza${logCount > 1 ? "s" : ""} logged`
                  : "No pizzas logged yet"}
              </p>
              <Button
                size="sm"
                onClick={() => router.push(`/log/new?sessionId=${session.id}`)}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Plus className="h-4 w-4 mr-1" />
                Log a pizza
              </Button>
            </div>
          </div>
        );
      })()}

      {/* Steps */}
      <div className="space-y-3">
        {MAKING_STEPS.map((stepDef, index) => {
          const stepState = session.step_states[index];
          const isActive = stepState?.status === "active";
          const isCompleted = stepState?.status === "completed";
          const timers = (stepDef as { timers?: Array<{ var: string; unit: string; label: string }> }).timers;
          const hasMultiTimers = timers && timers.length > 0;
          const hasTimer = stepDef.timerVar != null;
          const timerRunning =
            stepState?.timer_started_at && !stepState?.timer_finished;
          const elapsed = elapsedTimes[String(index)];
          const targetSec = stepState?.timer_duration_sec ?? 0;
          const isOvertime = elapsed != null && elapsed > targetSec;

          const actuals = stepState?.actual_values ?? {};
          const varsWithValues = isActive
            ? stepDef.ingredientVars
                .map((key) => {
                  const raw = recipe.variables[key as keyof RecipeVariables];
                  const override = actuals[key] as number | undefined;
                  const { label, display: plannedDisplay, baseHint, fullWidth, addDisplay, totalDisplay, addLabel } = formatVarDisplay(key, raw as string | number | null);
                  const overrideDisplay = override != null
                    ? formatVarDisplay(key, override).display
                    : null;
                  return { key, label, plannedDisplay, overrideDisplay, raw, override, isNumeric: typeof raw === "number", baseHint, fullWidth, addDisplay, totalDisplay, addLabel };
                })
                .filter((v) => v.raw != null && v.raw !== "")
            : [];

          return (
            <div
              key={index}
              className={`rounded-2xl border p-4 ${
                isActive
                  ? "bg-card border-primary"
                  : isCompleted
                    ? "bg-card/50 border-border"
                    : "bg-card/30 border-border"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isCompleted
                      ? "bg-green-600 text-white"
                      : isActive
                        ? "bg-primary text-white"
                        : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </div>
                <span
                  className={`font-semibold flex-1 ${
                    isCompleted
                      ? "text-muted-foreground"
                      : isActive
                        ? "text-foreground"
                        : "text-muted-foreground/60"
                  }`}
                >
                  {stepDef.name}
                </span>
                {isCompleted && (
                  <button
                    onClick={() => goBackToStep(index)}
                    className="text-xs text-muted-foreground hover:text-primary flex items-center gap-0.5 transition-colors"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    Redo
                  </button>
                )}
              </div>

              {(isActive || isCompleted) && (
                <>
                  <p className="text-sm text-muted-foreground mb-3 ml-9">
                    {stepDef.description}
                  </p>

                  {/* Recipe variables for this step */}
                  {isActive && varsWithValues.length > 0 && (
                    <div className="ml-9 mb-3 bg-secondary/50 rounded-xl p-3 overflow-hidden">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                        {varsWithValues.map((v) => {
                          const isText = !v.isNumeric;
                          const isEditing = editingVar?.step === index && editingVar?.key === v.key;
                          const hasOverride = v.override != null;

                          if (isEditing) {
                            return (
                              <div key={v.key} className="col-span-2 flex items-center gap-2">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-muted-foreground truncate">{v.label}</p>
                                  <Input
                                    autoFocus
                                    type="number"
                                    inputMode="decimal"
                                    className="h-7 font-mono text-sm mt-0.5"
                                    defaultValue={v.override ?? (v.raw as number)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        const val = parseFloat((e.target as HTMLInputElement).value);
                                        if (!isNaN(val)) setActualValue(index, v.key, val);
                                      }
                                      if (e.key === "Escape") setEditingVar(null);
                                    }}
                                    onBlur={(e) => {
                                      const val = parseFloat(e.target.value);
                                      if (!isNaN(val) && val !== v.raw) {
                                        setActualValue(index, v.key, val);
                                      } else {
                                        setEditingVar(null);
                                      }
                                    }}
                                  />
                                  <p className="text-[10px] text-muted-foreground mt-0.5">planned: {v.plannedDisplay}</p>
                                </div>
                              </div>
                            );
                          }

                          if (v.addDisplay && v.totalDisplay && !hasOverride) {
                            return (
                              <div key={v.key} className="col-span-2 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-xs text-muted-foreground">{v.label}</p>
                                  <p className="text-sm font-medium font-mono text-foreground">{v.totalDisplay}</p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-[11px] text-muted-foreground">{v.addLabel ?? "to add"}</p>
                                  <p className="text-sm font-bold font-mono text-foreground">{v.addDisplay}</p>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={v.key}
                              className={`min-w-0 ${isText || v.fullWidth || v.baseHint ? "col-span-2" : ""}`}
                            >
                              <p className="text-xs text-muted-foreground truncate">{v.label}</p>
                              <div className="flex items-center gap-1">
                                <p className={`text-sm font-medium ${hasOverride ? "text-amber-500" : "text-foreground"} ${isText ? "" : "font-mono"}`}>
                                  {hasOverride ? v.overrideDisplay : v.plannedDisplay}
                                </p>
                                {v.baseHint && (
                                  <span className="text-[10px] text-muted-foreground/60 italic">{v.baseHint}</span>
                                )}
                                {v.isNumeric && !hasOverride && (
                                  <button
                                    onClick={() => setEditingVar({ step: index, key: v.key })}
                                    className="text-muted-foreground/40 hover:text-primary transition-colors p-0.5 shrink-0"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                                {hasOverride && (
                                  <button
                                    onClick={() => clearActualValue(index, v.key)}
                                    className="text-amber-500/60 hover:text-amber-500 transition-colors p-0.5 shrink-0"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                              {hasOverride && (
                                <p className="text-[10px] text-muted-foreground">planned: {v.plannedDisplay}</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Checklist */}
                  {isActive && stepDef.checkItems.length > 0 && (
                    <div className="ml-9 mb-3 space-y-0.5">
                      {stepDef.checkItems.map((item, ci) => (
                        <p key={ci} className="text-sm text-muted-foreground">
                          &bull; {item}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Multi-timer stopwatches */}
                  {isActive && hasMultiTimers && (
                    <div className="ml-9 mb-3 space-y-2">
                      {timers!.map((timer, ti) => {
                        const ts = stepState?.timer_states?.[ti];
                        const timerElapsed = elapsedTimes[`${index}:${ti}`];
                        const timerTarget = ts?.duration_sec ?? 0;
                        const timerOver = timerElapsed != null && timerElapsed > timerTarget;
                        const timerRunning = ts?.started_at && !ts?.finished;
                        const timerDone = ts?.finished;
                        const allPreviousDone = timers!.slice(0, ti).every(
                          (_, pi) => stepState?.timer_states?.[pi]?.finished
                        );
                        const canStart = !timerRunning && !timerDone && (ti === 0 || allPreviousDone);

                        return (
                          <div key={ti}>
                            <p className={`text-xs font-medium mb-1 ${timerDone ? "text-green-600" : timerRunning ? "text-primary" : "text-muted-foreground"}`}>
                              {timerDone && <Check className="h-3 w-3 inline mr-1" />}
                              {timer.label}
                            </p>
                            {timerRunning ? (
                              <div className="bg-secondary rounded-xl p-3 text-center">
                                <p className={`text-2xl font-bold font-mono ${timerOver ? "text-amber-500" : "text-primary"}`}>
                                  {timerElapsed != null ? formatDuration(timerElapsed) : "--:--"}
                                </p>
                                {(timerTarget > 0 || timerOver) && (
                                  <p className={`text-xs mt-1 ${timerOver ? "text-amber-500 font-medium" : "text-muted-foreground"}`}>
                                    {timerOver
                                      ? `+${formatDuration(timerElapsed! - timerTarget)} over target`
                                      : `target ${formatDuration(timerTarget)}`}
                                  </p>
                                )}
                                {timerTarget > 0 && !timerOver && timerElapsed != null && (
                                  <div className="mt-2 bg-muted rounded-full h-1.5 overflow-hidden">
                                    <div
                                      className="bg-primary h-full rounded-full transition-all duration-1000"
                                      style={{ width: `${Math.min(100, (timerElapsed / timerTarget) * 100)}%` }}
                                    />
                                  </div>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="mt-2"
                                  onClick={() => finishMultiTimer(index, ti)}
                                >
                                  Done
                                </Button>
                              </div>
                            ) : canStart ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="w-full border-primary/20 text-primary hover:bg-primary/10"
                                onClick={() => startTimer(index, ti)}
                              >
                                Start {timer.label}
                              </Button>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Single stopwatch */}
                  {isActive && hasTimer && !hasMultiTimers && (
                    <div className="ml-9 mb-3">
                      {timerRunning ? (
                        <div className="bg-secondary rounded-xl p-3 text-center">
                          <p className={`text-3xl font-bold font-mono ${isOvertime ? "text-amber-500" : "text-primary"}`}>
                            {elapsed != null
                              ? formatDuration(elapsed)
                              : "--:--"}
                          </p>
                          {(targetSec > 0 || isOvertime) && (
                            <p className={`text-xs mt-1 ${isOvertime ? "text-amber-500 font-medium" : "text-muted-foreground"}`}>
                              {isOvertime
                                ? `+${formatDuration(elapsed! - targetSec)} over target`
                                : `target ${formatDuration(targetSec)}`}
                            </p>
                          )}
                          {targetSec > 0 && !isOvertime && elapsed != null && (
                            <p className="text-xs text-muted-foreground/70 mt-0.5">
                              {formatEta(targetSec - elapsed)}
                            </p>
                          )}
                          {targetSec > 0 && !isOvertime && elapsed != null && (
                            <div className="mt-2 bg-muted rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-primary h-full rounded-full transition-all duration-1000"
                                style={{ width: `${Math.min(100, (elapsed / targetSec) * 100)}%` }}
                              />
                            </div>
                          )}
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          className="w-full border-primary/20 text-primary hover:bg-primary/10"
                          onClick={() => startTimer(index)}
                        >
                          Start Stopwatch
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Action buttons */}
                  {isActive && (
                    <div className="ml-9 flex gap-2">
                      {index > 0 && (
                        <Button
                          variant="outline"
                          className="flex items-center gap-1"
                          onClick={() => goBackToStep(index - 1)}
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Back
                        </Button>
                      )}
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => completeStep(index)}
                      >
                        Complete Step
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
