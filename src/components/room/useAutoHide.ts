"use client";

import { useCallback, useEffect, useState } from "react";

/** Player controls fade after 3s of no mouse movement (screen 4.2). */
export function useAutoHide(afterMs = 3000) {
  const [visible, setVisible] = useState(true);

  const show = useCallback(() => setVisible(true), []);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), afterMs);
    return () => window.clearTimeout(timer);
  }, [visible, afterMs]);

  useEffect(() => {
    const wake = () => setVisible(true);
    window.addEventListener("mousemove", wake);
    window.addEventListener("touchstart", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  return { visible, show };
}
