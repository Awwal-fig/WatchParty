import { cn } from "@/lib/cn";

/** Figma: Avatar 36:50 — initials on the Twilight gradient. */
export function Avatar({
  initials,
  size = "md",
  className,
}: {
  initials: string;
  size?: "md" | "sm";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[image:var(--grad-twilight)] font-bold text-white",
        size === "md" ? "h-10 w-10 text-sm" : "h-[34px] w-[34px] text-[11.9px]",
        className,
      )}
    >
      {initials}
    </span>
  );
}
