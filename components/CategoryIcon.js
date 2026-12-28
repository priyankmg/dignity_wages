import { Wheat, Zap, House, HeartPulse, Bus, Baby, Smartphone, Users, BookOpen } from "lucide-react";

const ICONS = {
  food: Wheat,
  energy: Zap,
  housing: House,
  healthcare: HeartPulse,
  transport: Bus,
  childcare: Baby,
  mobile: Smartphone,
  social: Users,
  leisure: BookOpen,
};

export const ICON_PROPS = { size: 15, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true };

export default function CategoryIcon({ category }) {
  const Icon = ICONS[category];
  if (!Icon) return null;
  return <Icon {...ICON_PROPS} style={{ flexShrink: 0 }} />;
}
