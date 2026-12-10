import { Suspense } from "react";
import { RoomEntry } from "@/components/room/RoomEntry";

/** /r/[code] — the room. Join, name, lobby, player and every room state are
 *  views of this one route (build spec §9). Lobby and countdown are built;
 *  the player (4.2) comes next. */
export default function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-viewport bg-bg" />}>
      <Room params={params} />
    </Suspense>
  );
}

async function Room({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <RoomEntry code={code} />;
}
