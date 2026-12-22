"use client";

import { Home } from "@/components/home/Home";
import { HomeModals, useHomeModals } from "@/components/home/HomeModals";

export default function HomePage() {
  const { view, go, close } = useHomeModals();

  return (
    <>
      <Home
        onCreate={() => go({ kind: "create" })}
        onJoin={() => go({ kind: "join" })}
      />
      <HomeModals view={view} go={go} close={close} />
    </>
  );
}
