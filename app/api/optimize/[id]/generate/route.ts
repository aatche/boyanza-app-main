import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateExperiments } from "@/app/actions/gemini";
import { PIZZA_GUIDE } from "@/lib/pizza-guide";
import { assignName } from "@/lib/assign-nickname";

export const maxDuration = 300;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: run } = await supabase
    .from("optimization_runs")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }

  if (run.status !== "pending") {
    return NextResponse.json({ status: run.status });
  }

  await supabase
    .from("optimization_runs")
    .update({ status: "generating" })
    .eq("id", id);

  try {
    const experiments = await generateExperiments(
      PIZZA_GUIDE,
      run.prompt_context ?? "",
      run.num_experiments,
      run.user_hint ?? undefined
    );

    const generatedIds: string[] = [];
    for (const exp of experiments) {
      const name = await assignName(supabase, user.id);
      const { data: newRecipe } = await supabase
        .from("recipes")
        .insert({
          user_id: user.id,
          name,
          description: null,
          variables: exp.variables,
          is_llm_generated: true,
          llm_rationale: `**${exp.name}**\n\n${exp.rationale}\n\nChanges: ${exp.changes_from_best}`,
        })
        .select()
        .single();
      if (newRecipe) generatedIds.push(newRecipe.id);
    }

    await supabase
      .from("optimization_runs")
      .update({
        status: "completed",
        response: { experiments },
        generated_recipe_ids: generatedIds,
      })
      .eq("id", id);

    return NextResponse.json({ status: "completed" });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Generation failed";
    await supabase
      .from("optimization_runs")
      .update({ status: "failed", error_message: message })
      .eq("id", id);

    return NextResponse.json({ status: "failed", error: message }, { status: 500 });
  }
}
