# Copyright 2026 Marimo. All rights reserved.
"""Slide masters shared across notebooks (TPMaT extension).

Masters are stored as a JSON list in the user's config directory, so every
notebook (whatever port its server runs on) sees the same list.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import TYPE_CHECKING, Any

from starlette.authentication import requires
from starlette.responses import JSONResponse

from marimo import _loggers
from marimo._server.router import APIRouter

if TYPE_CHECKING:
    from starlette.requests import Request

LOGGER = _loggers.marimo_logger()

router = APIRouter()

MAX_BYTES = 5 * 1024 * 1024


def masters_path() -> Path:
    override = os.environ.get("MARIMO_SLIDE_MASTERS_FILE")
    if override:
        return Path(override)
    base = os.environ.get("XDG_CONFIG_HOME") or str(Path.home() / ".config")
    return Path(base) / "marimo" / "slide-masters.json"


def read_masters() -> list[Any]:
    path = masters_path()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []
    except (OSError, ValueError) as e:
        LOGGER.warning("Could not read slide masters from %s: %s", path, e)
        return []
    return data if isinstance(data, list) else []


def write_masters(masters: list[Any]) -> None:
    path = masters_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(masters, indent=2, ensure_ascii=False), "utf-8")
    tmp.replace(path)


@router.get("/")
@requires("edit")
async def get_masters(request: Request) -> JSONResponse:
    del request
    return JSONResponse({"masters": read_masters()})


@router.post("/")
@requires("edit")
async def put_masters(request: Request) -> JSONResponse:
    body = await request.body()
    if len(body) > MAX_BYTES:
        return JSONResponse({"error": "too large"}, status_code=413)
    try:
        payload = json.loads(body)
    except ValueError:
        return JSONResponse({"error": "invalid JSON"}, status_code=400)
    masters = payload.get("masters") if isinstance(payload, dict) else None
    if not isinstance(masters, list):
        return JSONResponse({"error": "expected {masters: [...]}"}, status_code=400)
    write_masters(masters)
    return JSONResponse({"masters": masters})
