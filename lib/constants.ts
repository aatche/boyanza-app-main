export const VARIABLE_META: Record<
  string,
  { label: string; section: string; subgroup: string; range: string; unit: string }
> = {
  // Preferment - Flours
  pref_flour_backbone_type: { label: "Backbone Type", section: "Preferment", subgroup: "Flours", range: "", unit: "" },
  pref_flour_backbone_marque: { label: "Backbone Brand", section: "Preferment", subgroup: "Flours", range: "", unit: "" },
  pref_flour_backbone_pct: { label: "Backbone %", section: "Preferment", subgroup: "Flours", range: "100", unit: "%" },
  pref_flour_texture_type: { label: "Texture Type", section: "Preferment", subgroup: "Flours", range: "", unit: "" },
  pref_flour_texture_marque: { label: "Texture Brand", section: "Preferment", subgroup: "Flours", range: "", unit: "" },
  pref_flour_texture_pct: { label: "Texture %", section: "Preferment", subgroup: "Flours", range: "0", unit: "%" },
  pref_flour_flavor_type: { label: "Flavor Type", section: "Preferment", subgroup: "Flours", range: "", unit: "" },
  pref_flour_flavor_marque: { label: "Flavor Brand", section: "Preferment", subgroup: "Flours", range: "", unit: "" },
  pref_flour_flavor_pct: { label: "Flavor %", section: "Preferment", subgroup: "Flours", range: "0", unit: "%" },

  // Preferment - Hydration & Yeast
  pref_hydration_pct: { label: "Hydration", section: "Preferment", subgroup: "Hydration & Yeast", range: "45-50 (biga) or 100 (poolish)", unit: "%" },
  pref_yeast_pct: { label: "Yeast", section: "Preferment", subgroup: "Hydration & Yeast", range: "0.1-0.5", unit: "%" },
  pref_salt_pct: { label: "Salt", section: "Preferment", subgroup: "Hydration & Yeast", range: "0", unit: "%" },

  // Preferment - Mixing
  pref_mix_s1_time_min: { label: "S1 Time", section: "Preferment", subgroup: "Mixing", range: "3-5", unit: "min" },
  pref_mix_s1_speed_rpm: { label: "S1 Speed", section: "Preferment", subgroup: "Mixing", range: "90-120", unit: "RPM" },
  pref_mix_s2_time_min: { label: "S2 Time", section: "Preferment", subgroup: "Mixing", range: "0", unit: "min" },
  pref_mix_s2_speed_rpm: { label: "S2 Speed", section: "Preferment", subgroup: "Mixing", range: "N/A", unit: "RPM" },
  pref_final_mix_temp_c: { label: "Final Mix Temp", section: "Preferment", subgroup: "Mixing", range: "18-20", unit: "°C" },

  // Preferment - Fermentation
  pref_ferm_rt_time_min: { label: "RT Fermentation", section: "Preferment", subgroup: "Fermentation", range: "60-120", unit: "min" },
  pref_ferm_ct_time_h: { label: "CT Fermentation", section: "Preferment", subgroup: "Fermentation", range: "16-24", unit: "h" },

  // Closing Dough - Flour Blend
  close_preferment_pct: { label: "Preferment %", section: "Closing Dough Flour", subgroup: "Blend", range: "20-100", unit: "%" },
  close_flour_backbone_type: { label: "Backbone Type", section: "Closing Dough Flour", subgroup: "Backbone", range: "", unit: "" },
  close_flour_backbone_marque: { label: "Backbone Brand", section: "Closing Dough Flour", subgroup: "Backbone", range: "", unit: "" },
  close_flour_backbone_pct: { label: "Backbone %", section: "Closing Dough Flour", subgroup: "Backbone", range: "80-100", unit: "%" },
  close_flour_texture_type: { label: "Texture Type", section: "Closing Dough Flour", subgroup: "Texture", range: "", unit: "" },
  close_flour_texture_marque: { label: "Texture Brand", section: "Closing Dough Flour", subgroup: "Texture", range: "", unit: "" },
  close_flour_texture_pct: { label: "Texture %", section: "Closing Dough Flour", subgroup: "Texture", range: "0-15", unit: "%" },
  close_flour_flavor_type: { label: "Flavor Type", section: "Closing Dough Flour", subgroup: "Flavor", range: "", unit: "" },
  close_flour_flavor_marque: { label: "Flavor Brand", section: "Closing Dough Flour", subgroup: "Flavor", range: "", unit: "" },
  close_flour_flavor_pct: { label: "Flavor %", section: "Closing Dough Flour", subgroup: "Flavor", range: "0-10", unit: "%" },

  // Closing Dough - Mixing
  close_hydration_pct: { label: "Hydration", section: "Closing Dough Mixing", subgroup: "Ratios", range: "75-85", unit: "%" },
  close_initial_hydration_pct: { label: "Initial Hydration", section: "Closing Dough Mixing", subgroup: "Ratios", range: "60-65", unit: "%" },
  close_yeast_pct: { label: "Yeast", section: "Closing Dough Mixing", subgroup: "Ratios", range: "0.1-0.3", unit: "%" },
  close_salt_pct: { label: "Salt", section: "Closing Dough Mixing", subgroup: "Ratios", range: "2.5-3.0", unit: "%" },
  close_mix_s1_time_min: { label: "S1 Time", section: "Closing Dough Mixing", subgroup: "Mixing", range: "5-8", unit: "min" },
  close_mix_s1_speed_rpm: { label: "S1 Speed", section: "Closing Dough Mixing", subgroup: "Mixing", range: "90-120", unit: "RPM" },
  close_mix_s2_time_min: { label: "S2 Time", section: "Closing Dough Mixing", subgroup: "Mixing", range: "8-15", unit: "min" },
  close_mix_s2_speed_rpm: { label: "S2 Speed", section: "Closing Dough Mixing", subgroup: "Mixing", range: "200-240", unit: "RPM" },
  close_mix_rest_min: { label: "Mixing Rest", section: "Closing Dough Mixing", subgroup: "Mixing", range: "0-60", unit: "min" },
  close_final_mix_temp_c: { label: "DDT (Final Mix Temp)", section: "Closing Dough Mixing", subgroup: "Mixing", range: "23-26", unit: "°C" },

  // Fermentation & Baking
  close_bulk_ferm_time_min: { label: "Bulk Fermentation", section: "Fermentation & Baking", subgroup: "Timing", range: "60-120", unit: "min" },
  close_container_size_cm: { label: "Container Size", section: "Fermentation & Baking", subgroup: "Timing", range: "", unit: "cm" },
  close_ferm_rt_time_min: { label: "Ball RT Fermentation", section: "Fermentation & Baking", subgroup: "Timing", range: "30-60", unit: "min" },
  close_ferm_ct_time_h: { label: "Ball CT Fermentation", section: "Fermentation & Baking", subgroup: "Timing", range: "24-48", unit: "h" },
  close_tempering_time_min: { label: "Tempering", section: "Fermentation & Baking", subgroup: "Timing", range: "120-180", unit: "min" },
  close_dough_temp_before_baking_c: { label: "Dough Temp Before Baking", section: "Fermentation & Baking", subgroup: "Timing", range: "18-22", unit: "°C" },
};

