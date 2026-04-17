import { z } from "zod/v4";
import type { RecipeVariables } from "@/types/recipe";

const nStr = z.string().nullable();
const nNum = z.number().nullable();

export const recipeVariablesSchema = z.object({
  pref_flour_backbone_type: nStr,
  pref_flour_backbone_marque: nStr,
  pref_flour_backbone_pct: nNum,
  pref_flour_texture_type: nStr,
  pref_flour_texture_marque: nStr,
  pref_flour_texture_pct: nNum,
  pref_flour_flavor_type: nStr,
  pref_flour_flavor_marque: nStr,
  pref_flour_flavor_pct: nNum,
  pref_hydration_pct: nNum,
  pref_yeast_pct: nNum,
  pref_salt_pct: nNum,
  pref_mix_s1_time_min: nNum,
  pref_mix_s1_speed_rpm: nNum,
  pref_mix_s2_time_min: nNum,
  pref_mix_s2_speed_rpm: nNum,
  pref_final_mix_temp_c: nNum,
  pref_ferm_rt_time_min: nNum,
  pref_ferm_ct_time_h: nNum,
  close_preferment_pct: nNum,
  close_flour_backbone_type: nStr,
  close_flour_backbone_marque: nStr,
  close_flour_backbone_pct: nNum,
  close_flour_texture_type: nStr,
  close_flour_texture_marque: nStr,
  close_flour_texture_pct: nNum,
  close_flour_flavor_type: nStr,
  close_flour_flavor_marque: nStr,
  close_flour_flavor_pct: nNum,
  close_hydration_pct: nNum,
  close_initial_hydration_pct: nNum,
  close_yeast_pct: nNum,
  close_salt_pct: nNum,
  close_mix_s1_time_min: nNum,
  close_mix_s1_speed_rpm: nNum,
  close_mix_s2_time_min: nNum,
  close_mix_s2_speed_rpm: nNum,
  close_mix_rest_min: nNum,
  close_final_mix_temp_c: nNum,
  close_bulk_ferm_time_min: nNum,
  close_container_size_cm: nNum,
  close_ferm_rt_time_min: nNum,
  close_ferm_ct_time_h: nNum,
  close_tempering_time_min: nNum,
  close_dough_temp_before_baking_c: nNum,
}) satisfies z.ZodType<RecipeVariables>;

export const recipeFormSchema = z.object({
  name: z.string().min(1, "Recipe name is required"),
  description: z.string(),
  variables: recipeVariablesSchema,
});

export type RecipeFormData = z.infer<typeof recipeFormSchema>;

export const logFormSchema = z.object({
  notes: z.string(),
  score: z.number().min(0).max(100),
  overrides: recipeVariablesSchema,
});

export type LogFormData = z.infer<typeof logFormSchema>;

export const quickLogFormSchema = z.object({
  score: z.number().min(0).max(100),
});

export type QuickLogFormData = z.infer<typeof quickLogFormSchema>;

export const logEditFormSchema = z.object({
  notes: z.string(),
  score: z.number().min(0).max(100),
  overrides: recipeVariablesSchema,
});

export type LogEditFormData = z.infer<typeof logEditFormSchema>;
