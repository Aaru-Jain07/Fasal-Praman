"""Run locally: python dev_server.py  ->  http://localhost:8000  (no installs needed)"""
import functools, http.server, os

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml"}
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")
    print(f"Fasal Praman: http://localhost:{port}")
    http.server.ThreadingHTTPServer(("", port), functools.partial(H, directory=root)).serve_forever()
