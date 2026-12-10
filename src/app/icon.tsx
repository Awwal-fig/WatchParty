import { ImageResponse } from "next/og";

/** The app's icon, drawn rather than stored.
 *
 *  There was no icon of any kind in the project — no favicon, nothing
 *  for a home screen. That matters more than it sounds: an iPhone asked
 *  to add a site to the home screen with no icon takes a screenshot of
 *  the page and uses that, which for a dark player means a near-black
 *  square.
 *
 *  Drawn with shapes and no text, so it needs no font to be shipped and
 *  stays legible at the size a phone actually renders it. */

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          // --grad-twilight, from the design tokens.
          backgroundImage: "linear-gradient(135deg, #5b3df5, #d6336c)",
        }}
      >
        <svg width="512" height="512" viewBox="0 0 512 512">
          <path d="M196 148v216l176-108-176-108Z" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
