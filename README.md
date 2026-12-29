# Three Strikes

Name the restaurant from the matchbook. How far can you get?

## Run it

    npm install
    npm run dev

Then open http://localhost:3000. `npm test` checks the game rules.

## Where things are

- `game/config.ts`: lives, number of choices and the difficulty ladder
- `game/matchbooks.ts`: the restaurants, their answers, and the levels each one is used for
- `matchbook-photos/`: your original photos
- `scripts/covers.mjs`: how each photo is trimmed, blurred and cropped. Run `npm run covers` after changing it.
- `matchbook-art/`: the finished pictures. The server sends them one at a time, so keep them out of `public/`.
- `game/answers.ts`: spelling and typo rules for free type
- `game/run.ts`: rounds, scoring and lives
- `game/view.ts`: what the browser is told about a run, without the answer
- `app/actions.ts`: what the browser can ask the server to do
- `server/`: the database, and the checks on names and handles
- `components/`: one file per screen, plus the matchbook cover
- `game/taps.ts`: the buttons counted after a game
- `game/message.ts`: the text "Share the game" sends
- `components/shareCard.ts`: draws the story-sized picture people share. Its web address is `SHARE_ADDRESS` in `game/config.ts`.
- `app/globals.css`: colors and layout

## Fresh matchbooks

Each phone gets a random ID in a cookie, and the database keeps which matchbooks that phone has been shown.
New games deal the ones it hasn't seen first, then the ones it saw longest ago. The ID isn't linked to a name or score.

## Leaderboard

A right answer earns 70 points in free type, plus 30 if it took under 15 seconds. In multiple choice it earns 85, plus 15 if it took under 8. A 15-round game tops out at 1,500.
The points, the timers, and how close a misspelling has to be are all in `game/config.ts`.

Scores are saved in `data/leaderboard.db` on this computer. The server checks answers and counts the score.
Free type and Multiple choice each have their own leaderboard.
Every finished game counts toward the percentile, including repeat games. Posting a name only decides who can be on the top 10.
Games left partway don't count.

    npm run scores              # list every score with its number
    npm run scores delete 12    # delete score number 12, from the percentile too
    npm run scores samples add     # fill both leaderboards with made-up scores
    npm run scores samples remove  # take the made-up scores out again

## Who's playing

    npm run players            # games started and finished each day, and what players press afterwards
    npm run players:online     # the same for the live game

The buttons after a game, such as "Share the game", are counted once per game. Made-up scores are left out.

## Online

The game runs on Vercel, and its scores are in a Turso database. The two leaderboards, on this computer and online, are separate.
`.env.online` holds the key to the online one. Keep it private.

    npx vercel deploy --prod           # put your latest changes online
    npm run scores:online              # list every online score with its number
    npm run scores:online delete 12    # delete online score number 12

`.vercelignore` lists what stays on this computer, such as your original photos.
