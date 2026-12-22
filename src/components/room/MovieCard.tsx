import { cn } from "@/lib/cn";

/** The movie card in the lobby (Figma 39:109 desktop, 48:959 mobile).
 *  The thumbnail is a frame from the host's own file, so it arrives as a
 *  data URL rather than a packaged asset. */
export function MovieCard({
  title,
  meta,
  thumbnail,
  size = "md",
}: {
  title: string;
  meta: string;
  thumbnail?: string;
  size?: "md" | "sm";
}) {
  const small = size === "sm";

  return (
    <div
      className={cn(
        "flex w-full items-center bg-[color:var(--color-bg-surface)]",
        small
          ? "gap-3 rounded-[var(--radius-xl)] bg-[color:var(--color-bg-canvas)] p-3"
          : "gap-4 rounded-[20px] bg-[color:var(--color-bg-canvas)] p-3",
      )}
    >
      <div
        className={cn(
          "shrink-0 overflow-hidden rounded-lg bg-[color:var(--color-bg-muted)]",
          small ? "h-[46px] w-20" : "h-14 w-24",
        )}
      >
        {thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbnail} alt="" className="h-full w-full object-cover" />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p
          className={cn(
            "truncate font-semibold text-[color:var(--color-text-primary)]",
            small ? "text-[15px]" : "text-base",
          )}
        >
          {title}
        </p>
        <p className={cn("truncate text-[color:var(--color-text-secondary)]", small ? "text-[13px]" : "text-sm")}>
          {meta}
        </p>
      </div>
    </div>
  );
}
