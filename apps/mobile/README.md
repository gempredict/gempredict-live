# GemPredict mobile development client

This isolated Expo client uses sample reports, local photos and manually entered prices. It has no login, uploads, provider connections or billing. See the [architecture and beta plan](../../docs/app1-native-foundation.md).

Use Node 24 and install the pinned packages from this directory:

```sh
npm ci
npm test
EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 npm run export:native
EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 npm run export:web
```

The native export builds the iOS and Android JavaScript bundles. Device installation needs a compatible Expo Go app or an appropriate signed development client. To serve Metro on a trusted development network, run `EXPO_NO_TELEMETRY=1 npm start`. To inspect the web QA export locally, serve `dist-web` over loopback, for example using `python3 -m http.server 8081 --bind 127.0.0.1 --directory dist-web`.

Start in Home and switch between the three design concepts. In Scan, capture or select a front and back photograph, then review, retake or remove each side. In Collection, open a sample report and use the system back controls to return from Market Intelligence or Grading Economics. Enter your own raw resale, grading fee, selling fee and one or more hypothetical PSA resale prices. Missing inputs remain unavailable.

For the iPhone and Android owner run, see [APP2 phone setup and acceptance](../../docs/app2-device-and-library.md). The initial run needs no account or key. An explicitly configured native-only Preview Library can display existing accounts' saved reports read-only. The client never connects to Production, saves reports or submits analysis.

APP3 adds a local photo upload-limit check and an offline report rehearsal. Same-account Preview Library reports can open Report, Market and Economics in one view. Follow the [combined APP2 and APP3 device checklist](../../docs/app3-native-integration.md#combined-app2-and-app3-physical-acceptance). Live analysis and marketplace requests remain disabled.

APP4 adds a branded membership preview and a loopback billing simulator, with no payments or live provider calls. Use the [commercial simulator runbook](../../docs/app4-commercial-foundation.md#local-membership-and-account-rehearsal) to test plans, scan allowance, restoration and deletion.
