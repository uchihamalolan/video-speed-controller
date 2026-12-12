# Updating the Chrome source

The Safari port starts from a byte-for-byte copy of `src/` and `manifest.json`
from [igrigorik/videospeed](https://github.com/igrigorik/videospeed). The
[lock file](../upstream.lock.json) records the exact commit, upstream package
version, and SHA-256 fingerprint of those files. The initial commit
`f586f0e` includes fixes after the upstream `v0.11.2` tag. The version
number alone cannot identify this snapshot.

## Where changes belong

| Path                           | Purpose                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `upstream/`                    | Pristine Chrome files. Update these only with the sync command.                                            |
| `safari/src/userscript.js`     | Userscripts storage, panel, and keyboard shortcut.                                                         |
| `safari/src/utils/`            | WebExtension API selection and cross-world event decoding.                                                 |
| `patches/`                     | One unified diff per upstream file that needs a Safari change.                                             |
| `build/safari/`                | Disposable working copy used by the bundler, lint and tests.                                               |
| `scripts/build-userscript.mjs` | Packages the extension UI and runtime as one userscript.                                                   |
| `tests/safari/`                | Tests the built script with simulated Userscripts storage and tests sync against a disposable Git history. |

Run `npm run prepare:safari` to inspect the assembled sources. Every build
verifies the snapshot, copies it to `build/safari/`, applies the patches in
filename order with Git, and adds the files from `safari/src/`. An adapter
whose name conflicts with an upstream file stops the build.

## Automatic updates

Every Monday at 04:17 UTC, the check compares the latest stable GitHub release
with the pinned upstream version. On the same major and minor, patch releases
appear in the run summary. Use **Actions → Check Chrome releases → Run workflow**
on main with the patch option selected to request one. A newer series such as
0.12.x after 0.11.x qualifies automatically, including its latest patch.

The workflow checks for a previous PR for that tag, tests patch application,
updates the snapshot and sets the Safari package and lockfile to the exact
upstream version. If a patch fails, review the failed run and follow the
manual procedure below. No PR is opened for an incompatible snapshot.

The repository must allow GitHub Actions to create PRs. The bot never
approves or merges them. If GitHub asks for approval to run workflows on
a bot PR, approve the checks and review the results before merging.
Only a merged PR from github-actions[bot] in this repo with the matching
`sync/upstream-vX.Y.Z` branch and version triggers automatic publication.
The release job checks out the merge commit, runs verification, then creates
the tag and publishes the file in the same run. This avoids relying on a
bot-created tag to trigger a second workflow. Existing tags are never moved.

## Pull in an update manually

Use a full local Git clone of the Chrome project. The default path is
`../videospeed`. The sync command reads committed objects without touching
that clone's checkout or contacting GitHub. Normal builds and tests work
without the clone.

1. Start a branch in the Safari repo. Update tags in the Chrome clone and
   preview the highest stable `vX.Y.Z` tag containing the pinned commit on a newer major or minor series.

   ```sh
   git switch -c update/chrome-source
   git -C ../videospeed fetch origin --tags
   npm run sync-upstream -- --check
   ```

2. Review the printed changes. To apply the same selection and run all checks,
   use the following commands.

   ```sh
   npm run sync-upstream
   git status --short
   git diff -- upstream.lock.json upstream/
   npm run verify
   ```

   To select a specific newer tag or commit, including a patch release, use
   `npm run sync-upstream -- --repo /path/to/videospeed --ref <tag-or-sha>`.
   Add `--check` for a preview. A downgrade, unrelated history, edited
   snapshot, failed patch or adapter collision stops the sync before the
   tracked files are replaced.

3. Review changes to upstream dependencies, tests, build scripts and licenses
   in the printed diff summary. Port relevant changes separately. The sync
   command only updates `upstream/` and its lock file. Safari release versions,
   test suites and workflows are maintained in this repo.

4. In Safari, test one copy at a time. Check the overlay, keyboard shortcuts,
   preset panel, settings save and a page reload. For the standalone extension,
   check the toolbar and site permissions as well. Submit the snapshot, pin,
   patches and any test changes together in a pull request. Publishing a new
   Safari version is a separate [release step](../README.md#publish-a-release).

## Handling a patch conflict

Git reports the affected path and failed hunk. Compare the old and new versions
in the Chrome clone, for example with
`git -C ../videospeed diff <old-sha> <new-sha> -- src/ui/popup/popup.js`.
Check whether upstream already solved the problem. Drop an obsolete patch or
recreate it against the new source and repeat the preview.

To regenerate a single patch, use a scratch checkout of the target Chrome
commit and make the Safari edit there. From the Safari repository, run

```sh
git -C /path/to/scratch diff --no-color -- src/ui/popup/popup.js > patches/popup.patch
```

Verify the patch contains only the intended changes before syncing.
The popup and options editor share markup with the original extension.
A clean patch application alone cannot prove those controls still work.
`npm run verify` runs lint, the unit and integration suites, package validation,
and the Safari-specific tests against the generated download.
