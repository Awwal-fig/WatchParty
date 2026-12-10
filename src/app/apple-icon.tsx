import { ImageResponse } from "next/og";

/** The home-screen icon on an iPhone or iPad.
 *
 *  iOS does not round or pad what it is given — it masks the square
 *  itself — so this is the same mark as `icon.tsx` at the size Apple
 *  asks for, with the play shape kept well inside the corners that the
 *  mask will cut away. */

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: "linear-gradient(135deg, #5b3df5, #d6336c)",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 180 180">
          <path d="M70 54v72l60-36-60-36Z" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
