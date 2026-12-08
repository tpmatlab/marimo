/* Copyright 2026 Marimo. All rights reserved. */

// Adapted from the marimo-team/moku Graph Explainer (Apache-2.0).
import { useMediaQuery } from "@uidotdev/usehooks";
import { useLayoutEffect, useRef, useState } from "react";
import { useResizeObserver } from "@/hooks/useResizeObserver";
import { useHostNow } from "./clock";
import {
  type RunTiming,
  TimelineAnimation,
  type TimelineFrame,
} from "./animation";

export function useTimeline(run: RunTiming) {
  const hostNow = useHostNow();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [maxTicks, setMaxTicks] = useState(2);
  const [animation] = useState(() => new TimelineAnimation());
  const [frame, setFrame] = useState<TimelineFrame | null>(null);
  const axisRef = useRef<HTMLDivElement>(null);

  useResizeObserver({
    ref: axisRef,
    skip: frame === null,
    onResize: ({ width = 0 }) =>
      setMaxTicks(Math.max(2, Math.floor(width / 56))),
  });

  useLayoutEffect(() => {
    let cancelNextFrame: (() => void) | undefined;

    function draw() {
      const frame = animation.frameAt(run, {
        now: hostNow(),
        maxTicks,
        reducedMotion,
      });
      setFrame(frame);
      if (!frame.needsNextFrame) {
        return;
      }

      if (reducedMotion) {
        const timer = window.setTimeout(draw, 250);
        cancelNextFrame = () => window.clearTimeout(timer);
      } else {
        const frameId = requestAnimationFrame(draw);
        cancelNextFrame = () => cancelAnimationFrame(frameId);
      }
    }

    draw();
    return () => cancelNextFrame?.();
  }, [animation, run, maxTicks, reducedMotion, hostNow]);

  return { frame, axisRef };
}
