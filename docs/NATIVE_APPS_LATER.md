# Android and iOS apps, later

Not part of the current plan. Start only when the user asks, after the public web launch.

The website is built with Expo and React Native components, so most screens, all of the API and the database can be reused.

## Keep this possible while building the web

- Build screens from React Native components. Put anything that needs the browser (`window`, `document`, HTML tags, CSS) in its own small file with a clear job, as the map is.
- Keep the scheme `parkinglagbe` and the ID `com.parkinglagbe.app` reserved.

## What will be needed

| Topic | Work |
| --- | --- |
| Accounts | Apple Developer and Google Play developer, both paid. iOS builds run in Expo's cloud, because Windows cannot build them. |
| Packages | `react-native-maps`, `expo-notifications` |
| Map | Rename the web map to `GarageMap.web.tsx`, and copy the phone version from `docs/reference/native-later/map/` |
| Map keys | One each for Android and iOS, limited to the app. **No map ID on phones**: without one, use of the phone map is free and unlimited. Add both the EAS and the Google Play SHA-1 to the Android key. |
| Location text | `expo-location` plugin with `locationWhenInUsePermission` |
| Notifications | Expo push service, Firebase for Android, Apple account for iOS, a `push_tokens` table that already exists |
| Payment return | Redirect to `parkinglagbe://payment/<id>` as well as the web page |
| Sheets, dates, keyboard | Test again on real phones. They behave differently from the browser. |
| Release | EAS Build, then internal testing and TestFlight, then the stores. Privacy forms and account deletion inside the app are required. |
