# Ember Pact release

Use Node 24 and npm. This folder is the repository root. Keep the GitHub workflow and the lockfile. Keep local databases, credentials and dependencies out of Git.

## Play locally

Run `npm ci`, `npm run build` and `npm start`. Open http://127.0.0.1:4174/. For a trusted LAN, use `npm run lan` and the printed LAN address on both phones. Loopback links only work on the host. Installation and offline caching require HTTPS or localhost. Run `npm run standalone` for one local HTML file without rooms.

## Release checks

Run `PACT_PLAYTEST=1 npm test` to exercise the reconnect and first-to-two series over loopback WebSockets. Run `npm run board-study` to verify the exported island. GitHub Actions also runs the browser checks against a temporary same-origin server. These checks cannot validate Render.

## Connect the public builds

1. Deploy one Render blueprint from the repository. See [room hosting](ONLINE_DUEL.md) for temporary versus paid persistent storage. Check that /healthz returns ready and ALLOWED_ORIGINS covers the actual game origin.
2. Set VITE_ROOM_URL in GitHub Actions repository variables or .env.local using the assigned secure WebSocket address ending in /room. This value is public. Never add credentials.
3. Run `npm run release:online`. It checks both the offline file list and that the endpoint is present in the actual static bundle. A normal local build without the address supports rooms only when served by the included Node server.
4. Serve dist/ over HTTPS under the intended Decadence directory with a trailing slash. Allow the room service in connect-src. Keep index.html and sw.js revalidatable. Keep the previous build available for rollback.
5. On two phones, open an invitation, exchange moves, sleep and resume, reconnect during sorting, finish a duel and rematch. Confirm names, scores and dice agree. Check a real service restart before promising persistence.
6. Install on Android and iOS. With files cached, go offline, start Frost, resume a saved duel and check audio, vibration where supported, battery saver and reduced motion. Verify updates after all game windows close. Record device model, OS and results.

## Two phones on a trusted Wi-Fi network

On a Mac, open Play Ember Pact.command in the project folder. It uses the Wi-Fi interface and port 4175. Choose Room duel, enter a nickname and host as either colour. Tap Show QR and scan from the other phone. The second player confirms their nickname before joining. Both players tap I’m ready. Keep the Mac awake during play. Guest isolation may prevent access. Use the current address printed by the launcher when changing networks.
