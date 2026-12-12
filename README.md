# Video Speed Controller for Safari

Change the speed of HTML5 videos in Safari with keyboard shortcuts or a draggable
on-video indicator. You can also jump forward or back, set a marker, remember
your last speed, and choose different defaults for individual sites.

[![Download for Safari](https://img.shields.io/badge/Download_for_Safari-.user.js-0969da?style=for-the-badge&logo=safari&logoColor=white)](https://github.com/uchihamalolan/video-speed-controller/releases/latest/download/Video-Speed-Controller.user.js)

For Safari 18 or later on Mac. The download works with the free **Userscripts**
extension and stays installed after you quit Safari or restart your Mac.

## Install with Userscripts

1. **Install [Userscripts for Mac](https://apps.apple.com/app/userscripts/id1463298887)** from the App Store.
   Open the app and locate or choose your scripts folder.
2. **[Download Video-Speed-Controller.user.js](https://github.com/uchihamalolan/video-speed-controller/releases/latest/download/Video-Speed-Controller.user.js)**.
   In Finder, move the downloaded file from Downloads into your scripts folder.
3. **Enable Userscripts** in Safari → Settings → Extensions. Allow access to
   the websites where you watch videos, then reload a video page.

Press **D** to speed up by 0.1× and **R** to reset to 1×. The indicator on
the video should change with each keypress. Press **Option–Shift–V** for
presets and settings.

**Updating?** Download the latest file using the same button and replace
your existing copy. Keep its original filename so Userscripts can find your
saved preferences. If you previously built the script yourself, keep the
name `Video Speed Controller.user.js` with spaces. Reload open video tabs.

## Use the controller

Drag the speed indicator to reposition it. Hover over it for speed and seek
buttons, or double-click it to reset playback speed.

**Right-click the indicator or press Option–Shift–V** to open the in-page
panel. Choose a speed preset or click the gear for settings. Press **Esc**
to close the panel. The shortcut also works when the indicator is hidden.
The Userscripts version puts these controls on the page, so you won't see
a separate Video Speed Controller toolbar button.

| Key            | Default action                                                  |
| -------------- | --------------------------------------------------------------- |
| S / D          | Decrease / increase speed by 0.1×                               |
| R              | Reset to 1×                                                     |
| G              | Toggle between the current speed and the preferred speed (1.8×) |
| Z / X          | Rewind / advance 10 seconds                                     |
| V              | Hide or show the indicator                                      |
| M / J          | Set a marker / jump back to it                                  |
| Option–Shift–V | Open or close the Userscripts panel                             |

In **Settings**, customize the playback shortcuts, enable **Audio support**
for audio players, or turn on **Remember playback speed**. Under **Advanced**,
set per-site speeds, disable the controller on specific domains, or customize
the overlay's appearance. Click **Save** and reload the affected tabs.

### Troubleshooting

- **No overlay?** Check that Userscripts and the script are enabled. For an
  embedded player, grant access to both the page and the video host, then
  reload. Click inside the player before using shortcuts. The panel controls
  media in the focused frame.
- **Two overlays?** Run only one copy. Check both the Userscripts folder
  and Safari's Extensions settings.
- **Switching from the standalone extension?** The two versions store settings
  separately. Before removing the old copy, use the dropdown beside **Save**
  to export its settings. Import the file from the same menu in Userscripts.

## Build from source

For contributors, install Git and Node.js 24.15 or newer in the 24.x series.
From the repository directory, run

```sh
PUPPETEER_SKIP_DOWNLOAD=true npm ci
npm run userscript
```

The build creates `release/userscripts/Video Speed Controller.user.js`.
Copy that file into your Userscripts folder to test local changes. Generated
files are excluded from Git.

### Keep up with the Chrome extension

Every Monday, [Check Chrome releases](https://github.com/uchihamalolan/video-speed-controller/actions/workflows/sync-upstream.yml)
checks the latest stable upstream release. A new minor or major series opens a
sync PR if the patches apply. For a patch on the current series, use **Run
workflow** and select **Include the latest stable patch**.

Review the changes and checks before merging. The release workflow verifies
the merged sync commit, tags it with the upstream version, and publishes the
download. Regular pull requests do not publish releases.

The original Chrome source lives in `upstream/`. Safari additions live in
`safari/src/` and compatibility edits in `patches/`. With a local clone of
the original repository at `../videospeed`, run `npm run sync-upstream -- --check`
to preview an update. See [Updating the Chrome source](docs/upstream.md)
for the sync procedure and how to handle conflicts.

### Publish a release manually

Update the version in `package.json` and `package-lock.json`, commit the
changes and push the commit to `main`. From that commit, run

```sh
tag="v$(node -p "require('./package.json').version")"
git tag "$tag"
git push origin "$tag"
```

[GitHub Actions](https://github.com/uchihamalolan/video-speed-controller/actions/workflows/release-userscript.yml)
checks the tag against the package version, runs lint and tests, and builds
the script. It publishes `Video-Speed-Controller.user.js` as a GitHub Release
asset. The download button always points to the latest release.

## Standalone extension for development

To test the Safari toolbar popup, disable the userscript and run `npm run build`
after installing dependencies. In Safari → Settings → Advanced, enable
**Show features for web developers**. Under **Developer**, choose
**Add Temporary Extension**, authenticate if prompted, and select `dist/`.
Enable Video Speed Controller in **Extensions**, grant site access, and
reload the page. [Safari removes temporary extensions](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension)
after 24 hours or when you quit Safari.

For a native macOS app build, install and open full Xcode once, then run
`npm run safari`. This builds `dist/` and opens the generated project in
`safari/`. Select the app scheme and **My Mac**, choose a signing team for
both targets if needed, and press Command–R. For an unsigned build, enable
**Allow unsigned extensions** in Safari's Developer settings. When Xcode's
packaging tools are unavailable, the command builds a ZIP in `release/`
for temporary installation.

Run `npm run verify` for lint, tests, the Userscripts build, and package validation.

## License

This macOS port adapts [Video Speed Controller 0.11.2](https://github.com/igrigorik/videospeed/tree/f586f0ef97f82d41fa590730373fcc511db4d27f)
under the [MIT License](LICENSE). Copyright (c) 2014 Ilya Grigorik.
