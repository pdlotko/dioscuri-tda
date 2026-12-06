#!/usr/bin/env python3
"""Run the complete MST package locally using only the Python standard library."""

import argparse
import functools
import http.server
from pathlib import Path
import threading
import webbrowser


def main():
    parser = argparse.ArgumentParser(description="Uruchom lokalnie grę i generator MST.")
    parser.add_argument("--port", type=int, default=8000, help="Port lokalny; 0 wybiera wolny port.")
    parser.add_argument("--no-browser", action="store_true", help="Nie otwieraj przeglądarki automatycznie.")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("Port musi należeć do zakresu 0–65535.")
    root = Path(__file__).resolve().parents[2]
    if not (root / "MST.html").is_file():
        parser.error("Zachowaj układ całego pakietu: MST.html oraz outreach/mst/.")
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
    try:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as error:
        parser.exit(1, f"Nie można uruchomić serwera: {error}. Spróbuj --port 0.\n")
    url = f"http://127.0.0.1:{server.server_port}/MST.html"
    print(f"Gra: {url}", flush=True)
    print(f"Generator: {url.replace('MST.html', 'MST_generator.html')}", flush=True)
    print("Pliki pozostają na Twoim komputerze. Zakończenie: Ctrl+C.", flush=True)
    if not args.no_browser:
        timer = threading.Timer(0.3, webbrowser.open, args=(url,))
        timer.daemon = True
        timer.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
