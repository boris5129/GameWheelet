"""Serve GameWheelet locally and open it in the default browser."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

HOST = "127.0.0.1"
PORT = 5173
URL = f"http://{HOST}:{PORT}/"


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent))
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as error:
        print(f"Cannot start GameWheelet on {URL}: {error}")
        return 1

    with server:
        print(f"GameWheelet: {URL} (Ctrl+C to stop)", flush=True)
        try:
            webbrowser.open(URL)
        except webbrowser.Error:
            print(f"Open {URL} in your browser.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
