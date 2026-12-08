/* Copyright 2026 Marimo. All rights reserved. */

import type {
  CellId,
  ExecutionId,
  ExecutionOutput,
  RunOutput,
  RunStateOutput,
} from "@marimo-team/client/protocol";
import { dequal } from "dequal";
import { atom } from "jotai";
import { selectAtom } from "jotai/utils";
import { useMemo } from "react";
import {
  completedAt,
  isWaitingForInput,
  type RetainedRun,
  startedAt,
} from "@/core/notebook/replica";
import { activeNotebookFrameAtom } from "@/core/session/active-notebook";
import { createKeyedAtomHook } from "@/core/state/create-keyed-atom-hook";
import { MAX_PREVIEW_LENGTH } from "./run-history";
import type { ExecutionSpan, RunTiming } from "./timeline/animation";
import { timestampMs } from "./timeline/clock";

const hostExecutionsAtom = atom((get) => {
  const frame = get(activeNotebookFrameAtom);
  return frame && get(frame.notebookAtom) ? get(frame.executionsAtom) : null;
});

export const useRunState = createKeyedAtomHook((run: RunOutput | null) =>
  atom((get) =>
    !run || run.state.status === "completed"
      ? run?.state
      : get(hostExecutionsAtom)?.runs.get(run.id)?.state,
  ),
);

type LiveStatus = "running" | "waiting";

function liveExecutionsAtom(members: RetainedRun["executions"]) {
  const running = [...members.values()].filter(
    ({ record }) =>
      record.cell_id !== null && record.state.status === "running",
  );
  if (running.length === 0) {
    return atom(new Map<ExecutionId, LiveStatus>());
  }
  return selectAtom(
    hostExecutionsAtom,
    (host) => {
      const statuses = new Map<ExecutionId, LiveStatus>();
      for (const { record } of running) {
        const execution = host?.executions.get(record.id);
        if (execution) {
          statuses.set(
            record.id,
            isWaitingForInput(execution) ? "waiting" : "running",
          );
        }
      }
      return statuses;
    },
    dequal,
  );
}

const useLiveExecutions = createKeyedAtomHook(liveExecutionsAtom);

export interface TraceRow {
  record: ExecutionOutput;
  cellId: CellId;
  codePreview: string;
  timestamp: number | null;
  isWaiting: boolean;
  causeCellId: CellId | null | undefined;
}

function executionOrder(row: TraceRow) {
  return row.record.state.status === "queued"
    ? Infinity
    : (row.timestamp ?? Infinity);
}

function getTimelineData(
  run: RetainedRun,
  state: RunStateOutput | undefined,
  live: ReadonlyMap<ExecutionId, LiveStatus>,
) {
  const rows: TraceRow[] = [];
  const spans = new Map<ExecutionId, ExecutionSpan>();
  let earliestStart = timestampMs(
    state && state.status !== "queued" ? state.started_at : null,
  );
  let latestEvent =
    state?.status === "completed" ? timestampMs(state.completed_at) : null;

  for (const { record, source } of run.executions.values()) {
    if (record.cell_id === null) {
      continue;
    }
    const started = timestampMs(startedAt(record));
    const finished = timestampMs(completedAt(record));
    const liveStatus = live.get(record.id);
    const isRunning = state?.status !== "completed" && liveStatus !== undefined;

    if (started !== null) {
      earliestStart = Math.min(earliestStart ?? started, started);
      if (finished !== null || isRunning) {
        spans.set(record.id, { startedAt: started, finishedAt: finished });
      }
    }
    const lastEvent = finished ?? started;
    if (lastEvent !== null) {
      latestEvent = Math.max(latestEvent ?? lastEvent, lastEvent);
    }

    const cause = record.caused_by_id;
    rows.push({
      record,
      cellId: record.cell_id,
      codePreview: source?.slice(0, MAX_PREVIEW_LENGTH) ?? "",
      timestamp: started ?? finished ?? timestampMs(record.created_at),
      isWaiting: liveStatus === "waiting",
      causeCellId:
        cause === null ? undefined : run.executions.get(cause)?.record.cell_id,
    });
  }
  // Planning order can differ from execution order. Ties keep their stream order.
  rows.sort((a, b) => executionOrder(a) - executionOrder(b));
  const hasLiveRun = state ? state.status !== "completed" : live.size > 0;
  const started =
    earliestStart ?? timestampMs(run.createdAt) ?? latestEvent ?? 0;
  const timing: RunTiming = {
    startedAt: started,
    latestEventAt: Math.max(started, latestEvent ?? started),
    isLive: earliestStart !== null && hasLiveRun,
    spans,
  };
  return { rows, timing };
}

export function useRunTrace(
  run: RetainedRun,
  state: RunStateOutput | undefined,
) {
  const live = useLiveExecutions(run.executions);
  return useMemo(() => getTimelineData(run, state, live), [run, state, live]);
}
