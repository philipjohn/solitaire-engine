import { Club, Diamond, Heart, Spade } from "lucide-react";
import type { Suit } from "@/engine";

const ICONS = { C: Club, D: Diamond, H: Heart, S: Spade } as const;

const SuitIcon = ({ suit, size }: { suit: Suit; size: number }) => {
  const Icon = ICONS[suit];
  return <Icon size={size} className="suit-icon" fill="currentColor" />;
};

export default SuitIcon;
