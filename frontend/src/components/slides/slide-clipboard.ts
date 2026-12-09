/* Copyright 2026 Marimo. All rights reserved. */

import type { CellId } from "@/core/cells/ids";
import type {
  SlideConfig,
  SlideType,
} from "../editor/renderers/slides-layout/types";

/**
 * A slide is a run of cells: the cell that starts it (type "slide", or no
 * type) followed by its fragments and sub-slides, up to the next slide.
 * Skipped cells inside that run are left out: they are usually helper code,
 * and copying their definitions would clash with the originals.
 */
export function slideGroupIds({
  cellIds,
  getType,
  cellId,
}: {
  cellIds: readonly CellId[];
  getType: (id: CellId) => SlideType | undefined;
  cellId: CellId;
}): CellId[] {
  const index = cellIds.indexOf(cellId);
  if (index === -1) {
    return [];
  }
  const isStart = (id: CellId) => (getType(id) ?? "slide") === "slide";
  let start = index;
  while (start > 0 && !isStart(cellIds[start])) {
    start--;
  }
  const group: CellId[] = [];
  for (let i = start; i < cellIds.length; i++) {
    const id = cellIds[i];
    if (i > start && isStart(id)) {
      break;
    }
    if (getType(id) !== "skip") {
      group.push(id);
    }
  }
  return group;
}

/** Role of a cell in the minimap, used to draw slide groups. */
export type SlideGroupRole = "start" | "member" | "skip";

export function slideGroupRoles({
  cellIds,
  getType,
}: {
  cellIds: readonly CellId[];
  getType: (id: CellId) => SlideType | undefined;
}): Map<CellId, SlideGroupRole> {
  const roles = new Map<CellId, SlideGroupRole>();
  for (const id of cellIds) {
    const type = getType(id) ?? "slide";
    roles.set(
      id,
      type === "slide" ? "start" : type === "skip" ? "skip" : "member",
    );
  }
  return roles;
}

/**
 * For each slide start, the cells after it up to the next slide (fragments,
 * sub-slides and skipped cells in between), and the reverse mapping.
 */
export function slideGroupMembers({
  cellIds,
  getType,
}: {
  cellIds: readonly CellId[];
  getType: (id: CellId) => SlideType | undefined;
}): {
  membersOf: Map<CellId, CellId[]>;
  parentOf: Map<CellId, CellId>;
} {
  const membersOf = new Map<CellId, CellId[]>();
  const parentOf = new Map<CellId, CellId>();
  let current: CellId | null = null;
  for (const id of cellIds) {
    if ((getType(id) ?? "slide") === "slide") {
      current = id;
      continue;
    }
    if (current != null) {
      parentOf.set(id, current);
      const members = membersOf.get(current) ?? [];
      members.push(id);
      membersOf.set(current, members);
    }
  }
  // Only groups with a real fragment/sub-slide collapse; trailing skipped
  // helper cells alone don't make a group.
  for (const [start, members] of membersOf) {
    if (members.every((m) => getType(m) === "skip")) {
      membersOf.delete(start);
      for (const m of members) {
        parentOf.delete(m);
      }
    }
  }
  return { membersOf, parentOf };
}

export interface SlideBlockSnapshot {
  code: string;
  hideCode?: boolean;
  slide: SlideConfig;
}

export interface SlideSnapshot {
  kind: "marimo-slide";
  version: 1;
  cells: SlideBlockSnapshot[];
}

export interface SlideMaster {
  id: string;
  name: string;
  createdAt: string;
  cells: SlideBlockSnapshot[];
}

export function snapshotSlide({
  ids,
  getCell,
  getConfig,
}: {
  ids: readonly CellId[];
  getCell: (id: CellId) => { code: string; hideCode?: boolean } | undefined;
  getConfig: (id: CellId) => SlideConfig | undefined;
}): SlideSnapshot {
  const cells: SlideBlockSnapshot[] = [];
  for (const id of ids) {
    const cell = getCell(id);
    if (!cell) {
      continue;
    }
    cells.push({
      code: cell.code,
      hideCode: cell.hideCode,
      slide: { ...getConfig(id) },
    });
  }
  return { kind: "marimo-slide", version: 1, cells };
}

const CLIPBOARD_PREFIX = "marimo-slide:";

export function serializeSlide(snapshot: SlideSnapshot): string {
  return CLIPBOARD_PREFIX + JSON.stringify(snapshot);
}

export function parseSlide(text: string): SlideSnapshot | null {
  if (!text.startsWith(CLIPBOARD_PREFIX)) {
    return null;
  }
  try {
    const data = JSON.parse(
      text.slice(CLIPBOARD_PREFIX.length),
    ) as Partial<SlideSnapshot> | null;
    if (
      data?.kind === "marimo-slide" &&
      Array.isArray(data.cells) &&
      data.cells.every(
        (c: unknown) =>
          typeof (c as SlideBlockSnapshot)?.code === "string" &&
          typeof (c as SlideBlockSnapshot)?.slide === "object",
      )
    ) {
      return data as SlideSnapshot;
    }
  } catch {
    // not ours
  }
  return null;
}

/**
 * The same slide structure (types, positions) with placeholder markdown in
 * place of each block's content, for "new slide from master (empty)".
 */
export function emptyBlocks(
  cells: readonly SlideBlockSnapshot[],
): SlideBlockSnapshot[] {
  let fragment = 0;
  return cells.map((cell, i) => {
    const type = cell.slide.type ?? "slide";
    const label =
      i === 0
        ? "# Título"
        : type === "fragment"
          ? `*Fragment ${++fragment}*`
          : `*${type}*`;
    const { speakerNotes: _notes, ...slide } = cell.slide;
    return {
      code: `mo.md(r"""\n${label}\n""")`,
      hideCode: true,
      slide,
    };
  });
}
