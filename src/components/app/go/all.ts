import type { Locale } from "@/lib/i18n";
import { en } from "./en";
import { ja } from "./ja";
import { ko } from "./ko";
import type { GoText } from "./types";
import { zh } from "./zh";

export const GO_TEXT: Record<Locale, GoText> = { ko, en, zh, ja };
