# Changelog

**Release pending.** The public Aides build lacks MusicKit support. Music has no signed catalog entry.

## 1.1.0

### Added

- Open the authorized Music View from chat in the same Area. The shortcut never reads tracks, plays music or changes a playlist.
- Keep library metadata in the View. The English and Simplified Chinese empty states explain this boundary.

### Upgrade

- Require Aides 0.8.3 or later with chat summary v1 and Apple v1 support. MusicKit, subscription and system permission requirements still apply.

## 1.0.0

### Added

- Add an English and Simplified Chinese Music View for browsing a library, selecting items, opening details and reviewing playlist changes.
- Limit six Apple Music operations to the interactive View. Keep browsing, searching and viewing details separate from opening Music, creating a playlist and adding a song.

### Improved

- Explain the MusicKit build, subscription, Sync Library and regional requirements in both languages. Guide users through permission checks and unconfirmed changes on the selected Mac.
- Check both language dictionaries for unused labels.

### Security

- Keep review and cancellation controls in the trusted Aides approval sheet.
- Return only library metadata and verified outcomes. A playlist change must target an editable playlist, and the selected Mac must confirm that a new playlist is private.
- Test that all six operations reject account and storefront overrides, media requests and raw Apple response fields.
