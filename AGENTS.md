# Developing Music

- Read the README, changelog, tests and Apple v1 route table from the workflow pin before editing. Keep the four references in check.yml, release.yml and showcase.yml aligned and use the same checkout for local validation.
- Keep the Apple Music connector View-only. Use only the six approved host operations and the selected Apple resource. Never request credentials, raw paths, playback, audio, images, lyrics, background sync, model access or scripts. Keep metadata ephemeral. Do not infer account identity from names.
- Only the host can grant access on the target Mac, resolve item handles, request approval or verify a change. Require a fresh selection after denial, revocation or a conflict. Check uncertain outcomes before any new write.
- Use English source messages and Simplified Chinese translations. Keep actions and reviewed values independent of display language. Test partial translations and empty, denied, unavailable and read-only states.
- Update the changelog and synthetic tests with any behavior change. Run the README checks and verify the archive in an isolated debug workspace before review. Never use personal data or system grants for automated tests. Publishing and changes to real data need separate authorization.
