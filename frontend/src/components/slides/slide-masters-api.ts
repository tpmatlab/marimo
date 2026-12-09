/* Copyright 2026 Marimo. All rights reserved. */

import { useCallback, useEffect, useState } from "react";
import { getRuntimeManager } from "@/core/runtime/config";
import { Logger } from "@/utils/Logger";
import type { SlideMaster } from "./slide-clipboard";

const PATH = "/api/tpmat/slide-masters/";

async function request(
  method: "GET" | "POST",
  body?: unknown,
): Promise<SlideMaster[]> {
  const runtime = getRuntimeManager();
  const response = await fetch(runtime.formatHttpURL({ path: PATH }), {
    method,
    headers: {
      ...runtime.headers(),
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Slide masters request failed (${response.status})`);
  }
  const data = (await response.json()) as { masters?: SlideMaster[] };
  return Array.isArray(data.masters) ? data.masters : [];
}

/**
 * Slide masters shared by every notebook, stored by the server in
 * `~/.config/marimo/slide-masters.json`.
 */
export function useSlideMasters(enabled: boolean) {
  const [masters, setMasters] = useState<SlideMaster[]>([]);

  const reload = useCallback(async () => {
    try {
      setMasters(await request("GET"));
    } catch (error) {
      Logger.warn("Could not load slide masters", error);
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      void reload();
    }
  }, [enabled, reload]);

  // Re-read before writing, so masters saved from another notebook survive.
  const update = async (change: (current: SlideMaster[]) => SlideMaster[]) => {
    const current = await request("GET");
    const next = change(current);
    setMasters(await request("POST", { masters: next }));
  };

  const addMaster = (master: SlideMaster) =>
    update((current) => [...current, master]);
  const deleteMaster = (id: string) =>
    update((current) => current.filter((m) => m.id !== id));

  return { masters, reload, addMaster, deleteMaster };
}
