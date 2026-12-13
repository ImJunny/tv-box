# Frame TV Box

Frame is a keyboard-controlled movie browser built with Bun, Hono, Vite, React, Tailwind CSS, and TypeScript.

## Run locally

1. Install [Bun](https://bun.sh/) 1.2.16 or later and run `bun install`. If the Bun installer is unavailable, `npm install` also installs the dependencies.
2. Copy `.env.example` to `.env` and set `TMDB_READ_TOKEN` to your [TMDB API Read Access Token](https://www.themoviedb.org/settings/api). The app starts with a labeled sample catalog when the token is empty. Sample artwork uses the TMDB image CDN.
3. Run `bun run dev` and open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite proxies the catalog to Hono on port 3000. Vite requires Node.js 20.19+ or 22.12+.

Run `bun run build` to type-check and compile the project. Run `bun run start` to serve the built app and catalog from [http://127.0.0.1:3000](http://127.0.0.1:3000). Stop the development server before starting the production server.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys | Move focus within or between rows |
| Enter or Space | Select the focused control |
| Backspace or Escape | Exit playback, close details, clear the genre filter, or return home |

The keyboard adapter maps keys to six commands. A future remote adapter can import `dispatchCommand` from `src/navigation.ts` and emit `up`, `down`, `left`, `right`, `select`, or `back`. A remote that presents as a keyboard can use the existing key mapping.

Open **Search** to find movies by title. Type in the title field or use the on-screen keyboard with directional commands and Select. Press Down from the title field to reach the on-screen keys.

Open a movie and choose **Play sample** to test the player with the bundled, silent Afterglow clip. The controls pause or resume playback, skip ten seconds, cycle playback speed, and toggle the clip's English captions. Each movie opens the same sample. The movie details also link to TMDB's where-to-watch page.

The Hono server keeps the TMDB token server-side and uses weekly trending, regional now-playing, genre discovery, and movie title search. With an empty token, title search uses the sample catalog.
