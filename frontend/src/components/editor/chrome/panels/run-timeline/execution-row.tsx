/* Copyright 2026 Marimo. All rights reserved. */

import type {
  CellId,
  ExecutionSkippedOutcomeOutput,
} from "@marimo-team/client/protocol";
import { Ban, Circle, CircleStop, CircleX, LoaderCircle } from "lucide-react";
import { memo, useMemo } from "react";
import { formatLogTimestamp } from "@/core/cells/logs";
import { formatElapsedTime } from "@/utils/time";
import { TraceCellLink } from "./trace-cell-link";
import type { BarLayout } from "./timeline/animation";
import type { TraceRow } from "./use-run-trace";

const states = {
  queued: { label: "Queued", Icon: Circle },
  running: { label: "Running", Icon: LoaderCircle },
  waiting: { label: "Waiting for input", Icon: LoaderCircle },
  succeeded: { label: "Succeeded", Icon: Circle },
  failed: { label: "Failed", Icon: CircleX },
  skipped: { label: "Skipped", Icon: Ban },
  cancelled: { label: "Cancelled", Icon: CircleStop },
};

export const ExecutionRow = memo(function ExecutionRow({
  record,
  cellId,
  timestamp,
  codePreview,
  isWaiting,
  causeCellId,
  bar,
}: TraceRow & { bar: BarLayout | undefined }) {
  const { state, caused_by_id: causeId } = record;
  const status =
    state.status === "completed"
      ? state.outcome
      : ({ kind: isWaiting ? "waiting" : state.status } as const);
  const { label, Icon } = states[status.kind];

  const message =
    status.kind === "failed"
      ? status.error.message
      : status.kind === "skipped"
        ? status.message
        : undefined;
  const description = message ? `${label} · ${message}` : label;
  const codeLine = codePreview.trimStart().split("\n", 1)[0].trimEnd();
  const time = useMemo(
    () =>
      timestamp === null ? undefined : formatLogTimestamp(timestamp / 1000),
    [timestamp],
  );
  return (
    <li
      className="trace-row"
      data-status={status.kind}
      title={`Execution ${record.id}`}
    >
      <span className="trace-node" title={description}>
        <Icon
          size={12}
          aria-hidden="true"
          className={bar?.isRunning ? "motion-safe:animate-spin" : undefined}
        />
      </span>
      <span className="trace-cell truncate" title={codePreview}>
        <TraceCellLink
          cellId={cellId}
          className="max-w-full truncate align-middle"
        />
        {codeLine && (
          <code className="trace-code truncate font-mono">{codeLine}</code>
        )}
      </span>
      <span className="trace-track" title={message || time}>
        {status.kind === "skipped" ? (
          <SkipReason cellId={cellId} outcome={status} />
        ) : (
          bar && (
            <span
              className="trace-fill"
              aria-hidden="true"
              data-open={bar.isRunning}
              style={{
                left: `calc(100% * ${bar.offsetMs} / var(--trace-extent))`,
                width: `calc(100% * ${bar.widthMs} / var(--trace-extent))`,
              }}
            />
          )
        )}
      </span>
      <span className="trace-detail" title={description}>
        <span
          className={
            status.kind === "succeeded" && bar ? "sr-only" : "trace-status"
          }
        >
          {label}
        </span>
        {bar && (
          <span className="trace-elapsed">
            {formatElapsedTime(bar.elapsedMs)}
          </span>
        )}
      </span>
      {causeId !== null && (
        <span
          className="trace-cause truncate"
          title={`Caused by execution ${causeId}`}
        >
          Caused by{" "}
          {causeCellId === null ? (
            "scratch code"
          ) : causeCellId === undefined ? (
            `execution ${causeId}`
          ) : (
            <TraceCellLink cellId={causeCellId} />
          )}
        </span>
      )}
    </li>
  );
});

function SkipReason({
  cellId,
  outcome,
}: {
  cellId: CellId;
  outcome: ExecutionSkippedOutcomeOutput;
}) {
  const upstream = outcome.related.find((cell) => cell.cell_id !== cellId);
  const reason =
    outcome.reason === "upstream-failed"
      ? "Upstream failure"
      : outcome.reason === "upstream-stopped"
        ? "Intentional stop"
        : null;
  return (
    <span className="trace-skip-reason">
      {reason && upstream ? (
        <>
          {upstream.message || reason} in{" "}
          <TraceCellLink cellId={upstream.cell_id} />
        </>
      ) : (
        outcome.message || reason
      )}
    </span>
  );
}
