# Ember Pact · two screens at one table

## Local play

Run `npm ci` in the game directory with Node 24 or 25. The server uses built-in SQLite. On this computer run `npm run build && npm start` and open http://127.0.0.1:4174. To host on a trusted local network run `npm run lan` on macOS or Linux instead. This builds the game and listens on all interfaces. Open the printed LAN address on both phones on the same Wi-Fi. Use the address of the host's Wi-Fi interface. Guest network isolation can prevent a connection. Stop the host with Ctrl+C.

Choose Play → Room duel. The creator enters a clan name, chooses Host as Red or Host as Blue and reads the word aloud. The guest types their own name and the same word, in either case, and taps Join room. The guest takes the remaining colour. Both players tap I’m ready before the server starts play. The server picks the first splitter. The other player can watch the dice move but must wait for Lock split to choose. The last action opens Table history. Tap ◎ to focus the camera on a placement. Open Game menu for four quick reactions and the series score. Both players vote to continue. After two wins for either clan, the next accepted challenge resets the series.

## GitHub source and Render WebSocket setup

1. Use this game directory as the GitHub repository root. Include package-lock.json, server, public, src, tests, the workflow and render.yaml. Exclude private environment files and match databases. The workflow tests and builds a downloadable ember-pact-web artifact. It does not publish it.
2. Connect that repository to Render as a single Node web service using render.yaml. Use npm ci --omit=dev and npm start. The server listens on HOST=0.0.0.0 and Render's PORT, serves GET /healthz and upgrades /room. ROOMS_ONLY=true disables the static game on that instance. ALLOWED_ORIGINS contains the exact allowed browser origins separated by commas. Add the actual GitHub Pages or staging origin if that is where the game runs. Do not include a path or trailing slash.
3. Set the GitHub Actions repository variable VITE_ROOM_URL to the assigned address in the form `wss://YOUR-SERVICE.onrender.com/room`. Run the build again. For a local static build use .env.local with the same variable. This public address is embedded at build time. With no address the static build supports local modes only.
4. Serve the contents of dist/ over HTTPS on Decadence. Relative assets support a subdirectory with a trailing slash. Allow the Render WebSocket origin in the site's connect-src policy if set. Use wss for the public HTTPS game. The LAN server uses the current origin automatically.
5. On two phones verify create, join, sorting, lock, placement, card chains, refresh, sleep, interrupted Wi-Fi, final scores and rematch. Repeat after a Render restart. Local tests cannot verify public infrastructure.

## Persistence and limits

The blueprint defaults to temporary SQLite under /tmp. Render can discard this file on restart or deploy. For continuity on one instance attach a persistent disk, mount it at /var/data and set ROOM_DB=/var/data/ember-rooms.sqlite. Budget for the disk separately. Add off-instance backups or a durable external store before promising recovery. Avoid horizontal scaling until the service has shared storage, presence, message routing and transactional revisions across writers.

- Room words are public invitations. Anyone guessing a waiting word can occupy the guest seat. Use only with trusted friends. There are 1,233 distinct words. Creation prunes matches idle for seven days since the last committed write. New rooms are unavailable if all words are reserved. Add host approval and tune proxy-aware abuse limits before a public launch. Connected rooms are excluded from idle cleanup.
- Each player has a private opaque seat token. The server stores only a hash. Resume uses session storage or the last seat in local storage on the same origin. Names and words cannot recover occupied seats. The remaining player can explicitly take over hosting when the host is offline, without changing seats or bypassing the pause. Only the newest connection can control a seat; the old tab stops reconnecting.
- The server validates seat, phase, turn, revision and pile membership. Dice and hidden deck order come from the server. Both screens get updates over WebSockets. The server saves each valid two-pile draft before broadcasting it. Sorting leaves the turn revision unchanged. On reconnect the server sends the saved piles even if the revision is unchanged. Locked piles, effects, history, votes and scores persist to SQLite. A stale command cannot apply twice.
- A dropped connection pauses moves on disconnect or heartbeat expiry. Clients retry with backoff and request a fresh snapshot. The latest saved draft and committed state survive a service restart when the SQLite file survives. A tap interrupted before it reaches the server can be lost. Reactions and local Undo history are excluded. Camera gestures and preview targets remain personal.
- Run npm test for room allocation, shared rules, full duel, token validation, SQLite restart, WebSocket origin checks, live drafts, reconnect and rematch tests.

Render references · https://render.com/docs/websocket and https://render.com/docs/disks

## Local and offline checks · 2026-12-21

Deploy the complete dist folder under a dedicated path ending in a slash. Serve sw.js with a JavaScript MIME type and revalidation enabled. The production build generates a versioned cache of local assets. HTTPS or loopback is needed for the worker. Allow installation to finish before going offline. Closing existing tabs lets a waiting update activate. “Game files cached” indicates worker activation. Saved games and seats use separate browser storage. Rooms require a live connection.

Two browser tabs verified both host colours, lobby refresh, reactions, live sorting status, seat recovery and the first handoff. With the local server stopped, reloading #play opened a solo duel and Frost locked both piles. Physical phone installation, Safari and live Render recovery are outstanding. Deploy matching room and frontend versions together.


## Release checks · 2026-12-21

Use the game directory as a standalone repository root. The workflow builds the app and starts an isolated room server for a Chromium check of two phone-sized players, a resumed seat and a separate offline Frost launch. That browser job uses the local server. It does not check the deployed Render endpoint. A blank VITE_ROOM_URL allows local builds. Configured URLs must use wss and the exact /room path. The example hostname is intentionally rejected.

For disposable rooms use render.yaml. For persistent rooms the alternative render.persistent.yaml requests one paid Starter instance and a 1 GB disk mounted at /var/data. Choose only one blueprint. Review costs before applying. An existing temporary database does not transfer automatically. Back up any live data separately before switching. Test restart recovery against the real service before relying on it.

Run node --test tests/recovery.test.js to reproduce the two-client restart case locally. Both controllers reconnect on their own. The test verifies the saved order, unchanged revision, hidden deck, subsequent lock and choice, and a single event for each committed action.

## 2026-12-21 · Phase 8 game night and records
Hosts may share the game path with #join=WORD. The generated URL drops query parameters, seat secrets and nicknames. Opening it requires an explicit join. Deploy matching client and server versions together. There is no completed-match archive. Loopback invitations work only on the same computer. For two phones, open the reachable hosted game on both devices.

## 2026-12-21 · Local invitations
The Mac launcher binds the current Wi-Fi address on port 4175 and keeps LAN saves in ember-lan.sqlite. The lobby generates QR codes locally. Only the game address and five-letter word are included. Loopback hosts omit the QR option. Joining hides the invitation and restores both seat cards.

## 2026-12-27 · Reliability gate

Protocol v2 rejects incompatible clients before allocating a seat. Creation/join retries reuse an unguessable allocation proof in the same tab/attempt, returning the same room and seat even when the original reply was lost. Pending actions pause during a connection loss; fresh authoritative state is restored before retry. In-game menu and lobby expose administrative host transfer only when the other host is offline. No player identity, colour or board ownership changes. Active room state and nicknames are retained only for match continuity and expiry; no completed-match records UI or archive is written.

Local automated checks cover dropped allocation and choice acknowledgements, SQLite restart during split, stale/replayed commands, duplicate-tab replacement, host transfer and expiry. A two-tab browser walkthrough at phone sizes verified create/join, both ready, live draft, leave/pause, host transfer, original seat resume, lock and opponent pile selection. Public Render service, physical devices, Safari, and restart with the chosen disk plan still need acceptance. Five-letter words are invitations, not secrets.
