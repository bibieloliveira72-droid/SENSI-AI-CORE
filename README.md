# Voidstrap Mobile

Build branch for the Android application from the upstream Voidstrap project.

## Source

The `voidstrap/` directory is a Git submodule pinned to the upstream source commit. Its Android app already supports the FastFlags editor, profiles, imports/exports, and the existing Root/Shizuku helper paths.

## FastFlags

The Android app does not use the desktop Roblox FastFlag allowlist when editing or writing profile flags. Custom keys are handled by the generic key-format validation in the Android Rust core. JSON parsing, value validation, and size/count limits remain enabled.

This does not mean Roblox will honor every flag: the Roblox client may ignore flags it does not recognize.

## Build

GitHub Actions checks out the upstream submodule recursively, uses Java 17, Android SDK 37, NDK 29, Rust Android targets, and Gradle 9.9.3. It builds both Play and Direct APK variants and runs release lint.

Open the **Build Voidstrap Mobile APK** workflow on the `bootstrapper-mobile` branch. Download the `Voidstrap-Mobile-APKs` artifact from a successful run.

Upstream source: https://github.com/KloBraticc/Voidstrap
