"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import posterWall from "@/../public/home/now-showing-pill.png";
import { AlreadyOpenModal } from "@/components/modals/AlreadyOpenModal";
import { CantJoinModal, type CantJoinReason } from "@/components/modals/CantJoinModal";
import { EnterNameModal } from "@/components/modals/EnterNameModal";
import { useOneTab } from "@/lib/livekit/useOneTab";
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
  // A member may still not get the room: only one tab of this browser
  // can hold it, because both would arrive as the same participant and
  // the second would disconnect the first.
  const member = Boolean(room.loaded) && !room.missing && room.you !== null;
  const { claim, yielded, takeOver } = useOneTab(code, member);

  // Still asking. Anything drawn now would be a guess at whose room this
  // is, so the page stays blank for the moment it takes.
  if (!room.loaded) return <Waiting />;

  // Let through: a member, or an answer we never got (see useRoomDetails
  // — a network blip must not lock someone out of their own room).
  if (member) {
    if (claim === "held") return <RoomView code={code} />;

    return (
      <Waiting>
        <AlreadyOpenModal
          open
          onOpenChange={() => router.push("/")}
          handedOver={yielded}
          busy={claim === "pending"}
          onWatchHere={() => void takeOver()}
          onBackHome={() => router.push("/")}
        />
      </Waiting>
    );
  }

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
