#!/usr/bin/env python3
# serve.py —— 开发用静态服务：强制 Cache-Control: no-store
# 为什么要它而不用 `python -m http.server`：后者会发 Last-Modified，
# 浏览器对 URL 没变的 ESM 模块（如 assets/srs.js）走启发式缓存，
# 改完代码刷新页面会 import 到旧模块，报
# "The requested module './srs.js' does not provide an export named 'xxx'"。
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


if __name__ == "__main__":
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), NoCacheHandler) as httpd:
        print(f"jpstudy 开发服务：http://localhost:{PORT}  （Cache-Control: no-store）")
        print("提示：学习进度按 origin 隔离，请固定用 localhost 访问（换 127.0.0.1 等于换一套进度）")
        httpd.serve_forever()
