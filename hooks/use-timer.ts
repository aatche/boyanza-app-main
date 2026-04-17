"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function useStopwatches(
  timerStates: Array<{
    index: number;
    timer_started_at: string | null;
    timer_finished: boolean;
    timer_states?: Array<{
      started_at: string | null;
      duration_sec: number | null;
      finished: boolean;
    }> | null;
  }>
): Record<string, number> {
  const [elapsed, setElapsed] = useState<Record<string, number>>({});
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const next: Record<string, number> = {};
      timerStates.forEach((step) => {
        // Legacy single-timer support
        if (step.timer_started_at && !step.timer_finished) {
          next[String(step.index)] =
            (Date.now() - new Date(step.timer_started_at).getTime()) / 1000;
        }
        // Multi-timer support
        if (step.timer_states) {
          step.timer_states.forEach((ts, ti) => {
            if (ts.started_at && !ts.finished) {
              next[`${step.index}:${ti}`] =
                (Date.now() - new Date(ts.started_at).getTime()) / 1000;
            }
          });
        }
      });
      setElapsed(next);
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerStates]);

  return elapsed;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const permission = await Notification.requestPermission();
  return permission === "granted";
}

export function sendNotification(title: string, body: string) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body, icon: "/favicon.ico" });
  }
}

export function formatEta(remainingSeconds: number): string {
  const eta = new Date(Date.now() + remainingSeconds * 1000);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const etaDay = new Date(eta.getFullYear(), eta.getMonth(), eta.getDate());
  const diffDays = Math.round(
    (etaDay.getTime() - today.getTime()) / 86_400_000,
  );

  const timeStr = eta.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  if (diffDays === 0) return timeStr;
  if (diffDays === 1) return `Tomorrow, ${timeStr}`;

  const dayStr = eta.toLocaleDateString(undefined, { weekday: "short" });
  return `${dayStr}, ${timeStr}`;
}

export function useTimerNotification() {
  const scheduledRef = useRef<Set<string>>(new Set());

  const scheduleNotification = useCallback(
    (key: string, title: string, body: string, durationMs: number) => {
      if (scheduledRef.current.has(key)) return;
      scheduledRef.current.add(key);
      setTimeout(() => {
        sendNotification(title, body);
        scheduledRef.current.delete(key);
      }, durationMs);
    },
    []
  );

  return { scheduleNotification };
}
