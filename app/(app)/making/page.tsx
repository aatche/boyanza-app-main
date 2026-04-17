"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { MAKING_STEPS } from "@/lib/constants";
import { formatDuration, formatEta } from "@/hooks/use-timer";
import type { MakingSession, Recipe, RecipeVariables, StepState } from "@/types/recipe";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CheckCircle2, Clock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface SessionWithRecipe extends MakingSession {
  recipe: Pick<Recipe, "id" | "name" | "variables">;
}

interface CompletedSessionWithMeta extends SessionWithRecipe {
  log_count: number;
}

interface ActiveTimer {
  elapsed: number;
  total: number;
  stepName: string;
}

function getActiveTimer(stepStates: StepState[]): { step: StepState; def: (typeof MAKING_STEPS)[number] } | null {
  for (const s of stepStates) {
    if (s.timer_started_at && s.timer_duration_sec && !s.timer_finished) {
      return { step: s, def: MAKING_STEPS[s.index] };
    }
  }
  return null;
}

const DONUT_SIZE = 64;
const DONUT_STROKE = 5;
const DONUT_RADIUS = (DONUT_SIZE - DONUT_STROKE) / 2;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function TimerDonut({ timer }: { timer: ActiveTimer }) {
  const progress = timer.total > 0 ? Math.min(1, timer.elapsed / timer.total) : 0;
  const offset = DONUT_CIRCUMFERENCE * (1 - progress);
  const isOvertime = timer.elapsed >= timer.total;

  return (
    <div className="flex flex-col items-center gap-1 shrink-0 w-[100px]">
      <div className="relative flex items-center justify-center" style={{ width: DONUT_SIZE, height: DONUT_SIZE }}>
        <svg width={DONUT_SIZE} height={DONUT_SIZE} className="-rotate-90">
          <circle
            cx={DONUT_SIZE / 2}
            cy={DONUT_SIZE / 2}
            r={DONUT_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={DONUT_STROKE}
            className="text-muted/30"
          />
          <circle
            cx={DONUT_SIZE / 2}
            cy={DONUT_SIZE / 2}
            r={DONUT_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={DONUT_STROKE}
            strokeLinecap="round"
            strokeDasharray={DONUT_CIRCUMFERENCE}
            strokeDashoffset={offset}
            className={`transition-[stroke-dashoffset] duration-1000 ease-linear ${isOvertime ? "text-amber-500" : "text-primary"}`}
          />
        </svg>
        <span className={`absolute text-xs font-mono font-bold ${isOvertime ? "text-amber-500" : "text-primary"}`}>
          {isOvertime
            ? `+${formatDuration(timer.elapsed - timer.total)}`
            : formatDuration(timer.elapsed)}
        </span>
      </div>
      <p className="text-[10px] text-muted-foreground leading-none text-center whitespace-nowrap">
        {!isOvertime && timer.total > 0
          ? formatEta(timer.total - timer.elapsed)
          : timer.stepName}
      </p>
    </div>
  );
}

function computeReadyByEta(
  session: SessionWithRecipe,
  activeTimer: ActiveTimer | undefined,
): number | null {
  const vars = session.recipe.variables;
  if (!vars) return null;
  let remainingSec = 0;

  for (let i = 0; i < MAKING_STEPS.length; i++) {
    const stepDef = MAKING_STEPS[i];
    if (!stepDef.timerVar) continue;

    const rawValue = vars[stepDef.timerVar as keyof RecipeVariables] as number | null;
    if (rawValue == null) continue;

    const plannedSec = stepDef.timerUnit === "h" ? rawValue * 3600 : rawValue * 60;
    const stepState = session.step_states[i];

    if (stepState?.status === "completed") continue;

    if (stepState?.status === "active" && stepState.timer_started_at && activeTimer) {
      remainingSec += Math.max(0, plannedSec - activeTimer.elapsed);
    } else {
      remainingSec += plannedSec;
    }
  }

  return remainingSec > 0 ? remainingSec : null;
}

export default function MakingIndex() {
  const supabase = createClient();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionWithRecipe[]>([]);
  const [completedSessions, setCompletedSessions] = useState<CompletedSessionWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [timers, setTimers] = useState<Record<string, ActiveTimer>>({});
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchSessions = useCallback(async () => {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [activeResult, completedResult] = await Promise.all([
      supabase
        .from("making_sessions")
        .select("*, recipe:recipes(id, name, variables)")
        .in("status", ["active", "paused"])
        .order("started_at", { ascending: false }),
      supabase
        .from("making_sessions")
        .select("*, recipe:recipes(id, name)")
        .eq("status", "completed")
        .gte("completed_at", sevenDaysAgo)
        .order("completed_at", { ascending: false }),
    ]);

    if (activeResult.data) setSessions(activeResult.data as unknown as SessionWithRecipe[]);

    if (completedResult.data) {
      const completed = completedResult.data as unknown as SessionWithRecipe[];
      const withMeta: CompletedSessionWithMeta[] = await Promise.all(
        completed.map(async (s) => {
          const { count } = await supabase
            .from("pizza_logs")
            .select("*", { count: "exact", head: true })
            .eq("making_session_id", s.id);
          return { ...s, log_count: count ?? 0 };
        })
      );
      setCompletedSessions(withMeta);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    const tick = () => {
      const next: Record<string, ActiveTimer> = {};
      for (const session of sessions) {
        const active = getActiveTimer(session.step_states);
        if (active) {
          const elapsedSec = (Date.now() - new Date(active.step.timer_started_at!).getTime()) / 1000;
          next[session.id] = {
            elapsed: elapsedSec,
            total: active.step.timer_duration_sec!,
            stepName: active.def.name,
          };
        }
      }
      setTimers(next);
    };

    tick();
    intervalRef.current = setInterval(tick, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [sessions]);

  const getStepProgress = (session: MakingSession) => {
    const completed = session.step_states.filter(
      (s) => s.status === "completed"
    ).length;
    return { completed, total: MAKING_STEPS.length };
  };

  const getCurrentStepName = (s: MakingSession): string => {
    if (s.current_step < MAKING_STEPS.length) {
      return MAKING_STEPS[s.current_step].name;
    }
    return "Complete";
  };

  const deleteSession = async (sessionId: string) => {
    await supabase.from("making_sessions").delete().eq("id", sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    toast.success("Session deleted");
  };

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  const hasAnything = sessions.length > 0 || completedSessions.length > 0;

  return (
    <div className="min-h-dvh p-4">
      <h1 className="text-2xl font-bold mb-4">Making</h1>

      {!hasAnything && (
        <div className="text-center pt-24">
          <p className="text-lg text-muted-foreground">No active sessions</p>
          <p className="text-muted-foreground mt-2">
            Start making from a recipe
          </p>
        </div>
      )}

      {/* Active sessions */}
      {sessions.length > 0 && (
        <div className="space-y-3">
          {sessions.map((session) => {
            const progress = getStepProgress(session);
            const progressPct = (progress.completed / progress.total) * 100;

            const timer = timers[session.id];

            return (
              <div
                key={session.id}
                className="bg-card rounded-2xl border border-border hover:border-primary/40 transition-colors"
              >
                <Link
                  href={`/making/${session.id}`}
                  className="block p-4"
                >
                  {/* Top row: name + badge + delete */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{session.recipe.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Started {new Date(session.started_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={
                        session.status === "paused"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                      }
                    >
                      {session.status}
                    </Badge>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={
                          <button
                            onClick={(e) => e.preventDefault()}
                            className="text-muted-foreground/40 hover:text-destructive transition-colors p-0.5"
                          />
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete session?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete this making session for &ldquo;{session.recipe.name}&rdquo;. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => deleteSession(session.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>

                  {/* Body: progress + optional timer donut */}
                  <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground mb-2 truncate">
                        Step {session.current_step + 1}/{progress.total}:{" "}
                        {getCurrentStepName(session)}
                      </p>
                      <div className="bg-secondary rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        <span className="font-mono">{progress.completed}/{progress.total}</span> steps
                      </p>
                    </div>

                    {timer && <TimerDonut timer={timer} />}
                  </div>

                  {/* Ready by — entire recipe ETA */}
                  {(() => {
                    const remaining = computeReadyByEta(session, timer);
                    if (remaining == null) return null;
                    return (
                      <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>
                          Fully ready by{" "}
                          <span className="font-medium text-foreground">
                            {formatEta(remaining)}
                          </span>
                        </span>
                      </div>
                    );
                  })()}
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed sessions - ready to log */}
      {completedSessions.length > 0 && (
        <div className={sessions.length > 0 ? "mt-6" : ""}>
          <h2 className="text-lg font-semibold mb-3 text-muted-foreground">Ready to log</h2>
          <div className="space-y-3">
            {completedSessions.map((session) => (
              <div
                key={session.id}
                className="bg-card rounded-2xl border border-border hover:border-green-600/40 transition-colors"
              >
                <Link
                  href={`/making/${session.id}`}
                  className="block p-4"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{session.recipe.name}</p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={
                          <button
                            onClick={(e) => e.preventDefault()}
                            className="text-muted-foreground/40 hover:text-destructive transition-colors p-0.5"
                          />
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete session?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete this making session for &ldquo;{session.recipe.name}&rdquo;. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => deleteSession(session.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      {session.completed_at && (
                        <span>
                          {new Date(session.completed_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
                        </span>
                      )}
                      {session.log_count > 0 && (
                        <span className="ml-2">
                          &middot; {session.log_count} pizza{session.log_count > 1 ? "s" : ""} logged
                        </span>
                      )}
                    </div>
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={(e) => {
                        e.preventDefault();
                        router.push(`/log/new?sessionId=${session.id}`);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Log a pizza
                    </Button>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
