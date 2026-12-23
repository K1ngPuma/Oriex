# Oriex home page

Plain HTML, no build step. Netlify serves this folder as it is.

- `index.html` is the whole page. Checkout and Facebook links go in the `LINKS` block near the top.
- `thanks.html` is where Square sends buyers after checkout.
- `assets/avatar.jpg` is the armor image the moving avatar is made from. `assets/mask.png` tells the animation where the body is.
- `assets/oriex-avatar.gif` and `assets/oriex-avatar-small.gif` are looping versions for social posts. The page doesn't load them.
- `carrd/embed-1.html` and `carrd/embed-2.html` are the same page split in two for Carrd (16,384 characters per embed). Paste both as Embed, Hidden, Body End, in that order. Pictures and the animation load from this repo.
