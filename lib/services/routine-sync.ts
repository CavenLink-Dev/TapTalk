import type { Routine, RoutineStep } from "@/types/database";

export interface RoutineSyncTemplateTask {
  id: string;
  title: string;
  detail?: string;
  stepRemoteId?: string;
}

export interface RoutineSyncTemplate {
  id: string;
  name: string;
  accent: string;
  timeOfDay?: string;
  reminderEnabled?: boolean;
  reminderHour?: number;
  reminderMinute?: number;
  remoteId?: string;
  tasks: RoutineSyncTemplateTask[];
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function getSupabaseClient() {
  const { supabase } = await import("@/lib/supabase");
  return supabase;
}

export async function fetchUserRoutinesWithSteps(userId: string): Promise<{
  routines: Routine[];
  steps: RoutineStep[];
}> {
  const supabase = await getSupabaseClient();
  const { data: routines, error: routineErr } = await supabase
    .from("routines")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (routineErr) throw routineErr;

  const routineIds = (routines ?? []).map((r) => r.id);
  if (routineIds.length === 0) return { routines: [], steps: [] };

  const { data: steps, error: stepErr } = await supabase
    .from("routine_steps")
    .select("*")
    .eq("user_id", userId)
    .in("routine_id", routineIds)
    .order("position", { ascending: true });
  if (stepErr) throw stepErr;

  return {
    routines: (routines ?? []) as Routine[],
    steps: (steps ?? []) as RoutineStep[],
  };
}

export async function upsertRoutineFromTemplate(
  userId: string,
  template: RoutineSyncTemplate,
): Promise<{ remoteId: string; stepIdMap: Record<string, string> }> {
  const supabase = await getSupabaseClient();
  let routineId = template.remoteId ?? null;
  if (!routineId) {
    const { data: existing } = await supabase
      .from("routines")
      .select("id")
      .eq("user_id", userId)
      .eq("name", template.name)
      .limit(1)
      .maybeSingle();
    routineId = existing?.id ?? null;
  }

  const routinePayload = {
    user_id: userId,
    name: template.name,
    description: `${template.id}: TapTalk template`,
    color: template.accent,
    time_of_day: template.timeOfDay ?? null,
    reminder_enabled: template.reminderEnabled ?? false,
    reminder_hour: template.reminderHour ?? null,
    reminder_minute: template.reminderMinute ?? null,
    plan_kind: "routine",
  };

  if (!routineId) {
    const { data: inserted, error } = await supabase
      .from("routines")
      .insert(routinePayload)
      .select("id")
      .single();
    if (error || !inserted?.id)
      throw error ?? new Error("Failed to create routine");
    routineId = inserted.id;
  } else {
    const { error } = await supabase
      .from("routines")
      .update(routinePayload)
      .eq("id", routineId);
    if (error) throw error;
  }

  const { data: existingSteps, error: fetchErr } = await supabase
    .from("routine_steps")
    .select("*")
    .eq("user_id", userId)
    .eq("routine_id", routineId);
  if (fetchErr) throw fetchErr;

  const byId = new Map((existingSteps ?? []).map((step) => [step.id, step]));
  const byTitle = new Map(
    (existingSteps ?? []).map((step) => [
      step.title?.toLowerCase() ?? "",
      step,
    ]),
  );
  const stepIdMap: Record<string, string> = {};
  const seenStepIds = new Set<string>();

  for (let idx = 0; idx < template.tasks.length; idx += 1) {
    const task = template.tasks[idx];
    const existing =
      (task.stepRemoteId ? byId.get(task.stepRemoteId) : undefined) ??
      byTitle.get(task.title.toLowerCase());

    const payload = {
      routine_id: routineId,
      user_id: userId,
      title: task.title,
      instruction: task.detail ?? task.title,
      position: idx,
    };

    if (existing?.id) {
      const { error } = await supabase
        .from("routine_steps")
        .update(payload)
        .eq("id", existing.id)
        .eq("user_id", userId);
      if (error) throw error;
      stepIdMap[task.id] = existing.id;
      seenStepIds.add(existing.id);
    } else {
      const { data: inserted, error } = await supabase
        .from("routine_steps")
        .insert(payload)
        .select("id")
        .single();
      if (error || !inserted?.id)
        throw error ?? new Error("Failed to create routine step");
      stepIdMap[task.id] = inserted.id;
      seenStepIds.add(inserted.id);
    }
  }

  const staleStepIds = (existingSteps ?? [])
    .map((step) => step.id)
    .filter((id) => !seenStepIds.has(id));
  if (staleStepIds.length > 0) {
    const { error } = await supabase
      .from("routine_steps")
      .delete()
      .eq("user_id", userId)
      .in("id", staleStepIds);
    if (error) throw error;
  }

  if (!routineId) throw new Error("Missing routine id after upsert");
  return { remoteId: routineId, stepIdMap };
}

export async function deleteRoutineForTemplate(
  userId: string,
  template: Pick<RoutineSyncTemplate, "name" | "remoteId">,
): Promise<void> {
  const supabase = await getSupabaseClient();
  let routineId = template.remoteId ?? null;
  if (!routineId) {
    const { data: existing } = await supabase
      .from("routines")
      .select("id")
      .eq("user_id", userId)
      .eq("name", template.name)
      .limit(1)
      .maybeSingle();
    routineId = existing?.id ?? null;
  }
  if (!routineId) return;

  const { error: stepError } = await supabase
    .from("routine_steps")
    .delete()
    .eq("user_id", userId)
    .eq("routine_id", routineId);
  if (stepError) throw stepError;

  const { error: routineError } = await supabase
    .from("routines")
    .delete()
    .eq("user_id", userId)
    .eq("id", routineId);
  if (routineError) throw routineError;
}

export async function seedDefaultRoutinesIfEmpty(
  userId: string,
  templates: RoutineSyncTemplate[],
): Promise<void> {
  const supabase = await getSupabaseClient();
  const { data: existing, error } = await supabase
    .from("routines")
    .select("id")
    .eq("user_id", userId)
    .limit(1);
  if (error) throw error;
  if (existing && existing.length > 0) return;
  for (const template of templates) {
    await upsertRoutineFromTemplate(userId, template);
  }
}

export async function syncStepCompletion(
  userId: string,
  stepId: string,
  isDone: boolean,
): Promise<void> {
  const supabase = await getSupabaseClient();
  const { error } = await supabase
    .from("routine_steps")
    .update({ is_done: isDone })
    .eq("id", stepId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function resetRoutineSteps(
  userId: string,
  routineId: string,
): Promise<void> {
  const supabase = await getSupabaseClient();
  const { error } = await supabase
    .from("routine_steps")
    .update({ is_done: false })
    .eq("user_id", userId)
    .eq("routine_id", routineId);
  if (error) throw error;
}

export function mapRemoteToLocalTemplates(
  routines: Routine[],
  steps: RoutineStep[],
  fallbackTemplates: RoutineSyncTemplate[] = [],
): RoutineSyncTemplate[] {
  const stepByRoutine = new Map<string, RoutineStep[]>();
  for (const step of steps) {
    const bucket = stepByRoutine.get(step.routine_id) ?? [];
    bucket.push(step);
    stepByRoutine.set(step.routine_id, bucket);
  }

  const byName = new Map(
    fallbackTemplates.map((template) => [
      template.name.toLowerCase(),
      template,
    ]),
  );

  return routines.map((routine) => {
    const fallback = byName.get(routine.name.toLowerCase());
    const routineSteps = (stepByRoutine.get(routine.id) ?? []).sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );
    return {
      id: fallback?.id ?? slugify(routine.name || routine.id),
      remoteId: routine.id,
      name: routine.name,
      accent: routine.color ?? fallback?.accent ?? "#0A84FF",
      timeOfDay: routine.time_of_day ?? fallback?.timeOfDay ?? "morning",
      reminderEnabled: routine.reminder_enabled ?? false,
      reminderHour: routine.reminder_hour ?? fallback?.reminderHour ?? 8,
      reminderMinute: routine.reminder_minute ?? fallback?.reminderMinute ?? 0,
      tasks: routineSteps.map((step, index) => ({
        id:
          fallback?.tasks[index]?.id ??
          slugify(step.title ?? `step-${index + 1}`),
        title: step.title ?? step.instruction ?? `Step ${index + 1}`,
        detail: step.instruction ?? undefined,
        stepRemoteId: step.id,
      })),
    };
  });
}
