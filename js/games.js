/* Fjordlys Games — the games. One entry per game: the home page carousel reads this list, and each game gets its own page.
   After editing, run:  node _brand/tools/build-games.mjs   (it writes games/<slug>.html and updates the sitemap).
   Leave a field empty ('' or []) and it simply does not appear. */
export const GAMES = [
  {
    slug: 'first-game',          // the page address: games/first-game.html (lowercase letters, numbers, dashes)
    title: 'First game',         // the real title when it is announced
    status: 'In development',
    summary: 'Our first game. We are not ready to show it yet.',
    description: [],             // paragraphs for the game page
    cover: '',                   // 16:9 image, path from the site root, e.g. 'assets/games/first-game/cover.jpg'
    screenshots: [],             // paths from the site root
    trailer: '',                 // a link to the trailer video
    steamUrl: '',                // the Steam store page: shows "Wishlist on Steam"
    genre: '',
    platforms: '',               // e.g. 'Windows, Steam Deck'
    release: '',                 // e.g. '2027'
  },
];
