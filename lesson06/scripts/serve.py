"""启动第六讲本地服务；浏览器打开打印的 reader 地址。"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

class CourseHandler(SimpleHTTPRequestHandler):
    """备课时页面频繁更新，禁止复用过期的脚本或讲义副本。"""
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=8006)
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    try:
        server=ThreadingHTTPServer(('127.0.0.1',args.port),partial(CourseHandler,directory=str(root)))
    except (OSError,OverflowError) as exc:
        parser.exit(1,f'无法启动：{exc}；可用 --port 8016 指定其他端口。\n')
    print(f'第六讲：http://localhost:{server.server_port}/reader/\n演示：http://localhost:{server.server_port}/demos/',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
if __name__=='__main__':main()
