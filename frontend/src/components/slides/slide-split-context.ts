/* Copyright 2026 Marimo. All rights reserved. */

import { createContext, useContext } from "react";
import type { CellId } from "@/core/cells/ids";
import type { SlideType } from "../editor/renderers/slides-layout/types";

/** Called after a cell edited in the slides view is split in two. */
export type OnSlideCellSplit = (cellId: CellId, newCellId: CellId) => void;

export const SlideCellSplitContext = createContext<
  OnSlideCellSplit | undefined
>(undefined);

export function useOnSlideCellSplit(): OnSlideCellSplit | undefined {
  return useContext(SlideCellSplitContext);
}

/**
 * Slide type for the cell split off from a cell of type `parent`: the second
 * half continues the same slide as a fragment, unless the parent is skipped.
 */
export function slideTypeForSplit(parent: SlideType | undefined): SlideType {
  return parent === "skip" ? "skip" : "fragment";
}
