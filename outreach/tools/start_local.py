#!/usr/bin/env python3
"""Start the unpacked outreach package on localhost using Python 3.10+."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote
import webbrowser


def main():
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('page', nargs='?', default=None, help='e.g. TSP.html')
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    pages = sorted(p.name for p in root.glob('*.html') if p.name not in {'index.html','outreach.html'})
    page = args.page or (pages[0] if pages else '')
    if page and (Path(page).name != page or page not in pages):
        parser.error('Choose an existing entry page: ' + ', '.join(pages))
    if not 0 <= args.port <= 65535:
        parser.error('The port must be between 0 and 65535.')
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        port = server.server_address[1]
        url = f'http://127.0.0.1:{port}/' + quote(page)
        print(url, flush=True)
        print('Ctrl+C kończy serwer. / Ctrl+C stops the server.', flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
