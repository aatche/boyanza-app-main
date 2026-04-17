"use client";

import { useState, useEffect, useCallback } from "react";
import { useFormContext, Controller } from "react-hook-form";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth";
import { VARIABLE_META, SECTIONS } from "@/lib/constants";
import type { RecipeVariables } from "@/types/recipe";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SectionLabel } from "@/components/ui/section-label";

interface VariableFormProps {
  prefix: string;
}

function FlourComboBox({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  const { user } = useAuth();
  const supabase = createClient();
  const [flours, setFlours] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [filtered, setFiltered] = useState<string[]>([]);

  const fetchFlours = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_flours")
      .select("name")
      .eq("user_id", user.id)
      .order("name");
    if (data) setFlours(data.map((f) => f.name));
  }, [user, supabase]);

  useEffect(() => {
    fetchFlours();
  }, [fetchFlours]);

  useEffect(() => {
    if (value) {
      setFiltered(
        flours.filter((f) => f.toLowerCase().includes(value.toLowerCase()))
      );
    } else {
      setFiltered(flours);
    }
  }, [value, flours]);

  const saveNewFlour = async (name: string) => {
    if (!user || !name.trim() || flours.includes(name.trim())) return;
    await supabase.from("user_flours").upsert({
      user_id: user.id,
      name: name.trim(),
    });
    setFlours((prev) => [...prev, name.trim()].sort());
  };

  return (
    <div className="relative">
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChangeText(e.target.value);
          setShowDropdown(true);
        }}
        onFocus={() => setShowDropdown(true)}
        onBlur={() => {
          setTimeout(() => {
            setShowDropdown(false);
            if (value.trim()) saveNewFlour(value.trim());
          }, 200);
        }}
        className="h-9 text-sm"
      />
      {showDropdown && filtered.length > 0 && (
        <div className="absolute z-10 mt-1 w-full rounded-md border border-border bg-popover shadow-md max-h-32 overflow-y-auto">
          {filtered.slice(0, 5).map((flour) => (
            <button
              key={flour}
              className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                onChangeText(flour);
                setShowDropdown(false);
              }}
            >
              {flour}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NumberField({
  value,
  onChangeValue,
  placeholder,
  unit,
}: {
  value: number | null;
  onChangeValue: (val: number | null) => void;
  placeholder: string;
  unit: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        step="any"
        placeholder={placeholder}
        value={value != null ? String(value) : ""}
        onChange={(e) => {
          const text = e.target.value;
          if (text === "") {
            onChangeValue(null);
          } else {
            const num = parseFloat(text);
            if (!isNaN(num)) onChangeValue(num);
          }
        }}
        className="h-9 text-sm"
      />
      {unit ? (
        <span className="text-xs font-semibold uppercase tracking-wider text-primary w-10 shrink-0">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

const isStringField = (key: string): boolean =>
  key.includes("_type") || key.includes("_marque");

export function VariableForm({ prefix }: VariableFormProps) {
  const { control, watch } = useFormContext();
  const variableValues: RecipeVariables = watch(prefix);

  const countFilled = (
    sectionKey: string
  ): { filled: number; total: number } => {
    const fields = Object.entries(VARIABLE_META).filter(
      ([, meta]) => meta.section === sectionKey
    );
    const filled = fields.filter(
      ([key]) =>
        variableValues?.[key as keyof RecipeVariables] != null
    ).length;
    return { filled, total: fields.length };
  };

  return (
    <Accordion multiple defaultValue={[0]} className="space-y-3">
      {SECTIONS.map((section) => {
        const { filled, total } = countFilled(section.key);

        return (
          <AccordionItem
            key={section.key}
            value={section.key}
            className="rounded-xl border border-border bg-card px-4"
          >
            <AccordionTrigger className="hover:no-underline py-4">
              <div className="flex items-center gap-3 text-left">
                <div>
                  <p className="font-semibold">{section.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {section.info}
                  </p>
                </div>
                <Badge variant="secondary" className="ml-auto mr-2 shrink-0">
                  {filled}/{total}
                </Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              {section.subgroups.map((subgroup) => {
                const fields = Object.entries(VARIABLE_META).filter(
                  ([, meta]) =>
                    meta.section === section.key && meta.subgroup === subgroup
                );

                if (fields.length === 0) return null;

                return (
                  <div key={subgroup} className="mb-4 last:mb-0">
                    <SectionLabel className="mb-2">{subgroup}</SectionLabel>
                    <div className="space-y-2">
                      {fields.map(([key, meta]) => (
                        <div key={key}>
                          <label className="text-xs font-medium text-muted-foreground mb-1 block">
                            {meta.label}
                            {meta.range ? ` (${meta.range})` : ""}
                          </label>
                          <Controller
                            name={`${prefix}.${key}`}
                            control={control}
                            render={({ field }) =>
                              isStringField(key) ? (
                                key.includes("_marque") ? (
                                  <FlourComboBox
                                    value={(field.value as string) ?? ""}
                                    onChangeText={(text) =>
                                      field.onChange(text || null)
                                    }
                                    placeholder={meta.range || meta.label}
                                  />
                                ) : (
                                  <Input
                                    placeholder={meta.range || meta.label}
                                    value={(field.value as string) ?? ""}
                                    onChange={(e) =>
                                      field.onChange(e.target.value || null)
                                    }
                                    className="h-9 text-sm"
                                  />
                                )
                              ) : (
                                <NumberField
                                  value={field.value as number | null}
                                  onChangeValue={(val) => field.onChange(val)}
                                  placeholder={meta.range || "0"}
                                  unit={meta.unit}
                                />
                              )
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
