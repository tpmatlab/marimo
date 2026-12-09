/* Copyright 2026 Marimo. All rights reserved. */
import { describe, expect, it } from "vitest";
import { moveBy, positionStyle, resizeBy, snap } from "../slide-arrange";

describe("slide arrange geometry", () => {
  it("snaps to the 10px grid", () => {
    expect(snap(14)).toBe(10);
    expect(snap(15)).toBe(20);
    expect(snap(-4)).toBe(-0);
  });

  it("moves and keeps the block on the canvas", () => {
    const pos = { x: 100, y: 100, w: 300 };
    expect(moveBy(pos, 33, -12)).toEqual({ x: 130, y: 90, w: 300 });
    expect(moveBy(pos, -500, -500)).toEqual({ x: 0, y: 0, w: 300 });
    expect(moveBy(pos, 5000, 5000)).toEqual({ x: 1200, y: 710, w: 80 });
  });

  it("narrows a full-width block pushed right and restores it when moved back", () => {
    const full = { x: 20, y: 100, w: 1240 };
    expect(moveBy(full, 600, 0)).toEqual({ x: 620, y: 100, w: 660 });
    expect(moveBy(full, -20, 0)).toEqual({ x: 0, y: 100, w: 1240 });
  });

  it("resizes width from the east edge without fixing a height", () => {
    const pos = { x: 100, y: 100, w: 300 };
    const next = resizeBy(pos, "e", 47, 999, 200);
    expect(next).toEqual({ x: 100, y: 100, w: 350 });
    expect(next.h).toBeUndefined();
  });

  it("the south edge seeds the height from the natural height", () => {
    const pos = { x: 100, y: 100, w: 300 };
    expect(resizeBy(pos, "s", 0, 30, 200)).toEqual({
      x: 100,
      y: 100,
      w: 300,
      h: 230,
    });
  });

  it("the corner changes both and respects minimum and canvas limits", () => {
    const pos = { x: 1000, y: 600, w: 200, h: 100 };
    expect(resizeBy(pos, "se", 500, 500, 0)).toEqual({
      x: 1000,
      y: 600,
      w: 280,
      h: 120,
    });
    expect(resizeBy(pos, "se", -500, -500, 0)).toEqual({
      x: 1000,
      y: 600,
      w: 80,
      h: 40,
    });
  });

  it("only clips content when an explicit height is set", () => {
    expect(positionStyle({ x: 1, y: 2, w: 3 }).overflow).toBeUndefined();
    expect(positionStyle({ x: 1, y: 2, w: 3, h: 4 }).overflow).toBe("hidden");
  });
});
