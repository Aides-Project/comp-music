# Music

Music connects to the Apple Music library on a Mac you choose. The component handles metadata only. It does not play, download or distribute music.

## Connect a library

Install the signed component in Aides 0.8.1 or later. Both client and server need Apple host capability v1. Add Music to an Area, select a Mac for **Apple Music Library** and grant only the actions you need. Start with **List items**, **Search** and **View details** for read-only access. Approve system access on the selected Mac. Aides needs a compatible signed build with MusicKit enabled, an active Apple Music subscription, Sync Library and network access. Never enter an Apple password into the component.

Opening the View sends no query. Browse songs, albums, artists or playlists, or search within one category. The selected Mac sends the request to Apple Music. Choose a result to inspect its details. An artist can lead to albums, and albums and playlists can show their entries. Use **Show in Music** with separate approval to locate an item on that Mac when a safe detail link is available. Music videos are metadata only.

## Review a playlist change

- Grant creation separately. Review the proposed name before approving a new empty private playlist.
- Grant additions separately. Select one song and inspect the destination playlist. It must be editable and have a current revision. Review the song, artist, playlist and visibility before approving the addition. A playlist can be public. People who have access may see the change.
- The target verifies the result against the library. Read the playlist again before another change. A playlist too large to verify remains available for browsing. No operation removes entries, overwrites playlists or changes visibility.

## Recover safely

On denial, check Area permissions and Music access on the selected Mac. If the Mac goes offline, reconnect to that device. If a selection expires or changes, refresh and select the item again. Never resolve a conflict by choosing a namesake. If an approval or write was interrupted, check the receipt and the library before deciding whether another attempt is needed.

The component has no account store, dataset, scripts, background tasks, chat or model operations. Item references are temporary and scoped to the authorized source and session. Unbinding or uninstalling Music does not remove your Apple Music playlists.

## Development

Use Node.js 24.12 or later. Run these checks in a clean checkout.

~~~sh
git clone https://github.com/Aides-Project/components.git .aides-tools
git -C .aides-tools checkout --detach "$(awk -F@ '/uses: Aides-Project/{print $2}' .github/workflows/check.yml)"
export AIDES_COMPONENT_CLI="$PWD/.aides-tools/cli/index.mts"
for step in inspect validate locales test package; do node "$AIDES_COMPONENT_CLI" "$step"; done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test 'test/**/*.test.{js,mjs,cjs,ts,mts,cts}'
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
unzip -t dist/*.zip
~~~

Use synthetic metadata only. Keep fixtures and development tools outside the runtime directory. Development ZIPs can be installed only in a disposable debug workspace. Production installation requires the signed Aides catalog.
