import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";
import type { Person } from "./room-data";

const STATUS: Record<
  Person["status"],
  { label: string; className: string }
> = {
  host: { label: "Host", className: "bg-[#f79009] text-[#181c27]" },
  ready: { label: "Ready ✓", className: "bg-[#d1fadf] text-[#05603a]" },
  joining: { label: "Joining…", className: "bg-white/20 text-white" },
  watching: { label: "Watching", className: "bg-[#d1fadf] text-[#05603a]" },
};

/** A row in the lobby's people list (Figma 39:116 desktop, 48:966 mobile). */
export function PersonRow({
  person,
  isYou = false,
  size = "md",
}: {
  person: Person;
  isYou?: boolean;
  size?: "md" | "sm";
}) {
  const status = STATUS[person.status];
  const small = size === "sm";

  return (
    <li
      className={cn(
        "flex w-full items-center rounded-xl bg-white/10",
        small ? "gap-2.5 px-2.5 py-[7px]" : "gap-3 px-3 py-2",
      )}
    >
      <Avatar initials={person.initials} size={small ? "sm" : "md"} />
      <span
        className={cn(
          "min-w-0 flex-1 truncate font-semibold text-white",
          small ? "text-[15px]" : "text-base",
        )}
      >
        {person.name}
        {isYou ? " (you)" : ""}
      </span>
      <span
        className={cn(
          "shrink-0 rounded-full font-semibold",
          small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-[3px] text-xs",
          status.className,
        )}
      >
        {status.label}
      </span>
    </li>
  );
}
