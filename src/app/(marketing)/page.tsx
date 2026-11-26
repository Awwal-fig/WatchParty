"use client";

import { useState } from "react";
import { DesktopHome } from "@/components/home/DesktopHome";
import { HomeModals, useHomeModals } from "@/components/home/HomeModals";
import { MobileHome } from "@/components/home/MobileHome";

/** 1.0 Home. Desktop frames 43:812 / 43:851 / 43:890; mobile frame 46:840.
 *  The layout switches below 768px (build spec, section 10). */
export default function HomePage() {
  const [scene, setScene] = useState(0);
  const { view, go, close } = useHomeModals();

  const onCreate = () => go({ kind: "create" });
  const onJoin = () => go({ kind: "join" });

  return (
    <>
      <DesktopHome
        scene={scene}
        onSceneChange={setScene}
        onCreate={onCreate}
        onJoin={onJoin}
      />
      <MobileHome
        scene={scene}
        onSceneChange={setScene}
        onCreate={onCreate}
        onJoin={onJoin}
      />
      <HomeModals view={view} go={go} close={close} />
    </>
  );
}
