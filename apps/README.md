# FOUR SEASONS native companion preview

Downloads are free. The Android and Windows companions include a native local field journal and open the real cloud learning workspace through the system browser so Google OAuth and existing Premium access remain secure. They are not fully native replicas of the cloud learning engine. Offline records can be exported manually but cannot award mastery or sync automatically. Use the same signed-in account in the browser for server-side progress.

The workflow builds an Android debug APK and a portable, self-contained Windows x64 EXE, verifies format/signature and enforces the 100 MB / 250 MB budgets. The preview targets the configured Premium **preview** origin, not production. Get the artifacts from the successful workflow run; GitHub may request login. Do not distribute debug APKs or unsigned EXEs as production releases.

## Local builds
- Android: Java 17, Android SDK 35, Gradle 8.10.2. Run `gradle -p apps/android assembleDebug`.
- Windows: .NET 8 SDK on Windows. Run `dotnet publish apps/windows/FourSeasons.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o out/windows`.
- Test installing on actual Android and Windows devices, local draft persistence, exports, sign-in, tutor, master-code redemption, and account progress before signing/releasing. Public downloadable release assets must be linked only after validation. 
