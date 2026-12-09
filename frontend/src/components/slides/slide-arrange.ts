/* Copyright 2026 Marimo. All rights reserved. */

import type { CSSProperties } from "react";
import type { SlidePosition } from "../editor/renderers/slides-layout/types";

/** Canvas size every slide is laid out on (scaled to fit by reveal.js). */
export const ARRANGE_CANVAS = { width: 1280, height: 720 } as const;
/** Grid step, in canvas pixels, that moves and resizes snap to. */
export const ARRANGE_SNAP = 10;
export const ARRANGE_MIN_WIDTH = 80;
export const ARRANGE_MIN_HEIGHT = 40;

export type ResizeHandle = "e" | "s" | "se";

export function snap(value: number, step: number = ARRANGE_SNAP): number {
  return Math.round(value / step) * step;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Moves a block by (dx, dy) canvas pixels, snapped and kept on the canvas.
 * Pushing a block against the right edge narrows it to fit (blocks pinned from
 * the flow start full width), and dragging back restores the width.
 */
export function moveBy(
  pos: SlidePosition,
  dx: number,
  dy: number,
): SlidePosition {
  const x = clamp(
    snap(pos.x + dx),
    0,
    ARRANGE_CANVAS.width - ARRANGE_MIN_WIDTH,
  );
  return {
    ...pos,
    x,
    y: clamp(snap(pos.y + dy), 0, ARRANGE_CANVAS.height - ARRANGE_SNAP),
    w: Math.min(pos.w, ARRANGE_CANVAS.width - x),
  };
}

/**
 * Resizes a block from one of its handles. The east edge changes the width;
 * the south edge (and the corner) fix an explicit height, which `naturalHeight`
 * seeds when the block had none yet.
 */
export function resizeBy(
  pos: SlidePosition,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  naturalHeight: number,
): SlidePosition {
  const next = { ...pos };
  if (handle === "e" || handle === "se") {
    next.w = clamp(
      snap(pos.w + dx),
      ARRANGE_MIN_WIDTH,
      ARRANGE_CANVAS.width - pos.x,
    );
  }
  if (handle === "s" || handle === "se") {
    const base = pos.h ?? naturalHeight;
    next.h = clamp(
      snap(base + dy),
      ARRANGE_MIN_HEIGHT,
      ARRANGE_CANVAS.height - pos.y,
    );
  }
  return next;
}

/** Inline style that places a block on the slide canvas. */
export function positionStyle(pos: SlidePosition): CSSProperties {
  return {
    position: "absolute",
    left: pos.x,
    top: pos.y,
    width: pos.w,
    height: pos.h,
    overflow: pos.h == null ? undefined : "hidden",
  };
}
