#!/bin/zsh
# Start the game from this folder on the Mac's current Wi-Fi network.
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo 'Install Node.js 24 with npm to start the game.'
  exit 1
fi
interface=$(networksetup -listallhardwareports 2>/dev/null | awk '/Hardware Port: Wi-Fi/{getline; print $2;exit}')
export HOST=$(node -e 'const nic=require("node:os").networkInterfaces()[process.argv[1]]||[]; console.log(nic.find(x=>x.family==="IPv4"&&!x.internal)?.address||"")' "${interface:-en0}")
if [[ -z "$HOST" ]]; then
  echo 'Connect this Mac to Wi-Fi, then reopen this launcher.'
  exit 1
fi
export PORT=4175 ROOM_DB=./ember-lan.sqlite
url="http://$HOST:$PORT"
if curl --noproxy '*' -fsS --max-time 2 "$url/" 2>/dev/null | grep -q '<title>Ember Pact</title>'; then
  echo "Game already running at $url/#play"
  open "$url/#play"
  exit 0
fi
if [[ ! -d node_modules/qrcode-generator || ! -d node_modules/ws || ! -x node_modules/.bin/vite ]]; then
  npm ci
fi
npm run build
echo "Open $url/#play on both phones on this Wi-Fi."
echo 'Keep this window open while playing. Press Control-C to stop.'
node server/start.mjs
