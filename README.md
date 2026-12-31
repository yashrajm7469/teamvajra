# Team Vajra · PREC Loni

This is a static website for the student go-kart team of Pravara Rural Engineering College, Loni. It includes a 3D kart concept, the team roster and photos, the engineering gallery and Vajra Sprint.

## Open the site

Extract the ZIP and open `index.html` in a current browser. The site uses local files and needs no installation, server, API key or build command. Keep the folders next to `index.html`.

## Racing and shared scores

Open `play.html` or press **Play game**. Enter a nickname of up to 18 characters. Finish both laps to see your race place, two-lap time, fastest lap and best-time rank. Use the trophy to compare times. The quickest finish ranks first. Each nickname keeps its fastest run in each weather mode. Equal times tie. Hairpin practice stays separate.

The board starts in **This device** mode. For a leaderboard across multiple devices, follow [leaderboard/SETUP.md](leaderboard/SETUP.md) when you are ready. The included Cloudflare Worker and D1 schema are inactive until you publish them and set the Worker URL. The static site works independently.

## Publish with GitHub Pages

**Updating the previous version?** Replace all website files together, including the full `js` folder. Include `play.html` if you want a direct link to the game. Keep any custom domain file or unrelated project files.

**First upload**

1. Sign in to GitHub and create a repository, for example `team-vajra`. Use a public repository if you have GitHub Free. Confirm that all names, photographs and artwork are cleared for public use.
2. Open the repository and choose **Add file → Upload files**. In a new, empty repository you can use the **uploading an existing file** link instead.
3. Drag in the extracted `index.html`, `play.html`, `assets`, `css`, `js`, `leaderboard` and `README.md` together. Preserve the folders. Commit to `main`. Verify that `index.html` appears at the top level of the repository.
4. Under **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose **main** and **/(root)**, then select **Save**.
5. When GitHub finishes deploying, open **Settings → Pages → Visit site**. A project repository named `team-vajra` normally appears at `https://YOUR-USERNAME.github.io/team-vajra/`.

If you see a 404, check the branch, publishing folder and spelling of `index.html`. If photos are missing, check the filenames and letter case. The ZIP itself cannot serve as the website.

[GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Make changes

| Location | What to edit |
| --- | --- |
| `index.html` | Navigation, college name, design figures, sponsorship text, team email, site credit and social links |
| `play.html` | Direct entry for the game. It shares the same JavaScript, CSS and fonts as the website. |
| `css/style.css` | Colours, responsive layouts and motion. The main colour is `--gold`. |
| `assets/team/` | Original team photographs. Keep existing filenames when replacing WebP images. |
| `assets/images/` | Team crest, concept artwork and the six CAD images from the design report |
| `js/site.js` | Names in `roster`, department captions, photo ordering, gallery, navigation and synthesized engine sound |
| `js/kart.js` | Kart model, chassis and bodywork viewer, 3D geometry shared with the game |
| `js/circuit.js` | Track layout, lap length, grip, steering, rivals and collisions |
| `js/models.js` | Racing bodywork, engine, driver, helmet and trees |
| `js/spectators.js` | Stands, spectator models, waving hands and flags |
| `js/config.js` | Optional shared scoreboard URL |
| `js/timing.js` | Nickname handling, local and shared times, rankings and graphics menu |
| `leaderboard/` | Setup guide, database schema and optional Worker source |
| `js/scene.js` | Camera, track scenery, weather, WebGL rendering and Canvas 2D fallback |
| `js/sound.js` | Engine pitch, tyre noise, wind, thunder, boost and race signals |
| `js/game.js` | Game menus, keyboard and touch controls, timing and best times |

The first two roster entries are the captain and manager. If membership changes, update the count in the homepage statistics and partnership copy too. The site uses the team email and the Instagram and YouTube handles from the team's materials. The partnership button opens the visitor's email application.

## Controls

- **3D kart** — Drag to rotate, or focus the canvas and use the arrow keys. Switch between **Bodywork** and **Chassis**. The circular button restores the starting angle. **Rev engine** plays a short synthesized sound.
- **Photos** — The team section contains the two leaders, the full team and six department photos. Select the group photo button to see Manufacturing and Steering together. The gallery contains six separate CAD views. Open a photo and swipe or use the left and right arrow keys. Press Escape to close.

## Vajra Sprint

Open `play.html` to go straight to the game. You can also open `index.html` and choose **Play game**. The game and site share the same saved times when served from the same origin.

Press **C** or tap the camera icon before starting to inspect the front, rear quarter and back of the kart. During a run the same control switches between standard, close and wide chase views.

### Graphics

Open **Graphics** with the sliders button on the race menu or while paused. **Auto** starts with an estimate of device capability. It reduces detail if the frame rate stays low and increases detail after sustained performance. **Low**, **Medium**, **High** and **Ultra** keep their chosen levels. They change resolution limits, spectator density, sky detail and rain effects. WebGL adds surface reflections. Ultra can run slowly on phones or in software mode. The camera and graphics controls work independently. Your choice stays in this browser if storage is available.

### Full race

Pick **Sunset** or **Storm**, then select **Start race**. Four other drivers join you for two 750 m laps on the fictional Loni Circuit. Storm adds fog, rain, lightning and lower grip. The game respects the device’s reduced motion preference for lightning flashes and camera effects.

The kart follows the direction of the course. Steer to choose your line and pass other karts. Brake before tight bends, then accelerate as the track opens up. Use boost on the straights and release it to recharge. Contact with rivals and running wide slow you down. The corner sign shows the turn direction, the distance to turn-in and a suggested speed. When it says **Brake**, slow down. When it says **Release**, let go of the brake. Apply the throttle on exit. Your best time includes the run from the starting grid to the line. The fastest lap shown on the results screen measures line to line.

### Hairpin challenge

Select **Hairpin challenge** and **Start run**. You enter the 111 m sector at 72 km/h. The first right turn is named Pravara. Aim for 60 km/h in Sunset or 51 km/h in Storm. Start braking earlier in rain. Tap right to keep the kart off the outside kerb. Release the brake to pick up speed and follow the road to the finish.

The game checks your speed at the apex, the centre of the bend. A small margin above the target is allowed. Stay inside the white lines and avoid contact. **Retry** restores the same rolling start and clears damage feedback, tyre marks and boost use. Only clean runs set a practice record. **Race menu** goes back to the starting grid.

### Controls

| Action | Desktop | Touchscreen |
| --- | --- | --- |
| Steer | A / D or left / right arrows | Hold or slide across the left and right buttons |
| Accelerate | W or up arrow | Hold the gas pedal |
| Brake | S or down arrow | Hold the brake pedal |
| Boost | Space | Hold the lightning bolt |
| Pause or resume | P | Tap pause or Resume |
| Change camera | C | Tap the camera icon |
| Sound | M | Tap the speaker |

Auto throttle starts on. Switch it off before the race for manual acceleration. On touchscreens you can steer and use the pedals at the same time. The game pauses if the tab loses focus.

Sound starts with the race. Web Audio synthesizes the effects as you drive. The game automatically scales rendering resolution and has a software renderer for browsers without WebGL. The game draws the driver and kart with original 3D meshes. The tree canopies use layers of leaf textures drawn on the device. Shaders distinguish rubber, paint, cloth, visor glass and metal. Opponent karts have fewer parts to reduce rendering cost. The browser keeps separate records for clean practice runs and full races in both weather conditions, plus the sound preference. Storage is local and can vary when opening files directly. The course and handling are fictional. Game values are for play and do not predict the performance of the team’s real kart.

## Credits and scope

Team photographs, logo and CAD views come from Team Vajra's materials. The hero is AI-generated concept artwork. The rotatable model is a simplified visualization inspired by the team's design. The CAD gallery shows the engineering work. Game speeds and sounds are fictional. The iMT system is a proposed design.

The bundled Barlow Condensed and DM Sans fonts use the SIL Open Font License. See `assets/fonts/` for both license files.
