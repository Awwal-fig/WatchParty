import { ImageResponse } from "next/og";

/** The card that shows when someone pastes a WatchParty link.
 *
 *  Paddi dark mode: canvas, surface, brand and the text ramp, with the
 *  badge the hero carries. It is set in the renderer's built-in face
 *  rather than Bricolage Grotesque, because next/og needs the font as
 *  bytes at request time and shipping a display face for one image is
 *  not worth the weight.
 */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "WatchParty — everyone watches your film at the same time.";

const CANVAS = "#050608";
const BRAND = "#4a57f0";
const BRAND_SUBTLE = "#161842";
const BRAND_TEXT = "#96a6ff";
const TEXT = "#f6f7f9";
const TEXT_2 = "#c9ced9";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: CANVAS,
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: BRAND,
            }}
          />
          <div style={{ display: "flex", fontSize: 30, color: TEXT, letterSpacing: "-0.01em" }}>
            WatchParty
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              backgroundColor: BRAND_SUBTLE,
              color: BRAND_TEXT,
              fontSize: 22,
              padding: "8px 18px",
              borderRadius: 999,
              marginBottom: 26,
            }}
          >
            No uploads. No accounts.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 68,
              lineHeight: 1.1,
              color: TEXT,
              letterSpacing: "-0.03em",
              maxWidth: 1040,
            }}
          >
            Everyone watches your film at the same time.
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 26, color: TEXT_2, maxWidth: 900 }}>
          Play a film off your laptop and send six digits to your friends.
        </div>
      </div>
    ),
    size,
  );
}
