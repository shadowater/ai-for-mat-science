"""启动两个独立单元；Ctrl+C 同时停止。仅依赖 Python 标准库。"""
import argparse
import json
from urllib.parse import urlsplit
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading


class CourseHandler(SimpleHTTPRequestHandler):
    """保留单元根路径，同时提供跨课程资料和实际端口信息。"""
    def __init__(self, *args, repository, routes, **kwargs):
        self.repository = repository
        self.routes = routes
        super().__init__(*args, **kwargs)

    def translate_path(self, path):
        if path.startswith('/course/'):
            original = self.directory
            try:
                self.directory = str(self.repository)
                return super().translate_path('/' + path[len('/course/'):])
            finally:
                self.directory = original
        return super().translate_path(path)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path.endswith('/reader/') or path.endswith('/reader/index.html'):
            file = Path(self.translate_path(path))
            if file.is_dir():
                file = file / 'index.html'
            if file.is_file():
                settings = {'repository': '/course/', 'units': self.routes}
                script = '<script>window.COURSE_ROUTES=' + json.dumps(settings) + ';</script>'
                content = file.read_text(encoding='utf8').replace('</head>', script + '</head>').encode('utf8')
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(content)))
                self.end_headers()
                self.wfile.write(content)
                return
        super().do_GET()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--particles-port', type=int, default=8004)
    parser.add_argument('--plotting-port', type=int, default=8005)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    servers = []
    routes = {
        'particles': f'http://localhost:{args.particles_port}/',
        'plotting': f'http://localhost:{args.plotting_port}/',
    }
    try:
        for unit, port in [('particles', args.particles_port), ('plotting', args.plotting_port)]:
            handler = partial(CourseHandler, directory=str(root / unit), repository=root.parent, routes=routes)
            servers.append(ThreadingHTTPServer(('127.0.0.1', port), handler))
    except (OSError, OverflowError) as error:
        for server in servers:
            server.server_close()
        parser.exit(1, f'无法启动服务：{error}。请检查端口或指定其他端口。\n')
    for server in servers:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        print(f'http://localhost:{server.server_port}/reader/', flush=True)
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        pass
    finally:
        for server in servers:
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    main()