export const SECTIONS = [
  {
    key: "Preferment",
    title: "Preferment",
    info: "The pre-fermented portion of flour, water, and yeast cultivated before the final mix.",
    subgroups: ["Flours", "Hydration & Yeast", "Mixing", "Fermentation"],
  },
  {
    key: "Closing Dough Flour",
    title: "Closing Dough - Flour Blend",
    info: "The flour blend added during the final dough mix, balancing strength with extensibility.",
    subgroups: ["Blend", "Backbone", "Texture", "Flavor"],
  },
  {
    key: "Closing Dough Mixing",
    title: "Closing Dough - Mixing",
    info: "Hydration ratios and mixing kinetics for the final dough, including bassinage.",
    subgroups: ["Ratios", "Mixing"],
  },
  {
    key: "Fermentation & Baking",
    title: "Fermentation & Baking",
    info: "Fermentation staging, tempering, and baking thermodynamics.",
    subgroups: ["Timing"],
  },
] as const;

export const MAKING_STEPS = [
  {
    name: "Preferment Mixing",
    description: "Weigh and mix preferment ingredients at low speed (S1 only). Target a shaggy, unorganized mass.",
    timerVar: null,
    timerUnit: undefined as "min" | "h" | undefined,
    ingredientVars: [
      "pref_flour_backbone_type", "pref_flour_backbone_marque", "pref_flour_backbone_pct",
      "pref_flour_texture_type", "pref_flour_texture_marque", "pref_flour_texture_pct",
      "pref_flour_flavor_type", "pref_flour_flavor_marque", "pref_flour_flavor_pct",
      "pref_hydration_pct", "pref_yeast_pct", "pref_salt_pct",
      "pref_mix_s1_time_min", "pref_mix_s1_speed_rpm",
      "pref_mix_s2_time_min", "pref_mix_s2_speed_rpm",
      "pref_final_mix_temp_c",
    ],
    checkItems: ["All ingredients weighed", "Mixed to shaggy mass"],
  },
  {
    name: "Preferment RT Fermentation",
    description: "Room temperature rest to activate yeast before cold retardation.",
    timerVar: "pref_ferm_rt_time_min" as const,
    timerUnit: "min" as const,
    ingredientVars: ["pref_ferm_rt_time_min"],
    checkItems: ["Preferment covered", "Temperature recorded"],
  },
  {
    name: "Preferment CT Fermentation",
    description: "Cold fermentation at ~4°C. Suppresses yeast while enzymes develop complex flavors.",
    timerVar: "pref_ferm_ct_time_h" as const,
    timerUnit: "h" as const,
    ingredientVars: ["pref_ferm_ct_time_h"],
    checkItems: ["Placed in fridge at 4°C"],
  },
  {
    name: "Closing Dough Mixing",
    description: "Full mixing process: S1 low-speed mix with initial water, bassinage (gradually add remaining water & salt), S2 high-speed for gluten development, rest, then check DDT.",
    timerVar: null,
    timerUnit: undefined as "min" | "h" | undefined,
    timers: [
      { var: "close_mix_s1_time_min", unit: "min" as const, label: "S1 Mixing" },
      { var: "close_mix_rest_min", unit: "min" as const, label: "Rest" },
      { var: "close_mix_s2_time_min", unit: "min" as const, label: "S2 Mixing" },
    ],
    ingredientVars: [
      "close_preferment_pct",
      "close_flour_backbone_type", "close_flour_backbone_marque", "close_flour_backbone_pct",
      "close_flour_texture_type", "close_flour_texture_marque", "close_flour_texture_pct",
      "close_flour_flavor_type", "close_flour_flavor_marque", "close_flour_flavor_pct",
      "close_initial_hydration_pct", "close_hydration_pct", "close_yeast_pct", "close_salt_pct",
      "close_mix_s1_time_min", "close_mix_s1_speed_rpm",
      "close_mix_s2_time_min", "close_mix_s2_speed_rpm",
      "close_mix_rest_min",
      "close_final_mix_temp_c",
    ],
    checkItems: [
      "Closing flour weighed",
      "S1: Initial water added, preferment incorporated",
      "Bassinage: reserved water added gradually, salt added",
      "S2: Windowpane test passed, dough smooth and elastic",
      "DDT measured (23-26°C)",
    ],
  },
  {
    name: "Bulk Fermentation",
    description: "Room temp rest for rheological relaxation. Protease enzymes reduce elasticity and restore extensibility.",
    timerVar: "close_bulk_ferm_time_min" as const,
    timerUnit: "min" as const,
    ingredientVars: ["close_bulk_ferm_time_min", "close_container_size_cm"],
    checkItems: ["Dough covered", "Noticeable relaxation"],
  },
  {
    name: "Dividing & Balling",
    description: "Divide dough into individual portions and shape into balls with surface tension.",
    timerVar: null,
    timerUnit: undefined as "min" | "h" | undefined,
    ingredientVars: ["close_container_size_cm"],
    checkItems: ["Portions weighed", "Balls shaped with tension"],
  },
  {
    name: "Ball RT Fermentation",
    description: "Short room temp rest for dough balls to initiate secondary gas production before cold phase.",
    timerVar: "close_ferm_rt_time_min" as const,
    timerUnit: "min" as const,
    ingredientVars: ["close_ferm_rt_time_min"],
    checkItems: ["Balls in sealed containers"],
  },
  {
    name: "Ball CT Fermentation",
    description: "Primary maturation at 4°C. Enzymes break starches into sugars. Balls will flatten — this is expected.",
    timerVar: "close_ferm_ct_time_h" as const,
    timerUnit: "h" as const,
    ingredientVars: ["close_ferm_ct_time_h"],
    checkItems: ["Containers sealed", "Placed in fridge at 4°C"],
  },
  {
    name: "Tempering",
    description: "Warm dough to ambient temperature. Yeast reawakens for a final gas burst before baking.",
    timerVar: "close_tempering_time_min" as const,
    timerUnit: "min" as const,
    ingredientVars: ["close_tempering_time_min", "close_dough_temp_before_baking_c"],
    checkItems: ["Dough at room temperature", "Dough is flat and extensible"],
  },
];
