import type { RecipeVariables } from "@/types/recipe";
import {
  BLOODIA_NAME,
  BLOODIA_DESCRIPTION,
  BLOODIA_VARIABLES,
} from "./bloodia";

export interface RecipeTemplate {
  name: string;
  description: string;
  variables: RecipeVariables;
}

export const RECIPE_TEMPLATES: RecipeTemplate[] = [
  {
    name: BLOODIA_NAME,
    description: BLOODIA_DESCRIPTION,
    variables: BLOODIA_VARIABLES,
  },
];
