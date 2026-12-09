/* Copyright 2026 Marimo. All rights reserved. */

import { type CSSProperties, useEffect, useRef, useState } from "react";
import useEvent from "react-use-event-hook";
import { MoveVerticalIcon, RotateCcwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CellId } from "@/core/cells/ids";
import type { RuntimeCell } from "@/core/cells/types";
import { cn } from "@/utils/cn";
import type {
  SlidePosition,
  SlidesLayout,
} from "../editor/renderers/slides-layout/types";
import type { ComposedSubslide } from "./compose-slides";
import { CellOutputBlock } from "./reveal-component";
import {
  ARRANGE_CANVAS,
  moveBy,
  positionStyle,
  type ResizeHandle,
  resizeBy,
  snap,
} from "./slide-arrange";

type Interaction = "move" | ResizeHandle;

interface ArrangeOverlayProps {
  subslide: ComposedSubslide<RuntimeCell> | undefined;
  layout: SlidesLayout;
  setLayout: (layout: SlidesLayout) => void;
  scale: number;
  contentStyle: CSSProperties;
  onClose: () => void;
}

/**
 * Arrange mode: shows every block of the current slide at once (fragments
 * included) so they can be dragged and resized on the slide canvas. Lives
 * outside the reveal.js deck, so reveal's navigation never sees the pointer.
 *
 * The first interaction on a slide "pins" all of its blocks at the place they
 * currently render, so moving one block doesn't reflow the others.
 */
