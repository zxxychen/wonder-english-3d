"""
Studio-Quality Neural Cartoon Character Voice TTS Engine (Powered by Microsoft Edge Neural Voices).
- Assigns distinct, expressive Disney/Nintendo-style character voices (including authentic child voice `en-US-AnaNeural`!)
- Disk caches synthesized MP3 clips in `data/tts_cache/` so repeated lines play in <5ms
- Gracefully degrades (returns None) when offline or if `edge-tts` is unavailable, letting the browser fall back seamlessly.
"""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Dict, Optional, Tuple

try:
    import edge_tts  # type: ignore

    HAS_EDGE_TTS = True
except Exception:
    edge_tts = None
    HAS_EDGE_TTS = False


# Expressive Per-Character Neural Voice Casting (Ages 3–12 Friendly!)
CHARACTER_VOICE_MAP: Dict[str, Tuple[str, str]] = {
    # Authentic cute child voice for peer friends, fairies, Koroks & shadowing!
    "peer": ("en-US-AnaNeural", "+4Hz"),
    "child": ("en-US-AnaNeural", "+4Hz"),
    "bunny": ("en-US-AnaNeural", "+6Hz"),
    "korok": ("en-US-AnaNeural", "+14Hz"),
    # Warm cheerful hosts & storytellers
    "bear": ("en-US-ChristopherNeural", "+4Hz"),
    "host": ("en-US-JennyNeural", "+4Hz"),
    "panda": ("en-GB-MaisieNeural", "+2Hz"),
    "cat": ("en-US-AriaNeural", "+6Hz"),
    "fox": ("en-US-GuyNeural", "+6Hz"),
    "robot": ("en-US-EricNeural", "+4Hz"),
    # Playful cheeky North Clearing Trickster
    "trickster": ("en-US-BrianNeural", "+8Hz"),
    # Mystical Ancient Sheikah Shrine voice
    "shrine": ("en-US-AvaNeural", "-4Hz"),
    # Default bright American teacher voice
    "default": ("en-US-JennyNeural", "+2Hz"),
}


def _rate_to_edge_str(rate: float) -> str:
    """Convert Web Speech style rate (0.64..1.15) to edge-tts percentage string ('-22%', '+0%')."""
    clamped = max(0.55, min(1.25, float(rate or 0.85)))
    pct = int(round((clamped - 1.0) * 100))
    return f"+{pct}%" if pct >= 0 else f"{pct}%"


def resolve_voice(role: str = "default") -> Tuple[str, str]:
    key = (role or "default").strip().lower()
    if key in CHARACTER_VOICE_MAP:
        return CHARACTER_VOICE_MAP[key]
    for k, v in CHARACTER_VOICE_MAP.items():
        if k in key:
            return v
    return CHARACTER_VOICE_MAP["default"]


async def synthesize_speech_mp3(
    text: str,
    cache_dir: Path,
    role: str = "default",
    rate: float = 0.85,
) -> Optional[bytes]:
    clean = " ".join((text or "").strip().split())
    if not clean or len(clean) > 320 or not HAS_EDGE_TTS:
        return None

    voice, pitch = resolve_voice(role)
    rate_str = _rate_to_edge_str(rate)
    cache_key = hashlib.sha256(f"{voice}|{pitch}|{rate_str}|{clean}".encode("utf-8")).hexdigest()[:24]
    cache_dir.mkdir(parents=True, exist_ok=True)
    mp3_path = cache_dir / f"{cache_key}.mp3"

    if mp3_path.is_file() and mp3_path.stat().st_size > 256:
        return mp3_path.read_bytes()

    try:
        comm = edge_tts.Communicate(text=clean, voice=voice, rate=rate_str, pitch=pitch)
        chunks = bytearray()
        async for msg in comm.stream():
            if msg.get("type") == "audio" and msg.get("data"):
                chunks.extend(msg["data"])
        if len(chunks) > 256:
            data = bytes(chunks)
            mp3_path.write_bytes(data)
            return data
    except Exception:
        return None
    return None
