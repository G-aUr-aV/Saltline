# Saltline leaderboard

The hosted edition serves the game and its leaderboard on one origin. The standalone HTML and static Sites ZIP have no leaderboard dependencies. No external keys or public names are needed.

## Rules

| Board | Best | Tie-break |
| --- | --- | --- |
| Firing range, 45 seconds | Most targets | Fewest shots |
| Holdout, per difficulty | Most points | Highest wave |
| Crossfire, per difficulty | Most eliminations | Fewest deaths |

Identical results share a rank. The board shows ten rows and your own result if it falls outside the top ten. Only completed, positive results are eligible. A Holdout player with points can finish early from the pause menu. Free practice, the tutorial and campaign never submit scores. A difficulty change during combat makes the round ineligible.

Opening the board sets a random, HTTP-only browser cookie for this endpoint. A digest identifies the owner in D1 and supplies a default callsign. A separate profile table holds an optional public alias. Saving a blank name removes the alias. Auto-save preferences live in browser storage. The database stores one best result per owner and board, plus the time achieved. Anyone with that browser profile can manage its entries. Clearing the cookie or letting it expire loses that ability. The API checks origin, format and score ranges. A modified game can still claim plausible scores. This implementation is intended for casual play.

## Build with ChatGPT Sites

1. Install game dependencies with `npm ci` and run `npm run build:online` at the game root.
2. For a static Site, prepare a separate Sites Vinext starter and install its locked dependencies. Use the existing project's hosting manifest in this staging directory. Keep the actual Site checkout and audience intact until the source workflow opens it. The staging directory needs no separate registration.
3. From the game root run `node online/prepare.cjs <staging-directory>`. Use a fresh starter or an existing Saltline staging copy. This replaces the starter page and layout, adds the Worker routes, installs the game assets and Drizzle migrations, and changes the hosting manifest from static to D1 with the binding `DB`.
4. In that directory run the Sites build helper or `npm run build`. For a new preview database apply the migration once, then start the loopback server.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_same_ogun.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_callsigns.sql
npm start -- --port 8647
```

5. Run `npm run test:leaderboard` from the game root against a disposable local database on port 8647. The HTTP checks run locally only. The Chrome test plays two timed rounds in separate profiles and removes its own scores. Set `CHROME` if required. Manually try a bot match and survival run, then check their difficulty filters.
6. With edit access, open the existing Site source using the Sites workflow. Check for any upstream changes before porting the verified starter sources. Replace the old static build output with the new Worker build. Exclude dependencies, preview state and local test data from publication. Use the same project and audience for the version and deployment. Sites runs the production migration separately. Verify posting and removal on that URL.

For future schema changes, edit the schema and generate a new migration with `npm run db:generate` in the starter. Retain the SQL, snapshot and journal alongside the schema here. Do not edit already applied migrations.
