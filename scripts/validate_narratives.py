#!/usr/bin/env python3
"""Validate data/narrative-modules.json (modular Musical Journey architecture)."""

from __future__ import annotations

import json
import re
import sys
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / "data" / "narrative-modules.json"

CAREERS = ["focused", "chaotic", "static", "searching"]
LOVES = ["stormy", "peaceful", "lone_wolf", "complicated"]
SOCIALS = ["lone_ranger", "crowded", "safe_harbor", "selective"]
VIBES = ["transformation", "struggle", "pause", "discovery"]

BANNED_MUSIC = re.compile(
    r"\b(müzik|şarkı|playlist|kulaklık|melodi|soundtrack|ritim|ses|lyrics)\b",
    re.IGNORECASE,
)
BANNED_CLICHES = [
    "kendini buldun",
    "kendini bul",
    "yeni bir sen",
    "konfor alanı",
    "yolculuk",
    "evren",
    "kader",
    "her son yeni bir başlangıç",
    "olman gereken kişi",
    "kendi hikayen",
    "hayat sana öğretti",
    "her şey bir sebeptendi",
    "cevaplardan çok sorular",
    "yeni başlangıç",
]

# Word count ranges per block (Turkish prose — slightly flexible)
INTRO_WC = (28, 58)
CORE_WC = (42, 90)
ENDING_WC = (22, 50)
ASSEMBLED_WC = (95, 180)


def word_count(text: str) -> int:
    return len(re.findall(r"\S+", text))


def check_text(label: str, text: str, wc_range: tuple[int, int], errors: list[str]) -> None:
    if not text or not text.strip():
        errors.append(f"{label}: empty")
        return
    wc = word_count(text)
    lo, hi = wc_range
    if wc < lo or wc > hi:
        errors.append(f"{label}: word count {wc} (expected {lo}-{hi})")
    lower = text.lower()
    if BANNED_MUSIC.search(lower):
        errors.append(f"{label}: banned music-related word")
    for cliché in BANNED_CLICHES:
        if cliché in lower:
            errors.append(f"{label}: banned cliché: {cliché}")


def main() -> int:
    if not DATA_FILE.exists():
        print(f"Missing {DATA_FILE}")
        return 1

    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    errors: list[str] = []

    for section in ("intro", "core", "ending"):
        if section not in data or not isinstance(data[section], dict):
            errors.append(f"missing or invalid section: {section}")

    if errors:
        print("FAILED:")
        for e in errors:
            print(f"  - {e}")
        return 1

    intro: dict = data["intro"]
    core: dict = data["core"]
    ending: dict = data["ending"]

    for vibe in VIBES:
        check_text(f"intro.{vibe}", intro.get(vibe, ""), INTRO_WC, errors)

    for career in CAREERS:
        for love in LOVES:
            key = f"{career}_{love}"
            check_text(f"core.{key}", core.get(key, ""), CORE_WC, errors)

    for social in SOCIALS:
        check_text(f"ending.{social}", ending.get(social, ""), ENDING_WC, errors)

    expected_core = {f"{c}_{l}" for c in CAREERS for l in LOVES}
    if set(core.keys()) != expected_core:
        missing = expected_core - set(core.keys())
        extra = set(core.keys()) - expected_core
        if missing:
            errors.append(f"core missing keys: {sorted(missing)}")
        if extra:
            errors.append(f"core extra keys: {sorted(extra)}")

    if set(intro.keys()) != set(VIBES):
        errors.append(f"intro keys mismatch: {sorted(intro.keys())}")

    if set(ending.keys()) != set(SOCIALS):
        errors.append(f"ending keys mismatch: {sorted(ending.keys())}")

    assembled_seen: set[str] = set()
    for career, love, social, vibe in product(CAREERS, LOVES, SOCIALS, VIBES):
        key = f"{career}|{love}|{social}|{vibe}"
        text = " ".join([intro[vibe], core[f"{career}_{love}"], ending[social]])
        wc = word_count(text)
        lo, hi = ASSEMBLED_WC
        if wc < lo or hi < wc:
            errors.append(f"assembled {key}: word count {wc} (expected {lo}-{hi})")
        if text in assembled_seen:
            errors.append(f"assembled duplicate: {key}")
        assembled_seen.add(text)

    if errors:
        print(f"FAILED with {len(errors)} issue(s):")
        for e in errors[:30]:
            print(f"  - {e}")
        if len(errors) > 30:
            print(f"  ... and {len(errors) - 30} more")
        return 1

    print("OK: 24 modules validated; 256 assembled combinations unique")
    return 0


if __name__ == "__main__":
    sys.exit(main())
