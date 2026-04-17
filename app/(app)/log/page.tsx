"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { PizzaLogWithPhotos, Recipe, GalleryPhoto, LogViewMode } from "@/types/recipe";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronsUpDown, Grid3x3, ImageIcon, List, Plus, SlidersHorizontal, Trophy, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { SectionLabel } from "@/components/ui/section-label";
import { LogGalleryWall } from "@/components/log-gallery-wall";
import { LogGalleryFocused } from "@/components/log-gallery-focused";

const VIEW_MODES: LogViewMode[] = ["list", "wall", "focused"];

function parseViewMode(value: string | null): LogViewMode {
  return VIEW_MODES.includes(value as LogViewMode) ? (value as LogViewMode) : "list";
}

export default function LogIndex() {
  return (
    <Suspense>
      <LogIndexContent />
    </Suspense>
  );
}

function LogIndexContent() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [logs, setLogs] = useState<PizzaLogWithPhotos[]>([]);
  const [recipes, setRecipes] = useState<Pick<Recipe, "id" | "name">[]>([]);
  const [loading, setLoading] = useState(true);

  const viewMode = parseViewMode(searchParams.get("view"));

  const setViewMode = useCallback(
    (mode: LogViewMode) => {
      const params = new URLSearchParams(searchParams.toString());
      if (mode === "list") {
        params.delete("view");
      } else {
        params.set("view", mode);
      }
      const qs = params.toString();
      router.replace(`/log${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [searchParams, router]
  );

  const [showFilters, setShowFilters] = useState(false);
  const [showBests, setShowBests] = useState(false);
  const [filterRecipeId, setFilterRecipeId] = useState<string>("");
  const [filterMinScore, setFilterMinScore] = useState<string>("");
  const [recipeComboOpen, setRecipeComboOpen] = useState(false);

  const fetchData = useCallback(async () => {
    const [logsRes, recipesRes] = await Promise.all([
      supabase
        .from("pizza_logs")
        .select("*, pizza_photos(*), recipe:recipes(id, name)")
        .order("created_at", { ascending: false }),
      supabase
        .from("recipes")
        .select("id, name")
        .is("deleted_at", null)
        .order("name"),
    ]);
    if (logsRes.data) setLogs(logsRes.data as unknown as PizzaLogWithPhotos[]);
    if (recipesRes.data) setRecipes(recipesRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredLogs = useMemo(() => {
    let result = logs;

    if (filterRecipeId) {
      result = result.filter((log) => log.recipe?.id === filterRecipeId);
    }

    const minScore = parseInt(filterMinScore, 10);
    if (!isNaN(minScore)) {
      result = result.filter((log) => log.score != null && log.score >= minScore);
    }

    return result;
  }, [logs, filterRecipeId, filterMinScore]);

  const bestLogs = useMemo(
    () =>
      [...logs]
        .filter((log) => log.score != null)
        .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
        .slice(0, 5),
    [logs]
  );

  const galleryPhotos = useMemo((): GalleryPhoto[] => {
    return filteredLogs.flatMap((log) =>
      (log.pizza_photos ?? []).map((photo) => ({
        photoUrl: supabase.storage
          .from("pizza-photos")
          .getPublicUrl(photo.storage_path).data.publicUrl,
        storagePath: photo.storage_path,
        logId: log.id,
        score: log.score,
        recipeName: log.recipe?.name ?? null,
        date: log.created_at,
      }))
    );
  }, [filteredLogs, supabase]);

  const hasActiveFilters = filterRecipeId || filterMinScore;

  const clearFilters = () => {
    setFilterRecipeId("");
    setFilterMinScore("");
  };

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Pizza Log</h1>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-border p-0.5">
              {([
                { mode: "list" as const, icon: List },
                { mode: "wall" as const, icon: Grid3x3 },
                { mode: "focused" as const, icon: ImageIcon },
              ]).map(({ mode, icon: Icon }) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md p-1.5 transition-colors ${
                    viewMode === mode
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className={`gap-1.5 ${showBests ? "border-primary text-primary" : ""}`}
              onClick={() => setShowBests(!showBests)}
            >
              <Trophy className="h-3.5 w-3.5" />
              Bests
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={`gap-1.5 ${hasActiveFilters ? "border-primary text-primary" : ""}`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {hasActiveFilters && (
                <span className="bg-primary text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {(filterRecipeId ? 1 : 0) + (filterMinScore ? 1 : 0)}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-card rounded-2xl border border-border p-4 space-y-4">
            <div>
              <SectionLabel className="mb-2">Recipe</SectionLabel>
              <Popover open={recipeComboOpen} onOpenChange={setRecipeComboOpen}>
                <PopoverTrigger
                  className="flex w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <span className={filterRecipeId ? "" : "text-muted-foreground"}>
                    {filterRecipeId
                      ? recipes.find((r) => r.id === filterRecipeId)?.name
                      : "All recipes"}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </PopoverTrigger>
                <PopoverContent className="w-[var(--anchor-width)] p-0">
                  <Command>
                    <CommandInput placeholder="Search recipes…" />
                    <CommandList>
                      <CommandEmpty>No recipe found.</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value="__all__"
                          onSelect={() => {
                            setFilterRecipeId("");
                            setRecipeComboOpen(false);
                          }}
                          data-checked={!filterRecipeId}
                        >
                          All recipes
                        </CommandItem>
                        {recipes.map((r) => (
                          <CommandItem
                            key={r.id}
                            value={r.name}
                            onSelect={() => {
                              setFilterRecipeId(r.id === filterRecipeId ? "" : r.id);
                              setRecipeComboOpen(false);
                            }}
                            data-checked={filterRecipeId === r.id}
                          >
                            {r.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <SectionLabel className="mb-2">Minimum Score</SectionLabel>
              <Input
                type="number"
                min={0}
                max={100}
                placeholder="e.g. 60"
                value={filterMinScore}
                onChange={(e) => setFilterMinScore(e.target.value)}
              />
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-sm text-destructive hover:underline"
              >
                <X className="h-3 w-3" />
                Clear filters
              </button>
            )}
          </div>
        )}

        {showBests && bestLogs.length > 0 && (
          <div className="bg-card rounded-2xl border border-primary/30 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">Top 5</span>
            </div>
            <div className="space-y-2">
              {bestLogs.map((log, index) => {
                const photo = log.pizza_photos?.[0];
                const photoUrl = photo
                  ? supabase.storage
                      .from("pizza-photos")
                      .getPublicUrl(photo.storage_path).data.publicUrl
                  : null;

                return (
                  <Link
                    key={log.id}
                    href={`/log/${log.id}`}
                    className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted/50 transition-colors"
                  >
                    <span className="text-lg font-bold text-primary/70 w-6 text-center shrink-0">
                      {index + 1}
                    </span>
                    {photoUrl ? (
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0">
                        <Image
                          src={photoUrl}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-muted shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {log.recipe?.name ?? "No recipe"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(log.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-primary/10 px-2 py-0.5 text-sm font-bold font-mono text-primary">
                      {log.score}/100
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {showBests && bestLogs.length === 0 && logs.length > 0 && (
          <div className="text-center pt-12">
            <p className="text-muted-foreground">No scored logs yet</p>
          </div>
        )}

        {!showBests && filteredLogs.length === 0 && logs.length > 0 && (
          <div className="text-center pt-12">
            <p className="text-muted-foreground">No logs match your filters</p>
            <button onClick={clearFilters} className="text-sm text-primary hover:underline mt-2">
              Clear filters
            </button>
          </div>
        )}

        {logs.length === 0 && (
          <div className="text-center pt-24">
            <p className="text-lg text-muted-foreground">No logs yet</p>
            <p className="text-muted-foreground mt-2">
              Tap + to log your first pizza
            </p>
          </div>
        )}

        {!showBests && viewMode === "list" && filteredLogs.map((log) => {
          const photo = log.pizza_photos?.[0];
          const photoUrl = photo
            ? supabase.storage
                .from("pizza-photos")
                .getPublicUrl(photo.storage_path).data.publicUrl
            : null;

          return (
            <Link
              key={log.id}
              href={`/log/${log.id}`}
              className="flex gap-0 bg-card rounded-2xl overflow-hidden border border-border hover:border-primary/40 transition-colors"
            >
              {photoUrl && (
                <div className="relative w-24 h-24 shrink-0">
                  <Image
                    src={photoUrl}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="96px"
                  />
                </div>
              )}
              <div className="flex-1 p-4 flex flex-col justify-center min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="font-semibold truncate">
                    {log.recipe?.name ?? "No recipe"}
                  </p>
                  {log.score != null && (
                    <span className="shrink-0 rounded-lg bg-primary/10 px-2 py-0.5 text-sm font-bold font-mono text-primary">
                      {log.score}/100
                    </span>
                  )}
                </div>
                {log.notes && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {log.notes}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground/60">
                    {new Date(log.created_at).toLocaleDateString()}
                  </p>
                  {log.variable_overrides &&
                    Object.keys(log.variable_overrides).length > 0 && (
                      <span className="text-[10px] font-medium text-amber-500 bg-amber-500/10 rounded px-1.5 py-0.5">
                        {Object.keys(log.variable_overrides).length} override{Object.keys(log.variable_overrides).length > 1 ? "s" : ""}
                      </span>
                    )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {!showBests && viewMode === "wall" && (
        <LogGalleryWall photos={galleryPhotos} />
      )}

      {!showBests && viewMode === "focused" && (
        <LogGalleryFocused photos={galleryPhotos} />
      )}

      <div className="fixed bottom-24 right-6 z-40">
        <Link
          href="/log/quick"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary hover:bg-primary/90 shadow-lg text-white transition-colors"
        >
          <Plus className="h-6 w-6" />
        </Link>
      </div>
    </div>
  );
}
