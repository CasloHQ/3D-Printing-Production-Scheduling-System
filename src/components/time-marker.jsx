"use client";
import { useEffect, useRef, useState } from "react";

export function TimeMarker({ start, end }) {
  const [now, setNow] = useState(null);
  const marker = useRef(null);
  const today = now !== null && now >= start && now < end;
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!today) return;
    const viewport = marker.current.closest(".scroll");
    const track = marker.current.parentElement;
    const labelWidth = viewport.scrollWidth - track.clientWidth;
    viewport.scrollLeft =
      marker.current.offsetLeft - (viewport.clientWidth - labelWidth) / 2;
  }, [today, start]);
  if (!today) return null;
  return (
    <i
      ref={marker}
      className="now"
      style={{ left: (100 * (now - start)) / (end - start) + "%" }}
    />
  );
}
