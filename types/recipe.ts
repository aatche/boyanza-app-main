export interface RecipeVariables {
  // Preferment Architecture - Flours
  pref_flour_backbone_type: string | null;
  pref_flour_backbone_marque: string | null;
  pref_flour_backbone_pct: number | null;
  pref_flour_texture_type: string | null;
  pref_flour_texture_marque: string | null;
  pref_flour_texture_pct: number | null;
  pref_flour_flavor_type: string | null;
  pref_flour_flavor_marque: string | null;
  pref_flour_flavor_pct: number | null;

  // Preferment Architecture - Hydration & Yeast
  pref_hydration_pct: number | null;
  pref_yeast_pct: number | null;
  pref_salt_pct: number | null;

  // Preferment Architecture - Mixing
  pref_mix_s1_time_min: number | null;
  pref_mix_s1_speed_rpm: number | null;
  pref_mix_s2_time_min: number | null;
  pref_mix_s2_speed_rpm: number | null;
  pref_final_mix_temp_c: number | null;

  // Preferment Architecture - Fermentation
  pref_ferm_rt_time_min: number | null;
  pref_ferm_ct_time_h: number | null;

  // Closing Dough - Flour Blend
  close_preferment_pct: number | null;
  close_flour_backbone_type: string | null;
  close_flour_backbone_marque: string | null;
  close_flour_backbone_pct: number | null;
  close_flour_texture_type: string | null;
  close_flour_texture_marque: string | null;
  close_flour_texture_pct: number | null;
  close_flour_flavor_type: string | null;
  close_flour_flavor_marque: string | null;
  close_flour_flavor_pct: number | null;

  // Closing Dough - Mixing
  close_hydration_pct: number | null;
  close_initial_hydration_pct: number | null;
  close_yeast_pct: number | null;
  close_salt_pct: number | null;
  close_mix_s1_time_min: number | null;
  close_mix_s1_speed_rpm: number | null;
  close_mix_s2_time_min: number | null;
  close_mix_s2_speed_rpm: number | null;
  close_mix_rest_min: number | null;
  close_final_mix_temp_c: number | null;

  // Fermentation & Baking
  close_bulk_ferm_time_min: number | null;
  close_container_size_cm: number | null;
  close_ferm_rt_time_min: number | null;
  close_ferm_ct_time_h: number | null;
  close_tempering_time_min: number | null;
  close_dough_temp_before_baking_c: number | null;
}

export const EMPTY_VARIABLES: RecipeVariables = {
  pref_flour_backbone_type: null,
  pref_flour_backbone_marque: null,
  pref_flour_backbone_pct: null,
  pref_flour_texture_type: null,
  pref_flour_texture_marque: null,
  pref_flour_texture_pct: null,
  pref_flour_flavor_type: null,
  pref_flour_flavor_marque: null,
  pref_flour_flavor_pct: null,
  pref_hydration_pct: null,
  pref_yeast_pct: null,
  pref_salt_pct: null,
  pref_mix_s1_time_min: null,
  pref_mix_s1_speed_rpm: null,
  pref_mix_s2_time_min: null,
  pref_mix_s2_speed_rpm: null,
  pref_final_mix_temp_c: null,
  pref_ferm_rt_time_min: null,
  pref_ferm_ct_time_h: null,
  close_preferment_pct: null,
  close_flour_backbone_type: null,
  close_flour_backbone_marque: null,
  close_flour_backbone_pct: null,
  close_flour_texture_type: null,
  close_flour_texture_marque: null,
  close_flour_texture_pct: null,
  close_flour_flavor_type: null,
  close_flour_flavor_marque: null,
  close_flour_flavor_pct: null,
  close_hydration_pct: null,
  close_initial_hydration_pct: null,
  close_yeast_pct: null,
  close_salt_pct: null,
  close_mix_s1_time_min: null,
  close_mix_s1_speed_rpm: null,
  close_mix_s2_time_min: null,
  close_mix_s2_speed_rpm: null,
  close_mix_rest_min: null,
  close_final_mix_temp_c: null,
  close_bulk_ferm_time_min: null,
  close_container_size_cm: null,
  close_ferm_rt_time_min: null,
  close_ferm_ct_time_h: null,
  close_tempering_time_min: null,
  close_dough_temp_before_baking_c: null,
};

export interface Recipe {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  variables: RecipeVariables;
  is_llm_generated: boolean;
  llm_rationale: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface PizzaLog {
  id: string;
  user_id: string;
  recipe_id: string | null;
  making_session_id: string | null;
  score: number | null;
  notes: string | null;
  audio_transcript: string | null;
  variable_overrides: Partial<RecipeVariables> | null;
  created_at: string;
}

export interface PizzaPhoto {
  id: string;
  pizza_log_id: string | null;
  recipe_id: string | null;
  storage_path: string;
  caption: string | null;
  created_at: string;
}

export interface MakingSession {
  id: string;
  user_id: string;
  recipe_id: string;
  batch_size: number;
  current_step: number;
  step_states: StepState[];
  status: "active" | "paused" | "completed";
  started_at: string;
  completed_at: string | null;
}

export interface TimerState {
  started_at: string | null;
  duration_sec: number | null;
  finished: boolean;
}

export interface StepState {
  index: number;
  status: "pending" | "active" | "completed";
  timer_started_at: string | null;
  timer_duration_sec: number | null;
  timer_finished: boolean;
  timer_states?: TimerState[] | null;
  notes: string | null;
  actual_values: Record<string, string | number> | null;
}

export type OptimizationRunStatus = "pending" | "generating" | "completed" | "failed";

export interface OptimizationRun {
  id: string;
  user_id: string;
  num_experiments: number;
  prompt_context: string | null;
  user_hint: string | null;
  response: OptimizationResponse | null;
  generated_recipe_ids: string[];
  status: OptimizationRunStatus;
  error_message: string | null;
  created_at: string;
}

export interface OptimizationResponse {
  experiments: GeneratedExperiment[];
}

export interface GeneratedExperiment {
  name: string;
  variables: RecipeVariables;
  rationale: string;
  changes_from_best: string;
}

export interface UserFlour {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface PizzaLogWithPhotos extends PizzaLog {
  pizza_photos: PizzaPhoto[];
  recipe?: Recipe;
}

export interface RecipeWithStats extends Recipe {
  pizza_photos: PizzaPhoto[];
  avg_score: number | null;
  log_count: number;
}

export type LogViewMode = "list" | "wall" | "focused";

export interface GalleryPhoto {
  photoUrl: string;
  storagePath: string;
  logId: string;
  score: number | null;
  recipeName: string | null;
  date: string;
}
