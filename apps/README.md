# FOUR SEASONS — Offline Academy 0.2 preview

Free Android and Windows builds include a bundled 24-lesson academy, 72 scored practice questions, 12 monthly divisions, a four-season map, adaptive recall schedule, calendar, local progress charts, local notebook, calculator, and 39 credited atlas plates. Optional original full-resolution Commons photographs are fetched from existing verified project sources, subject to platform size caps; optimized photographs remain visible if a source is unavailable. No byte padding. The Windows executable contains an embedded photo/curriculum ZIP; the UI uses the installed Microsoft Edge WebView2 Runtime. Android uses the installed Android System WebView. The original native journals remain accessible from Settings.

The installed academy runs without network once the runtime is present. It is curated practice, not real offline AI or official mastery. Local notes and quiz history do not grant server XP, sync automatically, or bypass Premium. Pebble's real online learning workspace opens in the system browser for secure sign-in and existing membership access.

## Build and test
- Android: Java 17, Android SDK 35, Gradle 8.10.2. Run `python3 apps/prepare_offline_pack.py --platform android --originals`, then `gradle -p apps/android assembleDebug`.
- Windows: .NET 8 SDK and Edge WebView2 Runtime. Run `python apps/prepare_offline_pack.py --platform windows --originals`, then `dotnet publish apps/windows/FourSeasons.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o out/windows`.
- `--originals` is optional. All source paths are based on the project's existing photo metadata. Package sizes are bounded at 100 MB APK / 250 MB EXE. GitHub Actions builds preview artifacts with checksums; do not distribute as production until tested and signed. 
- Browser UI QA: run `npm run build`, then open `/academy-preview/index.html` on Vite preview or the Vercel preview. This uses optimized existing images and browser-local storage; native bridge export and actual installs still require device testing.
