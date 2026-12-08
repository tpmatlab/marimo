/* Copyright 2026 Marimo. All rights reserved. */

import type { Attachment } from "@marimo-team/client/protocol";
import { atom, type createStore } from "jotai/vanilla";

/** Estimate host time even when the browser's wall clock is wrong. */
export function createHostClock(store: ReturnType<typeof createStore>) {
  const originAtom = atom<number | null>(null);
  let hasLiveTimestamp = false;

  function setHostTime(hostTimeMs: number) {
    store.set(originAtom, hostTimeMs - performance.now());
  }

  function onReady(attachments: readonly Attachment[]) {
    hasLiveTimestamp = false;

    // Opening the stream creates an attachment, including when joining a run in progress.
    let newest = -Infinity;
    for (const attachment of attachments) {
      newest = Math.max(newest, Date.parse(attachment.created_at));
    }
    if (Number.isFinite(newest)) {
      setHostTime(newest);
    }
  }

  function onLiveEvent(time: string | undefined) {
    // After the first publication, trust the browser's elapsed time. Delivery delays vary.
    if (!hasLiveTimestamp && time !== undefined) {
      setHostTime(Date.parse(time));
      hasLiveTimestamp = true;
    }
  }

  function reset() {
    hasLiveTimestamp = false;
    store.set(originAtom, null);
  }

  return { originAtom, onReady, onLiveEvent, reset };
}
