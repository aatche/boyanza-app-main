import type { RecipeVariables } from "@/types/recipe";

/**
 * Bloodia — Pizza Contemporanea
 *
 * Reverse-engineered from Chef Abdo Hamdey (boody_hamdy_sh) Instagram protocol.
 * 100% Biga method: all flour fermented in preferment, zero dry flour in closing.
 * Hybrid fermentation: 3h RT kickstart → 24h CT retardation.
 * 75% hydration, 3% salt, 0.1% fresh yeast, 0.25% EVOO (add manually — not in schema).
 *
 * Flour: Tipo 0 or 00, 12.5–13.5% protein, W320–340 (e.g. Caputo Nuvola Super, Molino Naldoni).
 * Bake: 450–500°C wood-fired, 60–90 seconds.
 */

export const BLOODIA_NAME = "Bloodia";

export const BLOODIA_DESCRIPTION =
  "Pizza Contemporanea — 100% Biga, 75% hydration. Reverse-engineered from Chef Abdo Hamdey. Hybrid RT+CT preferment, bassinage closing. Add 0.25% EVOO (2.5g per 1kg flour) with final water. Bake 450–500°C, 60–90s.";

export const BLOODIA_VARIABLES: RecipeVariables = {
  // Preferment — 100% Biga (all flour here)
  pref_flour_backbone_type: "Tipo 0",
  pref_flour_backbone_marque: "Caputo Nuvola Super",
  pref_flour_backbone_pct: 100,
  pref_flour_texture_type: null,
  pref_flour_texture_marque: null,
  pref_flour_texture_pct: 0,
  pref_flour_flavor_type: null,
  pref_flour_flavor_marque: null,
  pref_flour_flavor_pct: 0,

  pref_hydration_pct: 50,
  pref_yeast_pct: 0.1,
  pref_salt_pct: 0,

  pref_mix_s1_time_min: 4,
  pref_mix_s1_speed_rpm: 100,
  pref_mix_s2_time_min: 0,
  pref_mix_s2_speed_rpm: null,
  pref_final_mix_temp_c: 19,

  pref_ferm_rt_time_min: 180,
  pref_ferm_ct_time_h: 24,

  // Closing — 100% preferment, no flour added; bassinage for remaining 25% water
  close_preferment_pct: 100,
  close_flour_backbone_type: null,
  close_flour_backbone_marque: null,
  close_flour_backbone_pct: null,
  close_flour_texture_type: null,
  close_flour_texture_marque: null,
  close_flour_texture_pct: null,
  close_flour_flavor_type: null,
  close_flour_flavor_marque: null,
  close_flour_flavor_pct: null,

  close_hydration_pct: 75,
  close_initial_hydration_pct: 50,
  close_yeast_pct: 0,
  close_salt_pct: 3,
  close_mix_s1_time_min: 6,
  close_mix_s1_speed_rpm: 105,
  close_mix_s2_time_min: 12,
  close_mix_s2_speed_rpm: 220,
  close_mix_rest_min: null,
  close_final_mix_temp_c: 24.5,

  close_bulk_ferm_time_min: 90,
  close_container_size_cm: null,
  close_ferm_rt_time_min: null,
  close_ferm_ct_time_h: 18,
  close_tempering_time_min: 150,
  close_dough_temp_before_baking_c: 20,
};
