"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Recipe } from "@/types/recipe";
import { Badge } from "@/components/ui/badge";
import { Chip } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { ClipboardList, Droplets, Plus, Search, Thermometer } from "lucide-react";

type RecipeWithLogCount = Recipe & { log_count: number };

type SourceFilter = "all" | "manual" | "ai";

export default function RecipesIndex() {
  const supabase = createClient();
  const [recipes, setRecipes] = useState<RecipeWithLogCount[]>([]);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [loading, setLoading] = useState(true);

  const fetchRecipes = useCallback(async () => {
    const { data } = await supabase
      .from("recipes")
      .select("*, pizza_logs(count)")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });
    if (data) {
      const mapped = data.map((r) => ({
        ...r,
        log_count: (r.pizza_logs as unknown as { count: number }[])[0]?.count ?? 0,
        pizza_logs: undefined,
      })) as unknown as RecipeWithLogCount[];
      setRecipes(mapped);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  const filtered = useMemo(() => {
    let result = recipes;

    if (sourceFilter === "ai") {
      result = result.filter((r) => r.is_llm_generated);
    } else if (sourceFilter === "manual") {
      result = result.filter((r) => !r.is_llm_generated);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [recipes, sourceFilter, search]);

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-10 rounded-xl" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <div className="p-4">
        <PageHeader title="Recipes">
          <span className="text-sm font-medium text-muted-foreground">
            {recipes.length} recipe{recipes.length !== 1 ? "s" : ""}
          </span>
        </PageHeader>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            placeholder="Search recipes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-5">
          {([
            { value: "all", label: "All" },
            { value: "manual", label: "Manual" },
            { value: "ai", label: "AI" },
          ] as const).map(({ value, label }) => (
            <Chip
              key={value}
              variant={sourceFilter === value ? "active" : "muted"}
              onClick={() => setSourceFilter(value)}
            >
              {label}
            </Chip>
          ))}
        </div>

        {/* Recipe Cards */}
        <div className="space-y-3">
          {filtered.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className={`block rounded-2xl border bg-card p-4 transition-all hover:shadow-md hover:border-primary/30 ${
                recipe.is_llm_generated
                  ? "border-l-[3px] border-l-purple-400 border-t-border border-r-border border-b-border"
                  : "border-border"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="min-w-0">
                  <p className="font-semibold leading-snug truncate">
                    {recipe.name}
                  </p>
                </div>
                {recipe.is_llm_generated && (
                  <Badge variant="secondary" className="bg-purple-100 text-purple-700 shrink-0 mt-0.5">
                    AI
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {recipe.log_count > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    <ClipboardList className="h-3 w-3" />
                    {recipe.log_count} {recipe.log_count === 1 ? "log" : "logs"}
                  </span>
                )}
                {recipe.variables.close_hydration_pct != null && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    <Droplets className="h-3 w-3" />
                    <span className="font-mono">{recipe.variables.close_hydration_pct}%</span> hydration
                  </span>
                )}
                {recipe.variables.pref_ferm_ct_time_h != null && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    <Thermometer className="h-3 w-3" />
                    <span className="font-mono">{recipe.variables.pref_ferm_ct_time_h}h</span> pref CT
                  </span>
                )}
              </div>
            </Link>
          ))}

          {filtered.length === 0 && recipes.length > 0 && (
            <div className="text-center pt-16">
              <p className="text-muted-foreground">No recipes match your search</p>
              <button
                onClick={() => { setSearch(""); setSourceFilter("all"); }}
                className="text-sm text-primary hover:underline mt-2"
              >
                Clear filters
              </button>
            </div>
          )}

          {recipes.length === 0 && (
            <div className="text-center pt-24">
              <p className="text-lg text-muted-foreground">No recipes yet</p>
              <p className="text-muted-foreground mt-2">
                Tap + to create your first recipe
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-24 right-6 z-40">
        <Link
          href="/recipes/new"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all hover:shadow-xl hover:shadow-primary/30 active:scale-95"
        >
          <Plus className="h-6 w-6" />
        </Link>
      </div>
    </div>
  );
}
