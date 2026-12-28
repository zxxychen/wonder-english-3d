"""Entry point for WonderEnglish 3D server."""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT_DIR))

from server.app import WonderEnglishServer  # noqa: E402


def main() -> None:
    http_port = int(os.environ.get("PORT", "8080"))
    https_port = int(os.environ.get("HTTPS_PORT", "8443"))
    server = WonderEnglishServer(ROOT_DIR, http_port=http_port, https_port=https_port)
    try:
        asyncio.run(server.start())
    except KeyboardInterrupt:
        print("\n服务已停止。")


if __name__ == "__main__":
    main()
