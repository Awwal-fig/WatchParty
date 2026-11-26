import Image from "next/image";
import type { StaticImageData } from "next/image";
import { cn } from "@/lib/cn";

/** Backdrop stack from the Figma home frames: photo (overscanned by 20px so
 *  the blur never shows an edge), shade, ambient glow and vignette. */
export function SceneBackdrop({
  image,
  shade,
  blur,
  priority = false,
  className,
  glowClassName,
  active = true,
}: {
  image: StaticImageData;
  shade: string;
  blur?: string;
  priority?: boolean;
  className?: string;
  /** Position/size of the ambient glow ellipse, which differs per breakpoint. */
  glowClassName?: string;
  active?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ease-out",
        active ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      <div className="absolute -inset-5" style={{ filter: blur }}>
        <Image
          src={image}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 767px) 110vw, 110vw"
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0" style={{ backgroundImage: shade }} />
      <div
        className={cn("absolute", glowClassName)}
        style={{ backgroundImage: "var(--grad-ambient)" }}
      />
      <div
        className="absolute inset-0"
        style={{ backgroundImage: "var(--grad-vignette)" }}
      />
    </div>
  );
}
