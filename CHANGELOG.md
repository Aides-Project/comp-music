# Changelog

## Unreleased

- Explain the MusicKit build, subscription, Sync Library and regional availability requirements in English and Simplified Chinese. Guide users through a permission check or an unconfirmed change on the selected Mac.
- Match the native playlist checks in the connector. A verified write must target an editable playlist, and a newly created playlist must be private.
- Test that the six View operations reject account and storefront overrides, media requests and raw Apple response fields.

## 1.0.0

- Declare six View-only Apple Music operations for Aides 0.8.1 and later. Limit results to library metadata and verified outcomes.
- Add a bilingual native View with explicit browsing, selection, detail navigation and playlist review. Keep read-only access separate from opening Music and editing playlists.
- Keep review and cancellation labels in the trusted Aides approval sheet. Check both dictionaries for unused labels.
