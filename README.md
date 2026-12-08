# Advice

A little wisdom, one roll at a time. Roll the dice for a fresh piece of advice, keep the ones you like, and share them. It installs like a regular app and works offline.

**Live site:** https://vanelled.github.io/Basic-Advice-generator-app/

![Advice app in light mode](screenshots/desktop-light.png)

| Dark mode | On a phone |
| --- | --- |
| ![Advice app in dark mode](screenshots/desktop-dark.png) | <img src="screenshots/phone-light.png" alt="Advice app on a phone" width="260" /> |

## Features

- **New advice:** tap the dice or press <kbd>Space</kbd>. The same advice never shows twice in a row.
- **Favorites:** tap the heart to save advice, then open your saved list from the bookmark at the top.
- **Copy & share:** copy the advice, or share it through your phone's share menu.
- **Light & dark mode:** follows your device setting, with a toggle to switch.
- **Installable:** add it to your home screen or desktop like a regular app.
- **Works offline:** advice you've already seen and your favorites are kept on your device.
- **Accessible:** real buttons with labels, keyboard support, screen-reader announcements, and reduced motion when your device asks for it.

## Install it

- **Chrome, Edge or Android:** open the live site and click **Install** at the top (or the install icon in the address bar).
- **iPhone or iPad:** open the live site in Safari, tap **Share**, then **Add to Home Screen**.

## Built with

- HTML, CSS and plain JavaScript — no frameworks, no build step
- A service worker and web app manifest (Progressive Web App)
- [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Inter](https://fonts.google.com/specimen/Inter) fonts
- Advice from the [Advice Slip API](https://api.adviceslip.com)

## Run it locally

The service worker needs a web server, so open it through one instead of double-clicking the file:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Author

Akem Vanelle — [GitHub @VanelleD](https://github.com/VanelleD) · [Twitter @akem_vanelle](https://twitter.com/akem_vanelle)

Originally built as a [Frontend Mentor](https://www.frontendmentor.io) challenge, then redesigned from scratch.
