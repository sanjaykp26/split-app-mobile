# Split App (mobile)

React Native (Expo) version of the Angular app in the `split-app` repository.

## Run on a phone

1. Install **Expo Go** on an Android or iOS phone, on the same Wi-Fi as this computer.
2. Run `npm install`, then `npm start`.
3. Scan the QR code with Expo Go (Android) or the Camera app (iOS).

`npm run web` runs the app in a browser.

## What it does

Groups, expenses split equally, by exact amount or by percent, and recording full or
partial payments. Amounts are in rupees.

You sign in with email and password. Data is saved by the server in the `split-app-backend` repository, so
start that first (see its README). The app looks for it on port 3000 of the computer
serving the app; set `EXPO_PUBLIC_API_URL` to use another address.

## Checks

```bash
npm test             # ledger logic
npm run typecheck
npx expo lint
```

## Layout

- `src/lib/ledger.ts`: splitting, balances and settle-up logic
- `src/lib/store.tsx`: app state, loaded from and saved to the server
- `src/lib/api.ts`: the server client
- `src/components/`: shared UI, icons and colours
- `src/app/`: screens (tabs, group detail, add expense, settle up, group form)
