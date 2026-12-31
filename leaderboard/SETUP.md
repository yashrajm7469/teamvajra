# Shared leaderboard for Vajra Sprint

**You can race immediately.** With the included settings, times stay in the current browser. To let players on different devices compete, run the service below once. GitHub Pages serves the website, a Cloudflare Worker receives scores, and the D1 database keeps the fastest time per driver in each weather mode.

## What to use

| File | Where it goes |
| --- | --- |
| `schema.sql` | Cloudflare D1 console |
| `worker.mjs` | Cloudflare Worker code editor |
| `../js/config.js` | The website's `js` folder on GitHub |

The HTML downloads are self-contained copies. Use the extracted GitHub package for this setup. You need access to your GitHub Pages repository and your own Cloudflare account. No team or player account passwords go in the code.

## 1. Publish the website

Follow [the GitHub steps in the website README](../README.md). Find your published web address. If it is `https://yourname.github.io/team-vajra/`, the **origin** you need is `https://yourname.github.io`. Omit the repository path and the final slash. If you use a custom domain, use its exact HTTPS origin.

## 2. Create the database

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/), open **D1 SQL Database** and create a database named `vajra-times`.
2. Select the new database and open **Console**. Copy the SQL statements from [schema.sql](schema.sql) into the console and execute them. If the console expects one statement at a time, run the four statements in order. You can repeat the setup without deleting scores.
3. Run the following query. A new database should return zero.

```sql
SELECT COUNT(*) FROM vajra_best;
```

## 3. Connect a Worker

1. Go to **Workers & Pages** and create a Worker with a starter script. Choose a name such as `vajra-rankings`. Deploy the starter so you can configure the Worker.
2. In the Worker's **Bindings** tab, add a **D1 database** binding. The variable name must be exactly `DB`. Select `vajra-times` and save the binding.
3. In the Worker's code editor, replace the starter script with the entire contents of [worker.mjs](worker.mjs). Replace the value of `SITE` near the top with the origin from step 1. Keep the quotes.

```js
const SITE = 'https://yourname.github.io';
```

4. Save and deploy. Copy the actual HTTPS address of the Worker. Open it in a browser. Check that `databaseBound` is true and that `site` matches your website origin.
5. Add `/scores?weather=sunset` to the Worker address. A fresh working database returns `{"rows":[]}`.

## 4. Turn on shared scores

Edit [js/config.js](../js/config.js) in your GitHub repository. Set the value below to **your own** Worker origin, with no path or trailing slash. This is the only website setting you need to change.

```js
window.Vajra.scoreServer = 'https://vajra-rankings.your-subdomain.workers.dev';
```

Commit the change and wait for GitHub Pages to update. Reload the published site. Open the game, enter a nickname and tick the public sharing box before starting the full race. Finish both laps. After the save confirmation, open **Leaderboard** and choose **Online** on a second device. Make sure the weather matches.

## How scores work

- The shortest two-lap elapsed time wins. Race time includes the approach from the grid and excludes the countdown and pauses. The fastest lap is measured line to line. Hairpin practice has a separate local record.
- Each nickname has one personal best per weather mode. Capitalization and extra spaces are ignored. Use different nicknames for different people. Tied times share a rank at hundredth-of-a-second precision. The online board lists up to 50 names. The finish card can show a rank beyond 50.
- Players opt in before starting a public run. Previously saved local scores stay local. Opening a downloaded file directly also keeps scores local. A failed online save leaves the device result available. A new online race is needed to submit another time.
- The Worker stores the nickname, its normalized form, weather and two times. It also stores a temporary random race identifier, weather and start time for each shared attempt. Completed attempts consume the identifier. Unused identifiers expire after an hour and the next start removes expired records. The public scores endpoint can be read by anyone.
- This is a casual competition. Names are unverified. The service checks elapsed time, plausible ranges and one-use starts. It cannot prove a race was driven honestly. Before using it for prizes, add authenticated accounts, rate limits and server-side race verification. Review your hosting usage and limits before a large event.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Only device scores appear | Open the published GitHub URL and verify the deployed `js/config.js` has your HTTPS Worker origin. Reload after the Pages deployment finishes. |
| Score saves locally, online fails | Check the exact `SITE` origin including any `www` prefix, the `DB` binding and both SQL tables. A run over 30 minutes or a start older than an hour can only count locally. |
| Time appears to be missing | Compare nicknames, weather and source. A slower run leaves a previous personal best in place. |
| Disable online submissions | Clear the URL in `js/config.js` and redeploy the website. To stop API access too, disable the Worker in Cloudflare. Existing database records remain. |

Official references include [Cloudflare D1 setup](https://developers.cloudflare.com/d1/get-started/), [Worker dashboard setup](https://developers.cloudflare.com/workers/get-started/dashboard/) and [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
