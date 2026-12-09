/* Copyright 2026 Marimo. All rights reserved. */
import { describe, expect, it } from "vitest";
import { slideTypeForSplit } from "../slide-split-context";

describe("slideTypeForSplit", () => {
  it("makes the split-off cell a fragment of the same slide", () => {
    expect(slideTypeForSplit(undefined)).toBe("fragment");
    expect(slideTypeForSplit("slide")).toBe("fragment");
    expect(slideTypeForSplit("sub-slide")).toBe("fragment");
    expect(slideTypeForSplit("fragment")).toBe("fragment");
  });

  it("keeps skipped cells skipped", () => {
    expect(slideTypeForSplit("skip")).toBe("skip");
  });
});
