"use client";

import { cn } from "@/lib/cn";
import { SCENES } from "./scenes";

/** Figma "Scene indicator" — the active scene is a 28px gradient bar,
 *  the others are 8px dots. Clickable so the scenes are switchable. */
export function SceneIndicator({
  active,
  onSelect,
  className,
}: {
  active: number;
  onSelect: (index: number) => void;
  className?: string;
}) {
  return (
    <div
      className={cn("flex items-center gap-2", className)}
      role="tablist"
      aria-label="Home scene"
    >
      {SCENES.map((scene, index) => {
        const isActive = index === active;
        return (
          <button
            key={scene.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={`Scene ${index + 1}: ${scene.label}`}
            onClick={() => onSelect(index)}
            className={cn(
              // The bar itself is 8px tall; ::after widens the tap target to 44px.
              "relative h-2 rounded-[4px] transition-all duration-300 ease-out",
              "after:absolute after:-inset-x-1 after:-inset-y-[18px] after:content-['']",
              isActive
                ? "w-7 bg-[image:var(--grad-twilight-glow)]"
                : "w-2 bg-white/40 hover:bg-white/70",
            )}
          />
        );
      })}
    </div>
  );
}