export const ArrangeOverlay = ({
  subslide,
  layout,
  setLayout,
  scale,
  contentStyle,
  onClose,
}: ArrangeOverlayProps) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const boxRefs = useRef(new Map<CellId, HTMLDivElement>());
  const draftRef = useRef<Map<CellId, SlidePosition> | null>(null);
  const [draft, setDraft] = useState<Map<CellId, SlidePosition> | null>(null);
  const [selected, setSelected] = useState<CellId | null>(null);

  const blocks = subslide?.blocks ?? [];
  const blockIds = blocks.map((b) => b.cells[0].id);

  const positionOf = (id: CellId): SlidePosition | undefined =>
    draft?.get(id) ?? layout.cells.get(id)?.position;

  const commit = (positions: Map<CellId, SlidePosition | undefined>) => {
    const cells = new Map(layout.cells);
    for (const [id, position] of positions) {
      const { position: _old, ...rest } = cells.get(id) ?? {};
      cells.set(id, position ? { ...rest, position } : rest);
    }
    setLayout({ ...layout, cells });
  };

  /** Current place of every block, measuring the ones still in the flow. */
  const pinAll = (): Map<CellId, SlidePosition> => {
    const positions = new Map<CellId, SlidePosition>();
    const canvas = canvasRef.current?.getBoundingClientRect();
    for (const id of blockIds) {
      const existing = layout.cells.get(id)?.position;
      const el = boxRefs.current.get(id);
      if (existing) {
        positions.set(id, existing);
      } else if (el && canvas) {
        const r = el.getBoundingClientRect();
        positions.set(id, {
          x: snap((r.left - canvas.left) / scale),
          y: snap((r.top - canvas.top) / scale),
          w: snap(r.width / scale),
        });
      }
    }
    return positions;
  };

  const startInteraction = (
    id: CellId,
    kind: Interaction,
    event: React.PointerEvent,
  ) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    setSelected(id);

    const positions = pinAll();
    const start = positions.get(id);
    const el = boxRefs.current.get(id);
    if (!start || !el) {
      return;
    }
    const naturalHeight = el.getBoundingClientRect().height / scale;
    const origin = { x: event.clientX, y: event.clientY };
    draftRef.current = positions;
    setDraft(positions);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - origin.x) / scale;
      const dy = (ev.clientY - origin.y) / scale;
      const next =
        kind === "move"
          ? moveBy(start, dx, dy)
          : resizeBy(start, kind, dx, dy, naturalHeight);
      const updated = new Map(draftRef.current ?? positions).set(id, next);
      draftRef.current = updated;
      setDraft(updated);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (draftRef.current) {
        commit(draftRef.current);
      }
      draftRef.current = null;
      setDraft(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const resetSlide = () => {
    commit(new Map(blockIds.map((id) => [id, undefined])));
  };

  const autoHeight = (id: CellId) => {
    const pos = layout.cells.get(id)?.position;
    if (pos) {
      const { h: _h, ...rest } = pos;
      commit(new Map([[id, rest]]));
    }
  };

  const onKeyDown = useEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") {
      onClose();
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  const hasPositions = blockIds.some((id) => layout.cells.get(id)?.position);
  let fragmentCount = 0;

  const boxes = blocks.map((block, i) => {
    const id = block.cells[0].id;
    const position = positionOf(id);
    const label = block.isFragment ? `Fragment ${++fragmentCount}` : "Slide";
    return {
      id,
      positioned: position != null,
      node: (
        <div
          key={id}
          ref={(el) => {
            if (el) {
              boxRefs.current.set(id, el);
            } else {
              boxRefs.current.delete(id);
            }
          }}
          data-testid="slide-arrange-box"
          data-cell-id={id}
          className={cn(
            "group/box pointer-events-auto outline-dashed outline-1 outline-blue-400/70 cursor-move",
            selected === id && "outline-2 outline-blue-500 outline-solid",
          )}
          style={
            position
              ? { ...positionStyle(position), zIndex: i + 1 }
              : { position: "relative" }
          }
          onPointerDown={(e) => startInteraction(id, "move", e)}
        >
          <div className="pointer-events-none select-none">
            {block.cells.map((cell) => (
              <CellOutputBlock key={cell.id} cell={cell} />
            ))}
          </div>
          <span className="pointer-events-none absolute -top-px left-0 -translate-y-full rounded-t bg-blue-500 px-1.5 py-px text-[11px] leading-4 text-white">
            {label}
          </span>
          {position?.h != null && (
            <button
              type="button"
              title="Auto height"
              aria-label="Auto height"
              className="absolute right-1 top-1 rounded bg-blue-500 p-0.5 text-white opacity-80 hover:opacity-100"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => autoHeight(id)}
            >
              <MoveVerticalIcon className="h-3 w-3" />
            </button>
          )}
          <ResizeGrip
            handle="e"
            onPointerDown={(e) => startInteraction(id, "e", e)}
          />
          <ResizeGrip
            handle="s"
            onPointerDown={(e) => startInteraction(id, "s", e)}
          />
          <ResizeGrip
            handle="se"
            onPointerDown={(e) => startInteraction(id, "se", e)}
          />
        </div>
      ),
    };
  });

  return (
    <div
      className="absolute inset-0 z-[15] overflow-hidden rounded border bg-background"
      data-testid="slide-arrange-overlay"
      onPointerDown={() => setSelected(null)}
    >
      <div className="absolute bottom-2 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-md border bg-background/90 px-2 py-1 text-xs shadow-xs">
        <span className="font-medium">Arrange</span>
        <span className="text-muted-foreground">
          drag to move · edges to resize
        </span>
        <Button
          variant="ghost"
          size="xs"
          disabled={!hasPositions}
          onClick={resetSlide}
          onPointerDown={(e) => e.stopPropagation()}
          data-testid="slide-arrange-reset"
        >
          <RotateCcwIcon className="mr-1 h-3 w-3" />
          Reset slide
        </Button>
        <Button
          variant="outline"
          size="xs"
          onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}
          data-testid="slide-arrange-done"
        >
          Done
        </Button>
      </div>
      {subslide == null ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          Nothing to arrange on this slide.
        </div>
      ) : (
        <div
          ref={canvasRef}
          className="reveal mo-slides-theme prose-slides absolute left-1/2 top-1/2"
          style={{
            width: ARRANGE_CANVAS.width,
            height: ARRANGE_CANVAS.height,
            transform: `translate(-50%, -50%) scale(${scale})`,
            backgroundImage:
              "radial-gradient(circle, rgb(148 163 184 / 0.35) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div className="relative h-full w-full">
            <div className="flex w-full min-h-full">
              <div className="mo-slide-content" style={contentStyle}>
                {boxes.filter((b) => !b.positioned).map((b) => b.node)}
              </div>
            </div>
            {/* Only the boxes take the pointer, so blocks still in the flow
                underneath stay draggable. */}
            <div className="pointer-events-none absolute inset-0">
              {boxes.filter((b) => b.positioned).map((b) => b.node)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const GRIP_CLASS: Record<ResizeHandle, string> = {
  e: "right-0 top-0 h-full w-2 translate-x-1/2 cursor-ew-resize",
  s: "bottom-0 left-0 h-2 w-full translate-y-1/2 cursor-ns-resize",
  se: "bottom-0 right-0 h-3 w-3 translate-x-1/2 translate-y-1/2 cursor-nwse-resize rounded-sm bg-blue-500",
};

const ResizeGrip = ({
  handle,
  onPointerDown,
}: {
  handle: ResizeHandle;
  onPointerDown: (event: React.PointerEvent) => void;
}) => (
  <div
    data-testid={`slide-arrange-resize-${handle}`}
    className={cn("absolute z-10", GRIP_CLASS[handle])}
    onPointerDown={onPointerDown}
  />
);
