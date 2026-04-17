"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Recipe } from "@/types/recipe";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ChevronDown } from "lucide-react";

interface RecipePickerProps {
  selected: Recipe | null;
  onSelect: (recipe: Recipe | null) => void;
}

export function RecipePicker({ selected, onSelect }: RecipePickerProps) {
  const supabase = createClient();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [open, setOpen] = useState(false);

  const fetchRecipes = useCallback(async () => {
    const { data } = await supabase
      .from("recipes")
      .select("*")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });
    if (data) setRecipes(data as Recipe[]);
  }, [supabase]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="flex w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm hover:bg-muted transition-colors dark:border-input dark:bg-input/30"
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>
          {selected?.name ?? "Select a recipe (optional)"}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[70dvh]">
        <SheetHeader>
          <SheetTitle>Select Recipe</SheetTitle>
        </SheetHeader>
        <div className="overflow-y-auto mt-4 -mx-6 px-6">
          <button
            className="w-full text-left px-4 py-3 border-b border-border hover:bg-accent transition-colors rounded-lg"
            onClick={() => {
              onSelect(null);
              setOpen(false);
            }}
          >
            <span className="text-muted-foreground">No recipe</span>
          </button>
          {recipes.map((recipe) => (
            <button
              key={recipe.id}
              className={`w-full text-left px-4 py-3 border-b border-border hover:bg-accent transition-colors rounded-lg ${
                selected?.id === recipe.id ? "bg-primary/10" : ""
              }`}
              onClick={() => {
                onSelect(recipe);
                setOpen(false);
              }}
            >
              <p className="font-medium">{recipe.name}</p>
              {recipe.description && (
                <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">
                  {recipe.description}
                </p>
              )}
            </button>
          ))}
          {recipes.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              No recipes yet. Create one first.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
