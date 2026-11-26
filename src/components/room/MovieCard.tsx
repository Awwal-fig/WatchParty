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
        "flex w-full items-center bg-white",
        small
          ? "gap-3 rounded-[14px] p-3"
          : "gap-4 rounded-2xl border border-[#e0e3ea] p-4",
      )}
    >
      <div
        className={cn(
          "shrink-0 overflow-hidden rounded-lg bg-[#e0e3ea]",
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
            "truncate font-semibold text-[#181c27]",
            small ? "text-[15px]" : "text-base",
          )}
        >
          {title}
        </p>
        <p className={cn("truncate text-[#525a6d]", small ? "text-[13px]" : "text-sm")}>
          {meta}
        </p>
      </div>
    </div>
  );
}
