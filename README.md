# Video Speed Controller for Safari

This macOS port uses the original popup, settings editor, keyboard shortcuts and
draggable overlay from [Video Speed Controller 0.11.2](https://github.com/igrigorik/videospeed/tree/f586f0ef97f82d41fa590730373fcc511db4d27f)
under the MIT license. It targets Safari 18 or later for MAIN-world content
scripts. Native Safari verification is pending.

## Run on a Mac

Install Xcode and Node.js 24.15 or newer in the 24.x series. Open Xcode once
to finish installation. From the repository directory run

```sh
PUPPETEER_SKIP_DOWNLOAD=true npm ci
npm run safari
```

The command builds the extension in `dist/` and uses Apple's Safari Web
Extension Packager to generate and open a macOS project in `safari/`.
Subsequent runs reuse the project. Select the app scheme and My Mac in Xcode,
choose your signing team for both targets if required, and press Command-R.
For an unsigned development build, enable developer features in Safari's
Advanced settings and allow unsigned extensions in Developer settings.

Enable Video Speed Controller in Safari > Settings > Extensions, grant access
to the video site and any embedded player hosts, then reload the tab.
Check the overlay, S/D and R shortcuts, toolbar presets, and settings persistence
after a reload. Safari stores these preferences on the current device.

Use `npm run build` followed by another Xcode run after editing the extension.
Run `npm test` and `npm run lint` for the JavaScript checks.

## Features

- **Universal** - controls HTML5 media on permitted HTTP and HTTPS sites: YouTube, Netflix,
  Coursera, podcasts, etc.
- **Video and audio** - controls both `<video>` and `<audio>` elements.
- **Fine-grained speed** - 0.07x to 16x in configurable increments.
- **Per-site speed rules** - set a default playback speed for specific domains
  (e.g., always 2x on lecture sites).
- **Per-site disable** - turn off the controller on sites where you don't
  want it.
- **Remember speed** - optionally persist your last speed across sessions
  and tabs.
- **Speed fightback** - automatically re-applies your chosen speed when a
  site's player tries to reset it.
- **Draggable overlay** - reposition the on-video speed indicator anywhere
  you like.
- **Fully customizable shortcuts** - remap every key, add modifier combos
  (Ctrl, Shift, Alt), create multiple preferred-speed toggles.
- **Custom controller CSS** - style or reposition the overlay with your own
  CSS rules.

## Default keyboard shortcuts

- **S** - decrease playback speed
- **D** - increase playback speed
- **R** - reset playback speed to 1.0x
- **Z** - rewind video by 10 seconds
- **X** - advance video by 10 seconds
- **G** - toggle between current and preferred speed
- **V** - show/hide the controller
- **M** - set a marker at current position
- **J** - jump back to the previously set marker

All shortcuts are fully customizable in the extension's settings page. You can
reassign keys, add modifier combinations, and define multiple preferred-speed
shortcuts with different values for quick toggling. Click **Add New** in
settings to create additional bindings. Refresh the page after making changes
for them to take effect.

## License

(MIT License) - Copyright (c) 2014 Ilya Grigorik
