# Android FastFlags behavior

The Android module does not consult the desktop Roblox FastFlag allowlist when editing or writing profile flags. Android flags are stored in profiles and written through the existing helper or optional root path.

The Android Rust core applies a generic key-format check (ASCII letters, digits, and underscore, up to 256 bytes), plus JSON parsing, value validation, and size/entry limits. This is not a Roblox flag-name allowlist. These structural checks are intentionally retained so malformed data is not written.

The Roblox client may ignore flags it does not recognize. Removing a local allowlist cannot force the game to implement unsupported flags.

The upstream Android source is pinned in the `voidstrap` submodule.
