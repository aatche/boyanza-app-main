"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import type { Recipe } from "@/types/recipe";
import { EMPTY_VARIABLES } from "@/types/recipe";
import { recipeFormSchema, type RecipeFormData } from "@/lib/schemas";
import { RecipePicker } from "@/components/recipe-picker";
import { VariableForm } from "@/components/variable-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ChevronLeft, RefreshCw } from "lucide-react";
import { SectionLabel } from "@/components/ui/section-label";
import { assignName } from "@/lib/assign-nickname";
import { RECIPE_TEMPLATES } from "@/data/recipes";

export default function NewRecipePage() {
  const router = useRouter();
  const { user } = useAuth();
  const supabase = createClient();
  const [templateRecipe, setTemplateRecipe] = useState<Recipe | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [existingNames, setExistingNames] = useState<string[]>([]);

  const form = useForm<RecipeFormData>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: {
      name: "",
      description: "",
      variables: { ...EMPTY_VARIABLES },
    },
  });

  const existingNamesRef = useRef<string[]>([]);

  const fetchExistingNames = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("recipes")
      .select("name")
      .eq("user_id", user.id)
      .is("deleted_at", null);
    const names = (data ?? []).map((r) => r.name as string);
    setExistingNames(names);
    existingNamesRef.current = names;
    return names;
  }, [user, supabase]);

  const didInit = useRef(false);

  const generateName = async () => {
    if (!user) return;
    const name = await assignName(supabase, user.id);
    form.setValue("name", name, { shouldValidate: true });
  };

  const nameValue = form.watch("name");

  useEffect(() => {
    if (!nameValue) return;
    const taken = existingNamesRef.current.some(
      (n) => n.toLowerCase() === nameValue.trim().toLowerCase()
    );
    if (taken) {
      form.setError("name", {
        type: "manual",
        message: "This name is already taken",
      });
    } else {
      form.clearErrors("name");
    }
  }, [nameValue, form]);

  useEffect(() => {
    if (!user || didInit.current) return;
    didInit.current = true;
    fetchExistingNames();
    generateName();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handlePrefill = (recipe: Recipe | null) => {
    setTemplateRecipe(recipe);
    setSelectedTemplate(null);
    if (recipe) {
      form.reset({
        name: form.getValues("name"),
        description: form.getValues("description"),
        variables: { ...EMPTY_VARIABLES, ...recipe.variables },
      });
    } else {
      form.setValue("variables", { ...EMPTY_VARIABLES });
    }
  };

  const handleLoadTemplate = (templateName: string | null) => {
    setSelectedTemplate(templateName);
    setTemplateRecipe(null);
    if (templateName) {
      const t = RECIPE_TEMPLATES.find((r) => r.name === templateName);
      if (t) {
        form.reset({
          name: t.name,
          description: t.description,
          variables: { ...EMPTY_VARIABLES, ...t.variables },
        });
      }
    } else {
      form.reset({
        name: "",
        description: "",
        variables: { ...EMPTY_VARIABLES },
      });
    }
  };

  const resetAll = () => {
    form.reset({
      name: form.getValues("name"),
      description: "",
      variables: { ...EMPTY_VARIABLES },
    });
    setTemplateRecipe(null);
    setSelectedTemplate(null);
  };

  const onSubmit = async (data: RecipeFormData) => {
    if (!user) return;

    const freshNames = await fetchExistingNames();
    const taken = (freshNames ?? existingNames).some(
      (n) => n.toLowerCase() === data.name.trim().toLowerCase()
    );
    if (taken) {
      form.setError("name", {
        type: "manual",
        message: "This name is already taken",
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("recipes").insert({
        user_id: user.id,
        name: data.name.trim(),
        description: data.description.trim() || null,
        variables: data.variables,
      });
      if (error) throw error;
      router.push("/recipes");
    } catch {
      toast.error("Failed to save recipe");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="p-4 max-w-lg mx-auto"
      >
        <div className="flex items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="text-muted-foreground hover:text-foreground transition-colors -ml-1 p-1"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-bold">New Recipe</h1>
        </div>

        {/* Start from template */}
        <div className="mb-6">
          <SectionLabel>Start From Template</SectionLabel>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={selectedTemplate ?? ""}
            onChange={(e) => handleLoadTemplate(e.target.value || null)}
          >
            <option value="">Choose a template…</option>
            {RECIPE_TEMPLATES.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Start from existing */}
        <div className="mb-6">
          <SectionLabel>Or Start From Existing Recipe</SectionLabel>
          <RecipePicker selected={templateRecipe} onSelect={handlePrefill} />
          {(templateRecipe || selectedTemplate) && (
            <button
              type="button"
              className="mt-2 text-sm text-destructive hover:underline w-full text-center"
              onClick={resetAll}
            >
              Reset all fields
            </button>
          )}
        </div>

        {/* Variables */}
        <div className="mb-6">
          <SectionLabel>Variables</SectionLabel>
          <VariableForm prefix="variables" />
        </div>

        {/* Name */}
        <div className="mb-6">
          <SectionLabel>Name</SectionLabel>
          <div className="flex gap-2">
            <Input
              placeholder="Recipe name"
              {...form.register("name")}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={generateName}
              title="Regenerate name"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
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

        {/* Save */}
        <Button
          type="submit"
          size="lg"
          className="w-full mb-12"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Recipe"}
        </Button>
      </form>
    </FormProvider>
  );
}
