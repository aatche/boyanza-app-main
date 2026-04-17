"use server";

import {
  GoogleGenerativeAI,
  SchemaType,
  type Schema,
} from "@google/generative-ai";
import type { GeneratedExperiment } from "@/types/recipe";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

const PIZZA_VOCABULARY_CONTEXT = `You are transcribing audio from a professional pizza maker discussing their work. 
Common vocabulary includes: cornicione, alveolation, biga, poolish, bassinage, preferment, 
hydration, autolyse, bulk fermentation, cold retardation, tempering, oven spring, leoparding, 
Tipo 0, Tipo 00, W-value, P/L ratio, DDT (Desired Dough Temperature), proteolysis, 
amylase, glutenin, gliadin, Maillard browning, crumb structure, extensibility, tenacity.
Common flour brands: Caputo Nuvola Super, Paolo Mariani Volare Forte, 5 Stagioni, Mulino Caputo.
Common measurements: percentages for hydration/yeast/salt, Celsius for temperatures, 
minutes/hours for fermentation times, RPM for mixer speeds.`;

export async function transcribeAudio(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const model = genAI.getGenerativeModel({
    model: "gemini-3.1-flash-lite-preview",
  });

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType,
        data: audioBase64,
      },
    },
    {
      text: `${PIZZA_VOCABULARY_CONTEXT}

Transcribe this audio recording from a pizza maker. Then structure the transcription into clean, organized plain text:
- Use bullet points for distinct observations
- Group related points under section headers if the speaker covers multiple topics (e.g. "Crust:", "Dough:", "Issues:", "Next time:")
- Keep the speaker's original meaning and details intact
- Output plain text only, no markdown formatting
- If the audio is unclear, note that briefly`,
    },
  ]);

  return result.response.text();
}

const EXPERIMENT_SCHEMA: Schema = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      name: { type: SchemaType.STRING },
      rationale: { type: SchemaType.STRING },
      changes_from_best: { type: SchemaType.STRING },
      variables: {
        type: SchemaType.OBJECT,
        properties: {
          pref_flour_backbone_type: { type: SchemaType.STRING, nullable: true },
          pref_flour_backbone_marque: { type: SchemaType.STRING, nullable: true },
          pref_flour_backbone_pct: { type: SchemaType.NUMBER, nullable: true },
          pref_flour_texture_type: { type: SchemaType.STRING, nullable: true },
          pref_flour_texture_marque: { type: SchemaType.STRING, nullable: true },
          pref_flour_texture_pct: { type: SchemaType.NUMBER, nullable: true },
          pref_flour_flavor_type: { type: SchemaType.STRING, nullable: true },
          pref_flour_flavor_marque: { type: SchemaType.STRING, nullable: true },
          pref_flour_flavor_pct: { type: SchemaType.NUMBER, nullable: true },
          pref_hydration_pct: { type: SchemaType.NUMBER, nullable: true },
          pref_yeast_pct: { type: SchemaType.NUMBER, nullable: true },
          pref_salt_pct: { type: SchemaType.NUMBER, nullable: true },
          pref_mix_s1_time_min: { type: SchemaType.NUMBER, nullable: true },
          pref_mix_s1_speed_rpm: { type: SchemaType.NUMBER, nullable: true },
          pref_mix_s2_time_min: { type: SchemaType.NUMBER, nullable: true },
          pref_mix_s2_speed_rpm: { type: SchemaType.NUMBER, nullable: true },
          pref_final_mix_temp_c: { type: SchemaType.NUMBER, nullable: true },
          pref_ferm_rt_time_min: { type: SchemaType.NUMBER, nullable: true },
          pref_ferm_ct_time_h: { type: SchemaType.NUMBER, nullable: true },
          close_preferment_pct: { type: SchemaType.NUMBER, nullable: true },
          close_flour_backbone_type: { type: SchemaType.STRING, nullable: true },
          close_flour_backbone_marque: { type: SchemaType.STRING, nullable: true },
          close_flour_backbone_pct: { type: SchemaType.NUMBER, nullable: true },
          close_flour_texture_type: { type: SchemaType.STRING, nullable: true },
          close_flour_texture_marque: { type: SchemaType.STRING, nullable: true },
          close_flour_texture_pct: { type: SchemaType.NUMBER, nullable: true },
          close_flour_flavor_type: { type: SchemaType.STRING, nullable: true },
          close_flour_flavor_marque: { type: SchemaType.STRING, nullable: true },
          close_flour_flavor_pct: { type: SchemaType.NUMBER, nullable: true },
          close_hydration_pct: { type: SchemaType.NUMBER, nullable: true },
          close_initial_hydration_pct: { type: SchemaType.NUMBER, nullable: true },
          close_yeast_pct: { type: SchemaType.NUMBER, nullable: true },
          close_salt_pct: { type: SchemaType.NUMBER, nullable: true },
          close_mix_s1_time_min: { type: SchemaType.NUMBER, nullable: true },
          close_mix_s1_speed_rpm: { type: SchemaType.NUMBER, nullable: true },
          close_mix_s2_time_min: { type: SchemaType.NUMBER, nullable: true },
          close_mix_s2_speed_rpm: { type: SchemaType.NUMBER, nullable: true },
          close_mix_rest_min: { type: SchemaType.NUMBER, nullable: true },
          close_final_mix_temp_c: { type: SchemaType.NUMBER, nullable: true },
          close_bulk_ferm_time_min: { type: SchemaType.NUMBER, nullable: true },
          close_container_size_cm: { type: SchemaType.NUMBER, nullable: true },
          close_ferm_rt_time_min: { type: SchemaType.NUMBER, nullable: true },
          close_ferm_ct_time_h: { type: SchemaType.NUMBER, nullable: true },
          close_tempering_time_min: { type: SchemaType.NUMBER, nullable: true },
          close_dough_temp_before_baking_c: { type: SchemaType.NUMBER, nullable: true },
        },
        required: [],
      },
    },
    required: ["name", "rationale", "changes_from_best", "variables"],
  },
};

