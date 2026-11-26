import Image from "next/image";
import pill from "@/../public/home/now-showing-pill.png";
import { cn } from "@/lib/cn";

/** The "Now showing" poster pill inside the headline
 *  (Figma 43:818 desktop, 46:865 mobile). */
export function NowShowingPill({
  size = "desktop",
  className,
}: {
  size?: "desktop" | "mobile";
  className?: string;
}) {
  const desktop = size === "desktop";

  return (
    <span
      aria-hidden
      className={cn(
        "relative block shrink-0 overflow-hidden border-solid border-white",
        desktop
          ? "h-[99px] w-[248px] rounded-[48px] border-[3px] shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
          : "h-[44px] w-[110.222px] rounded-[21.333px] border-[1.333px] shadow-[0_3.556px_10.667px_rgba(0,0,0,0.5)]",
        className,
      )}
    >
      <Image
        src={pill}
        alt=""
        fill
        sizes={desktop ? "248px" : "111px"}
        className={cn("object-cover", desktop ? "rounded-[48px]" : "rounded-[21.333px]")}
      />
      <span
        className={cn(
          "absolute overflow-hidden bg-white/92",
          desktop
            ? "left-[101px] top-[27px] h-[40px] w-[40px] rounded-[20px] shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
            : "left-[44.89px] top-[12px] h-[17.778px] w-[17.778px] rounded-[8.889px] shadow-[0_1.778px_5.333px_rgba(0,0,0,0.35)]",
        )}
      >
        <Image
          src={desktop ? "/home/play-badge.svg" : "/home/play-badge-sm.svg"}
          alt=""
          width={desktop ? 16 : 7.111}
          height={desktop ? 16 : 7.111}
          className={cn(
            "absolute",
            desktop ? "left-[13px] top-[12px]" : "left-[5.78px] top-[5.33px]",
          )}
        />
      </span>
    </span>
  );
}
