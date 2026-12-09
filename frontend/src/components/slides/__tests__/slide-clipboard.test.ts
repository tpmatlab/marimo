/* Copyright 2026 Marimo. All rights reserved. */
import { describe, expect, it } from "vitest";
import type { CellId } from "@/core/cells/ids";
import type { SlideType } from "../../editor/renderers/slides-layout/types";
import {
  emptyBlocks,
  parseSlide,
  serializeSlide,
  slideGroupIds,
  slideGroupMembers,
  slideGroupRoles,
  snapshotSlide,
} from "../slide-clipboard";

const ids = ["imp", "s1", "f1", "help", "f2", "s2", "f3"] as CellId[];
const types: Record<string, SlideType | undefined> = {
  imp: "skip",
  s1: undefined, // no type = slide
  f1: "fragment",
  help: "skip",
  f2: "fragment",
  s2: "slide",
  f3: "fragment",
};
const getType = (id: CellId) => types[id];

describe("slideGroupIds", () => {
  it("collects a slide and its fragments, without skipped cells", () => {
    expect(
      slideGroupIds({ cellIds: ids, getType, cellId: "s1" as CellId }),
    ).toEqual(["s1", "f1", "f2"]);
  });

  it("finds the slide from one of its fragments", () => {
    expect(
      slideGroupIds({ cellIds: ids, getType, cellId: "f2" as CellId }),
    ).toEqual(["s1", "f1", "f2"]);
    expect(
      slideGroupIds({ cellIds: ids, getType, cellId: "f3" as CellId }),
    ).toEqual(["s2", "f3"]);
  });

  it("returns nothing for an unknown cell", () => {
    expect(
      slideGroupIds({ cellIds: ids, getType, cellId: "zz" as CellId }),
    ).toEqual([]);
  });
});

describe("slideGroupRoles", () => {
  it("marks starts, members and skipped cells", () => {
    const roles = slideGroupRoles({ cellIds: ids, getType });
    expect(roles.get("s1" as CellId)).toBe("start");
    expect(roles.get("f1" as CellId)).toBe("member");
    expect(roles.get("help" as CellId)).toBe("skip");
    expect(roles.get("s2" as CellId)).toBe("start");
  });
});

describe("slide snapshots", () => {
  const snapshot = snapshotSlide({
    ids: ["s1", "f1"] as CellId[],
    getCell: (id) => ({ code: `code ${id}`, hideCode: true }),
    getConfig: (id) =>
      id === "f1"
        ? {
            type: "fragment",
            position: { x: 10, y: 20, w: 300 },
            speakerNotes: "n",
          }
        : undefined,
  });

  it("round-trips through the clipboard format", () => {
    expect(parseSlide(serializeSlide(snapshot))).toEqual(snapshot);
  });

  it("ignores text that is not a copied slide", () => {
    expect(parseSlide("hello")).toBeNull();
    expect(parseSlide("marimo-slide:{broken")).toBeNull();
    expect(parseSlide('marimo-slide:{"kind":"other","cells":[]}')).toBeNull();
  });

  it("empty blocks keep structure and positions but not content or notes", () => {
    const empty = emptyBlocks(snapshot.cells);
    expect(empty).toHaveLength(2);
    expect(empty[0].code).toContain("# Título");
    expect(empty[1].code).toContain("Fragment 1");
    expect(empty[1].slide).toEqual({
      type: "fragment",
      position: { x: 10, y: 20, w: 300 },
    });
    expect(empty.every((c) => c.hideCode)).toBe(true);
  });
});

describe("slideGroupMembers", () => {
  it("maps each slide to the cells under it, skipped helpers included", () => {
    const { membersOf, parentOf } = slideGroupMembers({
      cellIds: ids,
      getType,
    });
    expect(membersOf.get("s1" as CellId)).toEqual(["f1", "help", "f2"]);
    expect(membersOf.get("s2" as CellId)).toEqual(["f3"]);
    expect(parentOf.get("help" as CellId)).toBe("s1");
    // the leading skipped import has no slide above it
    expect(parentOf.has("imp" as CellId)).toBe(false);
  });

  it("a slide followed only by skipped cells is not a group", () => {
    const only = ["a", "x", "b"] as CellId[];
    const t: Record<string, SlideType | undefined> = {
      a: "slide",
      x: "skip",
      b: "slide",
    };
    const { membersOf, parentOf } = slideGroupMembers({
      cellIds: only,
      getType: (id) => t[id],
    });
    expect(membersOf.size).toBe(0);
    expect(parentOf.size).toBe(0);
  });
});
