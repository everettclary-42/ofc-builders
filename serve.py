#!/usr/bin/env python3
"""Local server for the public demo: static files from site/, demo security headers,
generic 404 page (no stack traces, no server banner details). Usage: python3 serve.py [port]"""
import http.server, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent / "site"
HEADERS = {
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()", "X-Robots-Tag": "index, follow",
}
NOT_FOUND = (ROOT/"404.html").read_bytes() if (ROOT/"404.html").exists() else b"<!doctype html><title>Not found</title><body style='font-family:sans-serif;background:#14161a;color:#ece8dd;text-align:center;padding:4rem'><h1>Not found</h1><p>This page isn't part of the demo.</p><a style='color:#5fa3e0' href='/'>Back to the demo</a></body>"
class H(http.server.SimpleHTTPRequestHandler):
    server_version = "demo"; sys_version = ""
    def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def end_headers(self):
        for k, v in HEADERS.items(): self.send_header(k, v)
        super().end_headers()
    def list_directory(self, path): self.send_error(404); return None
    def send_error(self, code, message=None, explain=None):
        self.send_response(code); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(NOT_FOUND))); self.end_headers()
        if self.command != "HEAD": self.wfile.write(NOT_FOUND)
    def log_message(self, *a): pass
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
print(f"Public demo on http://127.0.0.1:{port}/"); http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
