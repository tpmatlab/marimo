/* Copyright 2026 Marimo. All rights reserved. */

import { useAtomValue } from "jotai";
import { useImperativeModal } from "@/components/modal/ImperativeModal";
import { useRunCells } from "@/components/editor/cell/useRunCells";
import { toast } from "@/components/ui/use-toast";
import { useCellActions } from "@/core/cells/actions";
import { maybeAddMarimoImport } from "@/core/cells/add-missing-import";
import type { CellId } from "@/core/cells/ids";
import { autoInstantiateAtom } from "@/core/config/config";
import type {
  SlideConfig,
  SlidesLayout,
} from "../editor/renderers/slides-layout/types";
import {
  emptyBlocks,
  parseSlide,
  type SlideBlockSnapshot,
  type SlideMaster,
  serializeSlide,
  slideGroupIds,
  snapshotSlide,
} from "./slide-clipboard";
import { useSlideMasters } from "./slide-masters-api";

/** Slide-level actions offered in the minimap's context menu. */
export interface SlideRowActions {
  copy: () => void;
  paste: () => void;
  saveAsMaster: () => void;
  masters: SlideMaster[];
  insertFromMaster: (master: SlideMaster, withContent: boolean) => void;
  deleteMaster: (master: SlideMaster) => void;
}

interface CellLike {
  id: CellId;
  code: string;
  config: { hide_code?: boolean };
}

/**
 * Copy/paste of whole slides (a slide with its fragments) through the system
 * clipboard, so it works across notebooks, and slide masters shared by all
 * notebooks (see `useSlideMasters`).
 */
export function useSlideClipboard({
  cells,
  layout,
  setLayout,
  enabled,
}: {
  cells: readonly CellLike[];
  layout: SlidesLayout;
  setLayout: (layout: SlidesLayout) => void;
  enabled: boolean;
}): ((cellId: CellId) => SlideRowActions) | undefined {
  const { createCell } = useCellActions();
  const runCells = useRunCells();
  const autoInstantiate = useAtomValue(autoInstantiateAtom);
  const { openPrompt, closeModal } = useImperativeModal();
  const { masters, addMaster, deleteMaster } = useSlideMasters(enabled);

  if (!enabled) {
    return undefined;
  }

  const cellIds = cells.map((c) => c.id);
  const getType = (id: CellId) => layout.cells.get(id)?.type;

  const snapshotOf = (cellId: CellId) =>
    snapshotSlide({
      ids: slideGroupIds({ cellIds, getType, cellId }),
      getCell: (id) => {
        const cell = cells.find((c) => c.id === id);
        return cell && { code: cell.code, hideCode: cell.config.hide_code };
      },
      getConfig: (id) => layout.cells.get(id),
    });

  /** Inserts a slide's blocks after the whole slide that holds `cellId`. */
  const insertBlocks = (cellId: CellId, blocks: SlideBlockSnapshot[]) => {
    if (blocks.length === 0) {
      return;
    }
    const group = slideGroupIds({ cellIds, getType, cellId });
    let previous = group.at(-1) ?? cellId;
    if (blocks.some((b) => b.code.includes("mo."))) {
      maybeAddMarimoImport({ autoInstantiate, createCell });
    }
    const configs = new Map<CellId, SlideConfig>();
    for (const block of blocks) {
      const id = createCell({
        after: previous,
        code: block.code,
        config: { hide_code: block.hideCode ?? false },
        focus: false,
      });
      if (id) {
        configs.set(id, { ...block.slide });
        previous = id;
      }
    }
    const next = new Map(layout.cells);
    for (const [id, config] of configs) {
      next.set(id, config);
    }
    setLayout({ ...layout, cells: next });
    const newIds = [...configs.keys()];
    // A cell without output is hidden from the deck, so run the new ones.
    requestAnimationFrame(() => {
      void runCells(newIds);
    });
  };

  return (cellId: CellId): SlideRowActions => ({
    masters,
    copy: async () => {
      const snapshot = snapshotOf(cellId);
      try {
        await navigator.clipboard.writeText(serializeSlide(snapshot));
        toast({
          title: "Slide copied",
          description: `${snapshot.cells.length} cell(s). Paste it from the minimap of any notebook.`,
        });
      } catch {
        toast({ title: "Could not copy the slide", variant: "danger" });
      }
    },
    paste: async () => {
      let text = "";
      try {
        text = await navigator.clipboard.readText();
      } catch {
        toast({
          title: "Could not read the clipboard",
          description: "Allow clipboard access for this page and try again.",
          variant: "danger",
        });
        return;
      }
      const snapshot = parseSlide(text);
      if (!snapshot) {
        toast({ title: "No copied slide in the clipboard" });
        return;
      }
      insertBlocks(cellId, snapshot.cells);
    },
    saveAsMaster: () => {
      openPrompt({
        title: "Save slide as master",
        description:
          "Saves this slide's structure, fragments, positions and content. Masters are shared by all your notebooks.",
        defaultValue: "",
        confirmText: "Save master",
        spellCheck: false,
        onConfirm: (name: string) => {
          const snapshot = snapshotOf(cellId);
          addMaster({
            id: crypto.randomUUID(),
            name: name.trim() || "Untitled master",
            createdAt: new Date().toISOString(),
            cells: snapshot.cells,
          })
            .then(() => {
              closeModal();
              toast({ title: `Master "${name.trim()}" saved` });
            })
            .catch(() => {
              toast({ title: "Could not save the master", variant: "danger" });
            });
        },
      });
    },
    insertFromMaster: (master, withContent) => {
      insertBlocks(
        cellId,
        withContent ? master.cells : emptyBlocks(master.cells),
      );
    },
    deleteMaster: (master) => {
      deleteMaster(master.id).catch(() => {
        toast({ title: "Could not delete the master", variant: "danger" });
      });
    },
  });
}
