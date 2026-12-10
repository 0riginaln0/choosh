import http.server
import mimetypes
import os
from urllib.parse import urlsplit

# Ensure proper MIME types for ES modules
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")

PORT = 8080

class ThreadedHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    timeout = 10

    def do_GET(self):
        # Strip query string/hash to check the actual filesystem path
        url_path = urlsplit(self.path).path
        fs_path = self.translate_path(url_path)

        # If path doesn't exist on disk and has no file extension, serve index.html
        if not os.path.exists(fs_path) and not os.path.splitext(url_path)[1]:
            self.path = "/index.html"

        super().do_GET()

with ThreadedHTTPServer(("", PORT), CustomHandler) as httpd:
    print(f"Serving at http://localhost:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
