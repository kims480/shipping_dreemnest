# Dreem Nest — Mobile

One React Native (Expo SDK 58, TypeScript) app for every mobile user, talking to the
live API at `https://dreemnest.dandywaves.com/api`.

- **Customers** land on **Track your shipment** and look up a work order by reference
  (`GET /work-orders/track/:reference`, public, recipient details masked).
- **Staff login** (`POST /auth/login`) sends each role to its own screens:
  - `driver` → **My Jobs**: only work orders assigned to them; call the recipient,
    open the address in maps, and advance the stage.
  - `dfp`, `admin`, `dispatch`, `warehouse` → **Zone queue**: open work orders by SLA
    urgency; assign a driver, advance stages, and confirm delivery with the recipient
    (`POST /fulfillment/delivery-confirmations`, closing the order on the last leg).
- Arabic (default), English and Urdu, with right-to-left layout for Arabic and Urdu.

## Structure

```
mobile/
├── apps/dreemnest/          @dreem-nest/app — the Expo Router app
│   ├── app/index.tsx        customer tracking (landing)
│   ├── app/login.tsx        staff login
│   ├── app/driver/…         driver jobs
│   └── app/dfp/…            DFP queue + work order / sign-off
└── packages/
    ├── api-client/          typed fetch wrapper; backend.ts mirrors the NestJS API
    ├── i18n/                ar / en / ur strings, RTL handling, language switching
    ├── shared-ui/           themed components
    └── shared-types/        older contract types
```

## CI/CD

`.github/workflows/mobile-android.yml` type-checks and builds the APK on every PR that
touches `mobile/`. Every push to `master` also publishes it as a GitHub Release marked
Latest, so phones install from `https://github.com/kims480/shipping_dreemnest/releases/latest`.
The Android `versionCode` is the workflow run number, so each release installs over the
previous one.

### Google Play

Google Play takes a signed bundle (`.aab`), not the APK. The workflow builds one, as the
`dreemnest-google-play-aab` artifact on each run, once these repository secrets exist:

| Secret | Value |
|---|---|
| `UPLOAD_KEYSTORE_BASE64` | the upload keystore file (key alias `upload`), base64-encoded |
| `UPLOAD_KEYSTORE_PASSWORD` | its password |

Never commit the keystore. Google holds the final app signing key (Play App Signing), so a
lost upload key can be reset in Play Console. Play builds and the APKs from GitHub Releases
are signed with different keys: uninstall one before installing the other.

## Running locally

```bash
cd mobile
npm install
npm start            # Expo dev server for apps/dreemnest
npm run typecheck
```

Node.js 22.13 or newer is required.

Set `EXPO_PUBLIC_API_URL` to point at another backend (for example a local one).