export async function generateExperiments(
  pizzaGuide: string,
  recipeHistory: string,
  numExperiments: number,
  userHint?: string
): Promise<GeneratedExperiment[]> {
  const model = genAI.getGenerativeModel({
    model: "gemini-3.1-pro-preview",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: EXPERIMENT_SCHEMA,
    },
  });

  const prompt = `You are an expert pizza dough optimization scientist running a systematic search for the best possible contemporary Neapolitan pizza dough.

You have two sources of information:
1. A **Pizza Science Guide** — theoretical knowledge about dough behavior, variable interactions, and diagnostic reasoning. Treat this as a prior: it encodes useful heuristics and constraints, but it is not gospel. The real dough may behave differently.
2. An **Experiment History** — empirical observations from real bakes, with scores (0-100) and tasting/diagnostic notes. This is ground truth. When observations contradict the guide, trust the observations and form new hypotheses.

Your job is to **combine theory and observation** to propose the next most informative experiments. This is a search problem: you are navigating a 44-dimensional variable space trying to find the global optimum, not just applying a recipe from a textbook.

## Pizza Science Guide
${pizzaGuide}

## Experiment History (recipes with scores 0-100 and notes)
${recipeHistory}

## Task
Generate exactly ${numExperiments} new experiment(s). Each experiment is a complete recipe with all 44 variables.

**Search strategy — balance EXPLORATION vs EXPLOITATION:**
- Exploitation: Identify the highest-scoring recipes and their tasting notes. Form hypotheses about *why* they scored well (or what held them back), then design targeted tweaks to test those hypotheses.
- Exploration: Identify regions of the variable space that remain untested or where observations surprised you. Design experiments that resolve the biggest open questions.
- The guide provides diagnostic reasoning (e.g. "sharp vinegar smell → reduce yeast"), but apply it *in light of actual notes*. If a recipe with high yeast scored well and showed no vinegar issues, don't blindly reduce yeast — investigate what else might be at play.

For each experiment:
- Set all 44 variables to concrete values (use null only if truly not applicable, e.g. texture flour fields when using 100% backbone)
- In your rationale, explain: what hypothesis you are testing, what evidence from the history supports it, and what you expect to learn
- When citing the guide's diagnostics, connect them to specific observations from the experiment history${userHint ? `\n\n## User Directions\nThe user has provided the following hints/directions for this optimization round. Treat these as a strong signal — prioritize experiments that address these directions while still being scientifically sound:\n${userHint}` : ""}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  return JSON.parse(text) as GeneratedExperiment[];
}
