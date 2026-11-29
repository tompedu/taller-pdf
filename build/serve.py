import http.server, sys, os
CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; connect-src 'self' data: blob: wss://127.0.0.1:* https://127.0.0.1:*; frame-src 'self' afirma:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'self'"
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP); self.send_header('X-Content-Type-Options', 'nosniff'); super().end_headers()
    def log_message(self, *a): pass
H.extensions_map['.webmanifest'] = 'application/manifest+json'
os.chdir(sys.argv[1]); http.server.ThreadingHTTPServer(('127.0.0.1', 8765), H).serve_forever()
