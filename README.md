# Music

Music connects to the Apple Music library on a Mac you choose. The component handles metadata only. It does not play, download or distribute music.

## Connect a library

1. Use Aides 0.8.1 or later with Apple host capability v1 on the client and server. Install Music from the signed Aides catalog. The selected Mac also needs a signed build of Aides with [MusicKit](https://developer.apple.com/help/account/services/musickit/) enabled. The component alone cannot enable it.
2. Check [Apple Music availability in your country or region](https://support.apple.com/en-us/118205). On the selected Mac, sign in to Music with an active Apple Music subscription and check **Music → Settings → General → [Sync Library](https://support.apple.com/en-us/118285)**. Aides needs both the subscription and a synced library, even for browsing. Local files or iTunes Match alone do not qualify.
3. Add Music to an Area. Choose the Mac for **Apple Music Library**. Allow **List items** or **Search** to find entries, then **View details** to inspect them. Leave **Open**, **Create a playlist** and **Append items** off for read-only access.
4. Choosing the source lets Aides check access. Respond to the system prompt on the selected Mac, even when working from a paired device. Credentials stay with the host app on that Mac. Never paste passwords, tokens or developer keys into the component.

Opening the View sends no query. Browse songs, albums, artists or playlists, or search within one category. The selected Mac sends the request, including any search term, to Apple Music. The workspace returns a limited set of metadata to the View. Choose a result to inspect its details. An artist can lead to albums, and albums and playlists can show their entries. Use **Show in Music** with separate approval to locate an item on that Mac when a safe detail link is available. Music videos are metadata only.

## Review a playlist change

- Grant creation separately. Review the proposed name before approving a new empty private playlist.
- Grant **Append items** separately alongside **View details** and either **List items** or **Search**. Select one song and inspect the destination playlist. It must be editable and have a current revision. Review the song, artist, playlist and visibility before approving the addition. A playlist can be public. People who have access may see the change.
- The target verifies the result against the library. Read the playlist again before another change. A playlist stays read-only if the Mac cannot verify its visibility, edit access or full track order. This includes playlists with more than 250 entries. No operation removes entries, overwrites playlists or changes visibility.

## Recover safely

- **Access denied or revoked.** Check Area permissions and sign-in on the selected Mac. Review or revoke Aides access in [System Settings → Privacy & Security → Media & Apple Music](https://support.apple.com/guide/mac-help/mchl211c911f/mac). After restoring access or switching accounts, choose the source again.
- **Unavailable.** Check the selected Mac and its network, build, subscription and library settings. Service availability can vary by region. This message alone cannot establish which condition failed.
- **Expired or changed.** Refresh the library and select the exact item again. Never resolve a conflict by choosing a namesake.
- **Unconfirmed change.** Apple Music may take time to reflect a change. Check the receipt and library before considering another write. Aides does not automatically repeat the request.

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
