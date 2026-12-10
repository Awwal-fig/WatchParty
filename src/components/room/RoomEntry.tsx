"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import posterWall from "@/../public/home/now-showing-pill.png";
import { CantJoinModal, type CantJoinReason } from "@/components/modals/CantJoinModal";
import { EnterNameModal } from "@/components/modals/EnterNameModal";
import { RoomView } from "./RoomView";
import { useRoomDetails } from "./useRoomDetails";

/** The way in to /r/[code].
 *
 *  The room code modal shares a plain link to this page, so most people
 *  arrive here having never been through "Join with a code" — they are
 *  not in the room, and the server knows it. Before this stood here they
 *  were shown the lobby anyway: no film, nobody listed, a Ready button
 *  that did nothing, and no way on even once the host had started. The
 *  link, in other words, went nowhere.
 *
 *  So the page asks the one thing it is missing. Members fall straight
 *  through to the room. */
export function RoomEntry({ code }: { code: string }) {
  const router = useRouter();
  const [joined, setJoined] = useState(0);
  const room = useRoomDetails(code, joined);
  const [refused, setRefused] = useState<CantJoinReason>();

  // Still asking. Anything drawn now would be a guess at whose room this
  // is, so the page stays blank for the moment it takes.
  if (!room.loaded) return <Waiting />;

  // Let through: a member, or an answer we never got (see useRoomDetails
  // — a network blip must not lock someone out of their own room).
  if (!room.missing && room.you !== null) return <RoomView code={code} />;

  const reason: CantJoinReason | undefined = refused ?? (room.missing ? "gone" : undefined);

  return (
    <Waiting>
      {reason ? (
        <CantJoinModal
          open
          onOpenChange={() => router.push("/")}
          reason={reason}
          hostName={room.host}
          onBackHome={() => router.push("/")}
        />
      ) : (
        <EnterNameModal
          open
          onOpenChange={() => router.push("/")}
          code={code}
          roomName={room.name}
          hostName={room.host}
          onEntered={() => setJoined((n) => n + 1)}
          onRefused={setRefused}
        />
      )}
    </Waiting>
  );
}

/** The lobby's own backdrop, so the room doesn't flash a bare page
 *  before the question lands. */
function Waiting({ children }: { children?: React.ReactNode }) {
  return (
    <main className="relative min-h-viewport w-full overflow-hidden bg-bg">
      <Image src={posterWall} alt="" fill priority sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-black/[0.78]" />
      {children}
    </main>
  );
}
