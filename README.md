# Ember Pact · Decadence INC

A two-player island strategy duel, with guided tutorial, shared-device play, online rooms and a solo opponent called Frost.

## Run locally

Use Node 24 and npm.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4174. For trusted local Wi-Fi, run `npm run lan` or use the included Mac launcher.

## Verify and deploy

Run `PACT_PLAYTEST=1 npm test` for the full automated suite and `npm run build` to verify the offline-ready static build. GitHub Actions also exercises mobile rooms and offline startup.

- [Release and PWA checklist](docs/RELEASE.md)
- [Online rooms and Render deployment](docs/ONLINE_DUEL.md)
- [Frost bot](docs/FROST.md)
- [Board and rules source attribution](docs/SOURCE_AUDIT.md)

Build output, dependencies, local databases and credentials are intentionally excluded. The Render service and the Decadence frontend are deployed separately.
