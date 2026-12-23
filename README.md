# Music

Music connects to the Apple Music library on a Mac you choose. The component handles metadata only. It does not play, download or distribute music.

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
