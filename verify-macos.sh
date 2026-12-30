#!/bin/bash
set -euo pipefail
[[ $(uname -s) == Darwin ]]
sw_vers
uname -ms
node -v
shasum -a 256 -c SHA256SUMS
cat SHA256SUMS
src=$PWD
work=$(mktemp -d)
ditto -x -k BrowserNexus-demo-macOS.zip "$work/BrowserNexus 演示"
cd "$work/BrowserNexus 演示/demo-kit"
manage() { bash manage-macos.sh "$@"; }
[[ $(manage status) == 已停止 ]]
trap 'manage logs; manage stop' EXIT
manage start
first=$(manage status)
echo "$first"
[[ "$first" == 运行中* ]]
[[ $(manage start) == "$first" ]]
echo "PASS start, status and duplicate start"
python3 "$src/check-pages.py"
manage restart
second=$(manage status)
[[ "$second" == 运行中* && "$second" != "$first" ]]
manage logs | grep -F 'http://127.0.0.1:18765/'
echo "PASS restart with new PID and logs"
manage stop
[[ $(manage status) == 已停止 ]]
manage stop
if curl --noproxy '*' -s --max-time 3 http://127.0.0.1:18765/ >/dev/null; then exit 1; fi
echo "PASS stop, duplicate stop and port release"
trap - EXIT
python3 - <<'PY'
from subprocess import Popen, run
from http.client import HTTPConnection
from time import sleep
p = Popen(['node', 'serve.mjs'])
try:
    for _ in range(60):
        if p.poll() is not None:
            raise RuntimeError("foreground server exited")
        conn = HTTPConnection('127.0.0.1', 18765, timeout=2)
        try:
            conn.request('GET', '/')
            assert conn.getresponse().status == 200
            break
        except ConnectionRefusedError:
            sleep(.1)
    else:
        raise RuntimeError("foreground server not ready")
    result = run(['bash', 'manage-macos.sh', 'start'], capture_output=True, text=True, timeout=15)
    assert result.returncode != 0 and '已占用' in result.stderr and p.poll() is None, result
    print('PASS foreground server and occupied port protection')
finally:
    p.terminate()
    p.wait(timeout=5)
PY
