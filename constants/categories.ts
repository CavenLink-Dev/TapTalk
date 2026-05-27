import type { Ionicons } from "@expo/vector-icons";

type IoniconName = keyof typeof Ionicons.glyphMap;

export interface CategoryDef {
  key: string;
  label: string;
  color: string;
  icon: IoniconName;
  folderSymbol: string;
}

export const DEFAULT_CATEGORIES: CategoryDef[] = [
  { key: "core", label: "Core", color: "#007AFF", icon: "chatbubbles", folderSymbol: "help" },
  { key: "feelings", label: "Feelings", color: "#BF5AF2", icon: "heart", folderSymbol: "happy" },
  { key: "food", label: "Food", color: "#FF9F0A", icon: "restaurant", folderSymbol: "fruit" },
  { key: "outings", label: "Outings", color: "#32D74B", icon: "walk", folderSymbol: "park" },
  { key: "road_signs", label: "Road Signs", color: "#FF453A", icon: "warning", folderSymbol: "stop" },
  { key: "quick_answers", label: "Quick Answers", color: "#64D2FF", icon: "checkmark-done", folderSymbol: "yes" },
  { key: "quick_questions", label: "Quick Questions", color: "#FFD60A", icon: "help-circle", folderSymbol: "what" },
  { key: "people", label: "People", color: "#5E5CE6", icon: "people", folderSymbol: "family" },
  { key: "actions", label: "Actions", color: "#FF375F", icon: "flash", folderSymbol: "play" },
  { key: "places", label: "Places", color: "#30D158", icon: "location", folderSymbol: "home" },
  { key: "body", label: "Body", color: "#FF6B35", icon: "body", folderSymbol: "head" },
  { key: "time", label: "Time", color: "#34C759", icon: "time", folderSymbol: "morning" },
  { key: "describe", label: "Describe", color: "#AF52DE", icon: "color-palette", folderSymbol: "big" },
  { key: "self_care", label: "Self-Care", color: "#5AC8FA", icon: "water", folderSymbol: "bath" },
  { key: "social", label: "Social", color: "#FF6B6B", icon: "chatbubble-ellipses", folderSymbol: "hello" },
  { key: "activities", label: "Activities", color: "#4ECDC4", icon: "bicycle", folderSymbol: "swim" },
  { key: "colours", label: "Colours", color: "#FF9FF3", icon: "color-palette", folderSymbol: "red" },
  { key: "weather", label: "Weather", color: "#54A0FF", icon: "partly-sunny", folderSymbol: "sunny" },
  { key: "technology", label: "Technology", color: "#5F27CD", icon: "phone-portrait", folderSymbol: "phone" },
];

export const LEGACY_CATEGORY_MAP: Record<string, string> = {
  hygiene: "self_care",
  clothing: "self_care",
  medical: "self_care",
  social: "people",
  transport: "places",
  home: "places",
  nature: "places",
  school: "places",
};
