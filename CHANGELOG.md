# Changelog

All notable changes to this extension are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Copy-to-clipboard button on the output field of the Encrypt/Decrypt panel
  and the Base64 panel.

## [0.0.2] - 2026-06-03

### Changed

- Renamed the extension package to `mulesoft-secure-properties` to resolve a
  Marketplace naming conflict.

### Added

- GitHub Actions workflow that builds, patch-bumps the version, packages the
  VSIX, and publishes a GitHub Release on every push to `main`.

## [0.0.1] - 2026-06-03

### Added

- Encrypt/Decrypt panel supporting AES, Blowfish, DES, DESede and RC2 across
  CBC/CFB/ECB/OFB modes, fixed or random IV, and optional `![...]` wrapping.
- Editor integration: encrypt or decrypt a selected value directly in `.yaml`
  or `.properties` files via the right-click menu.
- Named key store (e.g. DEV/UAT/PROD presets) backed by VS Code SecretStorage.
- Settings panel for managing saved keys (add/edit/delete/show-hide).
- Base64 encode/decode utility panel.
- Test suite verifying byte-for-byte compatibility against 56 ground-truth
  vectors generated from MuleSoft's own runtime jars.
