# Music

## Overview

**Release pending.** Music has no entry in the signed catalog. The public
Aides 0.8.1 build (19) has no MusicKit support, so it cannot browse your
library or change playlists, even with an active Apple Music subscription.

The following guide describes the component in a test workspace with a
MusicKit-enabled host. Music handles library metadata on a Mac you choose.
It cannot play, download or distribute music.

## Features

- From a chat in the same Area, choose **+ → Open a component…**. Find
  **Music** and select **Open in component**. This shortcut opens the
  authorized View. It does not fetch tracks, start playback, change
  playlists or send library data to chat.
- Browse or search songs, albums, artists and playlists. Opening the View
  sends no library query.
- Follow an artist to their albums or inspect the entries in an album or
  playlist. Music videos appear as metadata only.
- Use **Show in Music** to locate a selected item on the Mac when a safe
  detail link is available.
- Create an empty private playlist or add one song to an editable playlist.
  Each change requires review. Music cannot remove entries, overwrite a
  playlist or change its visibility.

## Getting started

Use these steps only in an authorized test workspace with Music configured
and a signed host that supports MusicKit.

1. On the selected Mac, sign in to Music and check **Music → Settings →
   General → Sync Library**.
2. Add Music to an Area. Choose the Mac for **Apple Music Library**. Allow
   **List items** or **Search** to find entries and **View details** to
   inspect them.
3. Answer the system prompt on the selected Mac, even when you use a paired
   device. Credentials stay with the host app on that Mac. Never paste
   passwords, tokens or developer keys into the component.
4. In the Music View, choose a category and select **Browse library** or
   enter a search term. Select a result and choose **Show details**.

## Examples

- **Check an album.** Choose **Artist**, search for an artist in your
  library, then open an album to see its track list. You can do this with
  read-only access.
- **Start a playlist.** Enter “Evening walk” as the playlist name. Choose
  **Create playlist** and check the name in the Aides approval sheet before
  approving the empty private playlist.
- **Add a song.** Select a song, then inspect the destination playlist.
  Choose **Add to playlist** and check the song, artist, destination and
  visibility. Anyone with access to a public playlist may see the change.
  After approval the selected Mac checks the result against the library.
  Read the playlist again before making another change.

## Requirements

- The 1.1.0 candidate requires Aides 0.8.3 or later with Apple v1 and
  chat summary v1 support on both the client and server. The selected Mac
  also needs a signed build of Aides with
  [MusicKit](https://developer.apple.com/help/account/services/musickit/)
  enabled. The component alone cannot enable MusicKit.
- An online Mac in a [supported country or region](https://support.apple.com/en-us/118205)
  with an active Apple Music subscription and [Sync Library](https://support.apple.com/en-us/118285)
  enabled, even for browsing. Local files or iTunes Match alone do not qualify.
- To add a song, the Mac must verify the playlist’s current revision,
  visibility, edit access and full track order. Playlists with more than
  250 entries remain read-only.

## Permissions

Only the interactive View can use the selected library. The Mac sends
requests, including any search term, to Apple Music. The workspace returns
limited metadata to the View. Item references expire and apply only to
that source and session. Music has no account store, dataset, scripts,
background tasks or model operations. Chat provides navigation only.
Disconnecting or uninstalling the component leaves your Apple Music playlists intact.

For read-only use, leave **Open**, **Create a playlist** and **Append items**
off. Opening an item in Music requires separate approval. Grant playlist
creation and appending independently. Appending also needs **View details**
and either **List items** or **Search**.

### Recover safely

- **Access denied or revoked.** Check Area permissions and sign-in on the
  selected Mac. Review or revoke Aides access in
  [System Settings → Privacy & Security → Media & Apple Music](https://support.apple.com/guide/mac-help/mchl211c911f/mac).
  After restoring access or changing accounts, choose the source again.
- **Unavailable.** Check the selected Mac, network, build, region,
  subscription and library settings. The message alone cannot identify
  which requirement failed.
- **Expired or changed.** Refresh the library and select the exact item
  again. Never resolve a conflict by choosing a namesake.
- **Unconfirmed change.** Apple Music may take time to reflect a change.
  Check the receipt and library before trying again. Aides does not
  automatically repeat the request.

## Development

Use Node.js 24.12 or later and the [pinned component tools](.github/workflows/check.yml) with `chatSummary` v1 support. Set `AIDES_COMPONENT_CLI` to the absolute path of `cli/index.mts` in that checkout. Use the same revision for package and publication checks. The recent tracks tests run outside the package.

~~~sh
export AIDES_COMPONENT_CLI="${AIDES_COMPONENT_CLI:?Set the absolute path to the workflow CLI}"
node "$AIDES_COMPONENT_CLI" publication check
node "$AIDES_COMPONENT_CLI" publication check --version 1.1.0
for step in inspect validate locales test package; do node "$AIDES_COMPONENT_CLI" "$step"; done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test 'test/**/*.test.{js,mjs,cjs,ts,mts,cts}'
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
unzip -t dist/*.zip
~~~

The [recent tracks contract](test/recent-tracks.mts) is a development
experiment with synthetic data only. Run `node --test test/recent-tracks.test.mjs`
with the CLI set as above. Each run uses a disposable binding, a UTC range
and a page number. Changing the binding discards the scan. A live status
never counts as a recorded play. Last.fm is unavailable. The archive has no
such connection, credentials or history interface. Do not supply an API key
or use real listening data. Commercial use, display, retention, model use
and distribution still require review.

Use synthetic metadata only. Keep fixtures and development tools outside
the runtime directory. Install development ZIPs only in a disposable debug
workspace. Production installation requires the signed Aides catalog.
GitHub Releases are for release notes only.

## Contributing

Follow the [contribution guide](CONTRIBUTING.md) and the
[development checklist](AGENTS.md). Update the [changelog](CHANGELOG.md)
and synthetic tests when behavior changes.

## License

[MIT](LICENSE). Retain the copyright and permission notice in copies.
