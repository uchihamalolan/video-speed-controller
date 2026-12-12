# Video Speed Controller for Safari

Change the speed of HTML5 videos in Safari with keyboard shortcuts or a draggable
on-video indicator. You can also jump forward or back, set a marker, remember
your last speed, and choose different defaults for individual sites.

This macOS port adapts [Video Speed Controller 0.11.2](https://github.com/igrigorik/videospeed/tree/f586f0ef97f82d41fa590730373fcc511db4d27f)
for Safari 18 and later. It reuses the original overlay, speed presets, and settings editor.

## Install with Userscripts

For everyday use, install the controller through the free **Userscripts** Safari
extension. It stays installed when you quit Safari or restart your Mac. You
don't need Xcode, a paid developer account, or Safari's unsigned extension mode.

1. Install [Userscripts for Mac](https://apps.apple.com/app/userscripts/id1463298887).
   Open the app and locate or choose your scripts folder.
2. Build the script from this repository with Node.js 24.15 or newer in the
   24.x series. If you already have the `.user.js` file, skip to step 3.

   ```sh
   git clone https://github.com/uchihamalolan/video-speed-controller.git
   cd video-speed-controller
   PUPPETEER_SKIP_DOWNLOAD=true npm ci
   npm run userscript
   ```

3. Copy **`release/userscripts/Video Speed Controller.user.js`** into the
   scripts folder from step 1. The build generates this file locally. Only
   this one file needs to go into Userscripts.
4. In **Safari → Settings → Extensions**, enable **Userscripts** and allow
   access to the sites where you watch videos. If you previously loaded the
   standalone Video Speed Controller extension, disable or remove it to
   avoid duplicate overlays.
5. Reload a video page. Press **D** to speed up by 0.1×, then **R** to reset
   to 1×. The indicator on the video should reflect both changes.

To update, pull the latest changes, run `npm ci` with the same environment
variable and `npm run userscript` again, then replace the file in your
scripts folder. Keep the same filename so Userscripts can find your saved
preferences. Reload open video tabs.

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

Run `npm test` and `npm run lint` for the JavaScript checks. After building,
run `node tests/e2e/validate-extension.js` to check the extension package.

## License

[MIT](LICENSE) · Copyright (c) 2014 Ilya Grigorik
