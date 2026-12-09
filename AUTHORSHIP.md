# Authorship & Code Provenance — TPMaT slides fork

This file documents the origin and validation status of the code that the
`tpmat-slides` branch adds to [marimo](https://github.com/marimo-team/marimo).
It follows the
**[AUTHORSHIP protocol](https://github.com/MuriloHMoreira/generative_based_repo_template/tree/main)**,
a lightweight framework for transparent disclosure of AI-assisted development
and human review coverage.

**Protocol version:** 1.1

**Scope:** only the files listed below. Everything else in this repository is
upstream marimo, written and reviewed by the marimo team and its contributors,
and is outside this disclosure.

---

## Status Tags

Two independent axes describe each file: **origin** and **validation level**,
combined as `[ORIGIN.LEVEL]`.

| Origin | Meaning |
|---|---|
| `[AI]` | Generated entirely by AI, no human edits |
| `[AI+]` | AI-generated with human edits |
| `[HU]` | Written by human (AI used only as reference/consultation) |
| `[HU+]` | Written by human, later AI-refactored or AI-edited |

| Level | Meaning |
|---|---|
| `[R0]` | **Raw** — not reviewed by a human |
| `[R1]` | **Read** — a human read and understood the code |
| `[R2]` | **Tested** — functionally tested by a human |
| `[R3]` | **Validated** — reviewed, tested, and documented |

A file that changes an upstream marimo file is tagged by the origin of the
**change**, not of the whole file.

---

## Files changed by this fork

| File | Tag | Notes |
|---|---|---|
| `frontend/src/components/slides/arrange-overlay.tsx` | `[AI.R0]` | Arrange mode UI (new) |
| `frontend/src/components/slides/slide-arrange.ts` | `[AI.R0]` | Arrange geometry (new) |
| `frontend/src/components/slides/slide-clipboard.ts` | `[AI.R0]` | Slide groups, clipboard and master formats (new) |
| `frontend/src/components/slides/slide-masters-api.ts` | `[AI.R0]` | Masters client (new) |
| `frontend/src/components/slides/slide-split-context.ts` | `[AI.R0]` | Split → fragment (new) |
| `frontend/src/components/slides/use-slide-clipboard.tsx` | `[AI.R0]` | Copy/paste and masters actions (new) |
| `frontend/src/components/slides/__tests__/slide-arrange.test.ts` | `[AI.R0]` | Tests (new) |
| `frontend/src/components/slides/__tests__/slide-clipboard.test.ts` | `[AI.R0]` | Tests (new) |
| `frontend/src/components/slides/__tests__/slide-split-context.test.ts` | `[AI.R0]` | Tests (new) |
| `frontend/src/components/slides/minimap.tsx` | `[AI.R0]` | Change: markdown insert, slide actions menu, groups |
| `frontend/src/components/slides/reveal-component.tsx` | `[AI.R0]` | Change: positioned blocks, Arrange toggle, split hook |
| `frontend/src/components/slides/slide-cell-view.tsx` | `[AI.R0]` | Change: split hook |
| `frontend/src/components/slides/__tests__/minimap-actions.test.tsx` | `[AI.R0]` | Change: tests for new menu items |
| `frontend/src/components/editor/cell/code/cell-editor.tsx` | `[AI.R0]` | Change: `onSplitCell` |
| `frontend/src/components/editor/cell/useSplitCell.tsx` | `[AI.R0]` | Change: split with a given editor view |
| `frontend/src/components/editor/renderers/slides-layout/slides-layout.tsx` | `[AI.R0]` | Change: stay in place on delete, slide actions |
| `frontend/src/components/editor/renderers/slides-layout/types.ts` | `[AI.R0]` | Change: `position` field |
| `frontend/src/core/cells/actions.ts` | `[AI.R0]` | Change: split with a given editor view |
| `frontend/src/core/codemirror/cells/extensions.ts` | `[AI.R0]` | Change: pass editor view to split |
| `marimo/_server/api/endpoints/slide_masters.py` | `[AI.R0]` | Masters endpoint (new) |
| `marimo/_server/api/router.py` | `[AI.R0]` | Change: register masters endpoint |
| `marimo/_version.py` | `[AI.R0]` | Change: strip local version tag |
| `.github/workflows/tpmat-wheel.yml` | `[AI.R0]` | Wheel build workflow (new) |
| `.github/README.md`, `AUTHORSHIP.md` | `[AI.R0]` | Documentation (new) |

All files start at `R0`. The code passed the frontend type check and unit tests
and was exercised end to end in a headless browser during development, but none
of that counts as human review under this protocol. Tags are promoted only by
the person who reviewed or tested the code, in their own commit.

---

## AI Tools & Workflow

| Field | Description |
|-------|-------------|
| **Tools** | Claude (Anthropic), through claude.ai with a code-execution sandbox |
| **Usage phase** | Design, implementation, tests, build and packaging of every change on this branch |
| **Usage type** | Code generation from feature requests; root-cause analysis of two upstream bugs; headless-browser testing |
| **Prompts** | Conversational, in Portuguese, describing the desired behavior while preparing lectures |
| **Intent** | Shape marimo's slides into a lecture-authoring tool without the TPMaT team maintaining a frontend codebase by hand |

---

## Authorship Philosophy

AI is used here as a **tool**, not a replacement for understanding. AI-generated
code is a **first draft**. `[R0]` code has simply not been reviewed yet; it is
intellectual debt to be paid down. The TPMaT group takes full intellectual and
functional responsibility for the code on this branch, regardless of origin.

See the [full protocol](https://github.com/MuriloHMoreira/generative_based_repo_template/blob/main/AUTHORSHIP.md)
for the validation criteria, the educational rationale, and the protocol's
position on the broader criticisms of AI tools.
