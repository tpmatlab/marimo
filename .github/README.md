# marimo — TPMaT slides fork

A fork of [marimo](https://github.com/marimo-team/marimo) maintained by the
[TPMaT group](https://github.com/tpmatlab) (Transport Phenomena in Materials
Team, DEMa/UFSCar), with extensions to marimo's **slides layout** for writing and
presenting lectures.

The changes live on the `tpmat-slides` branch, on top of a marimo release
(currently **0.26.1**). Builds carry a local version tag, `0.26.1+tpmat.N`, so
they never get mixed up with an official release.

> [!NOTE]
> The code added by this fork was written by an AI assistant and has not been
> reviewed yet. See [AUTHORSHIP.md](../AUTHORSHIP.md) for what that means and
> how files are tagged.

## What it adds

All features live in the slides layout (app preview → **Slides**).

| Feature | How to use it |
|---|---|
| **Split cell in the slide editor** | `Mod-Shift-'` in a slide's code editor (`C`). The split-off half becomes a fragment of the same slide, and both halves run. |
| **Stay in place on delete** | Deleting the current slide keeps the deck and minimap near where you were, instead of jumping to the first slide. |
| **Markdown cells from the minimap** | Hover between two slides and press **M**, or right-click → *Add Markdown cell*. |
| **Arrange mode** | Hover the slide → move button (✥). Drag blocks to move them; drag the right edge, bottom edge or corner to resize. Heights stay automatic unless you set one. *Reset slide* returns to the automatic column. |
| **Copy/paste slides** | Right-click a slide in the minimap → *Copy slide* / *Paste slide after*. The slide travels with its fragments, positions and notes, through the system clipboard, so it can be pasted into another notebook. |
| **Slide masters** | Right-click → *Save slide as master…*, then *New slide from master* → *Empty layout* or *With content*. Masters are shared by all notebooks and stored in `~/.config/marimo/slide-masters.json` (override with `MARIMO_SLIDE_MASTERS_FILE`). |
| **Slide groups in the minimap** | Fragments and sub-slides are indented under their slide. Slides with fragments can be collapsed (› +N); a collapsed slide is dragged together with its fragments. Right-click → *Collapse all* / *Expand all*. |

### Compatibility with upstream marimo

Slide positions are stored as an extra `position` field in
`layouts/<notebook>.slides.json`. Upstream marimo ignores that field (slides
show as a normal column) but keeps it when it saves the layout, so a notebook
can be opened with either version without losing anything.

## Install

Install the wheel in its **own environment**, so your regular marimo is not
touched. Download `marimo-…+tpmat.N-py3-none-any.whl` from the
[Releases page](https://github.com/tpmatlab/marimo/releases), then:

```bash
conda create -n marimo-tpmat python=3.12 -y
conda activate marimo-tpmat
pip install ~/Downloads/marimo-0.26.1+tpmat.N-py3-none-any.whl
pip install numpy matplotlib   # plus whatever your notebooks import
marimo edit lecture.py
```

`pip show marimo` reports the `+tpmat.N` version; `marimo --version` and the
`__generated_with` header of saved notebooks keep the upstream version.

## Releasing a build

Pushing a tag named `tpmat-N` builds the wheel and attaches it to a GitHub
release:

```bash
git tag tpmat-4
git push origin tpmat-4
```

The workflow (`.github/workflows/tpmat-wheel.yml`) can also be run by hand from
the *Actions* tab; the wheel is then available as a workflow artifact. GitHub
Actions must be enabled for this fork (*Actions* tab → enable workflows).
Upstream workflows only run on `main` and on plain version tags such as
`0.26.1`, so pushing `tpmat-slides` or `tpmat-N` tags does not trigger them.

## Updating to a new marimo release

```bash
git remote add upstream https://github.com/marimo-team/marimo.git
git fetch upstream tag 0.27.0 --no-tags
git rebase --onto 0.27.0 0.26.1 tpmat-slides
```

Then resolve conflicts, run the frontend tests
(`pnpm --filter @marimo-team/frontend test -- src/components/slides`), and tag a
new build.

## Contributing back

Each feature is a separate commit, so it can be proposed upstream on its own.
The two bug fixes in the first commit (split in the slide editor, and the jump
to the first slide on delete) are good candidates for upstream issues or pull
requests. marimo's guidelines require pull requests authored with AI help to
disclose it and to be opened as drafts; see
[CONTRIBUTING.md](../CONTRIBUTING.md).

## License

Same as marimo: [Apache License 2.0](../LICENSE).
