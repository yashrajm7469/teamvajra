# Team Vajra · PREC Loni

This is a static website for the student go-kart team of Pravara Rural Engineering College, Loni. It includes a 3D kart concept, the team roster and photos, the engineering gallery, an interactive iMT study, sponsor benefits and Vajra Sprint.

## Open the site

[Visit Team Vajra](https://precteamvajra.online/). GitHub Pages serves this static site without a build step or API key. For a local preview, extract the ZIP, open a terminal in the directory containing `index.html` and run `python -m http.server 8000 --bind 127.0.0.1`. Open [the preview](http://127.0.0.1:8000/). Serving over HTTP avoids browser restrictions on local files, including integrity checks and captions.

The homepage opens with a short Team Vajra starting-light animation. Tap anywhere or press Escape to skip it. Direct section links, the standalone game and browsers set to reduce motion go straight to the content.

## Explore the engineering and sponsorship pages

Choose **Innovation** for the Yamaha R15 V2 specifications and engine image. The **iMT paddle shifter** section includes the proposed control diagram, a six-gear demonstration and a short narrated video with optional English captions. The demo illustrates the sequence while the physical system is under development. Serve the site over HTTP or HTTPS for caption support. Some browsers restrict local caption files.

Select **Partners** to open `sponsors.html`. Each package offers WhatsApp and email. Both options prepare a draft for the chosen package. Visitors decide whether to send it. The page also welcomes contributions of parts and services. It does not collect payments.

Choose **Reels** to see the Instagram feature in `reels.html`. The animated artwork, play button and homepage banner link to the team’s Instagram Reels tab. The handle opens the main profile. All images load locally and the animation respects reduced motion settings.

## Play Vajra Sprint

Open `play.html` or press **Play game**. Select **Start race** for two laps or **Hairpin challenge** to practise the first bend. The finish screen shows your position in the race, total time and fastest lap. The game saves personal bests, graphics and sound preferences in the visitor's browser. No sign-in or database is needed.

## Security and privacy

All four public pages use a Content Security Policy. Keep the policy immediately after the character encoding on each page, before any resources load. Keep scripts, stylesheets, fonts, images, video and captions on the same origin. Use external JavaScript files and event listeners. For dynamic content, create elements and assign plain text with `textContent`.

The site does not send scores or preferences to a server. The policy disables script-initiated network connections, form submissions, embedded frames and plugins. A no-referrer policy keeps the page URL out of outgoing referrer headers. Email and social links still open when a visitor chooses them.

Keep sensitive data and credentials out of this public repository. Browser storage is editable, so personal bests are for casual play. After an update, test the photo viewer, kart, iMT demo, video, sponsor links and both game entry points and check the browser console for policy errors.

### Media controls

The iMT player keeps the video in the page and has no download button or link to the MP4. Use the controls for playback, seeking, sound, English captions and full screen. On a phone, the volume buttons adjust the sound. Press K to play or pause, M for sound, C for captions and F for full screen. Arrow keys skip five seconds when the focus is outside a slider.

The gallery retains tap, swipe and keyboard navigation. Media-specific CSS and event handlers discourage long-press saving, right-click saving and dragging while keeping ordinary text and links usable. The files still have public addresses. Only publish media intended for public viewing.

### Integrity checks

The browser checks each linked stylesheet and executable script against its SHA-384 integrity value. Only the homepage and game allow JavaScript. The other pages use HTML links and CSS animations. Their JSON-LD blocks contain structured data only. Protect repository access too. An editor who can change the HTML can also change the integrity values.

After editing a linked stylesheet, JavaScript file, page title or description, run `node tools/prepare-site.mjs` from the repository root with Node.js 18 or newer. Run `node tools/prepare-site.mjs --check` to verify the generated tags. Commit the updated HTML with the assets. Keep CSS and JavaScript line endings as LF. The helper is for maintainers and uses no external packages.

## Search and custom domain

The primary address is [precteamvajra.online](https://precteamvajra.online/). The canonical links, social previews, structured data, [sitemap](https://precteamvajra.online/sitemap.xml) and [robots.txt](https://precteamvajra.online/robots.txt) use this address. The team banner in `assets/images/share.jpg` is the link preview. Keep the GitHub Pages verification TXT record in Hostinger. Preserve the `CNAME` file when updating the site.

### If you move to another domain

1. After registering the domain, [verify ownership in GitHub](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) with the requested TXT record. Keep the verification record.
2. Add the verified domain under **Repository settings → Pages → Custom domain** before pointing web traffic to GitHub. Follow the [GitHub Pages DNS instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Avoid wildcard records.
3. Confirm the domain resolves, wait for the certificate and select **Enforce HTTPS**. Pull the updated branch, including the GitHub-created `CNAME` file. Run `node tools/prepare-site.mjs`, check the generated URLs and commit the updated files. The helper reads the domain from `CNAME`. It never changes DNS or GitHub settings.
4. Verify the new property in [Google Search Console](https://search.google.com/search-console/) and submit its `/sitemap.xml`. Check the four public URLs, including the game. The sitemap lists pages for discovery and cannot guarantee indexing or ranking.

## Publish with GitHub Pages

**Updating the previous version?** Replace all website files together, including `sponsors.html`, `reels.html` and the full `js`, `css` and `assets` folders. Include `play.html` if you want a direct link to the game. Keep any custom domain file or unrelated project files.

**First upload**

1. Sign in to GitHub and create a repository, for example `team-vajra`. Use a public repository if you have GitHub Free. Confirm that all names, photographs and artwork are cleared for public use.
2. Open the repository and choose **Add file → Upload files**. In a new, empty repository you can use the **uploading an existing file** link instead.
3. Drag in the extracted `index.html`, `play.html`, `sponsors.html`, `reels.html`, `assets`, `css`, `js`, `tools`, `robots.txt`, `sitemap.xml`, `.gitattributes` and `README.md` together. Preserve the folders. Commit to `main`. Verify that `index.html` appears at the top level of the repository.
4. Under **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose **main** and **/(root)**, then select **Save**.
5. When GitHub finishes deploying, open **Settings → Pages → Visit site**. A project repository named `team-vajra` normally appears at `https://YOUR-USERNAME.github.io/team-vajra/`.

If you see a 404, check the branch, publishing folder and spelling of `index.html`. If photos are missing, check the filenames and letter case. The ZIP itself cannot serve as the website.

[GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Make changes

| Location | What to edit |
| --- | --- |
| `index.html` | Navigation, college name, design figures, sponsorship text, team email and social links |
| `index.html`, `sponsors.html`, `reels.html` | Footer credit and guidance line |
| `tools/prepare-site.mjs` | Search metadata, domain handling, sitemap and integrity values |
| `play.html` | Direct entry for the game. It shares the same JavaScript, CSS and fonts as the website. |
| `sponsors.html` | Funding breakdown, branding, packages, in-kind support and team contact details |
| `reels.html`, `css/reels.css` | Instagram profile, Reels links, the animated phone and the homepage banner |
| `css/contact.css` | Sponsor contact buttons on the homepage and sponsorship page |
| `css/engineering.css`, `css/sponsors.css` | Engineering section, shift demonstration, video player and partner page layouts |
| `assets/tech/` | Engine study, iMT diagram, video, WebVTT captions and sponsor artwork |
| `css/style.css` | Colours, responsive layouts and motion. The main colour is `--gold`. |
| `css/showcase.css` | Homepage transitions, the kart viewer and the miniature circuit |
| `assets/team/` | Original team photographs. Keep existing filenames when replacing WebP images. |
| `assets/images/` | Team crest, concept artwork and the six CAD images from the design report |
| `js/intro.js` | Homepage intro, skip controls and reduced motion support |
| `js/site.js` | Names in `roster`, department captions, photo ordering, gallery, navigation, iMT demo and synthesized engine sound |
| `js/player.js` | Inline video player, captions, playback shortcuts and full screen |
| `js/kart.js` | Kart geometry and part groups shared with the game |
| `js/workshop.js` | 3D turntable, chassis scan, exploded view and steering close-up |
| `js/motion.js` | Chequered flag, section entrances and the Loni Circuit preview drawn from the game's track data |
| `js/circuit.js` | Track layout, lap length, grip, steering, rivals and collisions |
| `js/models.js` | Racing bodywork, engine, driver, helmet and trees |
| `js/spectators.js` | Stands, spectator models, waving hands and flags |
| `js/scene.js` | Camera, track scenery, weather, WebGL rendering and Canvas 2D fallback |
| `js/sound.js` | Engine pitch, tyre noise, wind, thunder, boost and race signals |
| `js/game.js` | Game menus, keyboard and touch controls, timing and best times |

The first two roster entries are the captain and manager. If membership changes, update the count in the homepage statistics and partnership copy too. The site uses the team email and the Instagram and YouTube handles from the team's materials. Update the sponsorship goal, budget and packages together when they change. If a sponsor contact changes, update both `index.html` and `sponsors.html`. WhatsApp links use the country code followed by the number, with digits only. Match the displayed number in the contact section to the URL. Keep the Instagram links in all three pages in sync.

## Controls

- **3D kart** — Drag to rotate or focus the model and use the arrow keys. The play button starts and pauses rotation. **Chassis** reveals the frame. **Steering** isolates the wheel, its centre marker and its two paddles for a closer look. Choose **Exploded** and move the **Separation** slider to take the concept apart and put it back together. Reset restores the original bodywork and angle. **Rev engine** plays a short synthesized sound and lights up the rev bar.
- **Circuit preview** — The miniature shows the actual game course. A gold marker traces a lap when the section enters view. The animation is illustrative and does not represent a race time. The intro, automatic model entrance, gallery effects and lap animation respect the device’s reduced motion setting.
- **Photos** — The team section shows the Mechanical Engineering HOD and faculty advisor above the captain, manager, full team and six department photos. Select the group photo button to see Manufacturing and Steering together. The gallery contains six separate CAD views. Open a photo and swipe or use the left and right arrow keys. Press Escape to close.

## Vajra Sprint

Open `play.html` to go straight to the game. You can also open `index.html` and choose **Play game**. The game and site share the same saved times when served from the same origin.

Press **C** or tap the camera icon before starting to inspect the front, rear quarter and back of the kart. During a run the same control switches between standard, close and wide chase views.

### Difficulty

Choose a level before starting a race or a hairpin run. **Race menu** lets you change levels after pausing or finishing. Every level uses manual acceleration.

| Level | Handling and rivals |
| --- | --- |
| Easy | Slower rivals, more grip, stronger brakes and less drift |
| Medium | Original handling and rival pace. The default for new visitors |
| Hard | Faster rivals, less grip and longer braking distances |
| Extreme | Fastest rivals, least grip and most drift through corners |

Your browser remembers the level and keeps separate best times for each combination of difficulty, weather and event. Existing records count towards Medium. Graphics quality is independent of difficulty.

### Graphics

Open **Graphics** with the sliders button on the race menu or while paused. **Auto** starts with an estimate of device capability. It reduces detail if the frame rate stays low and increases detail after sustained performance. **Low**, **Medium**, **High** and **Ultra** keep their chosen levels. They change resolution limits, spectator density, sky detail and rain effects. WebGL adds surface reflections. Ultra can run slowly on phones or in software mode. The camera and graphics controls work independently. Your choice stays in this browser if storage is available.

### Full race

Pick **Sunset** or **Storm**, then select **Start race**. Four other drivers join you for two 750 m laps on the fictional Loni Circuit. Storm adds fog, rain, lightning and lower grip. The game respects the device’s reduced motion preference for lightning flashes and camera effects.

The kart follows the direction of the course. Steer to choose your line and pass other karts. Brake before tight bends, then accelerate as the track opens up. Use boost with the accelerator on the straights and release it to recharge. Contact with rivals and running wide slow you down. The corner sign shows the turn direction, the distance to turn-in and a suggested speed. When it says **Brake**, slow down. When it says **Release**, let go of the brake. Apply the throttle on exit. Your best time includes the run from the starting grid to the line. The fastest lap shown on the results screen measures line to line.

### Hairpin challenge

Select **Hairpin challenge** and **Start run**. Accelerate from a standing start for the 111 m sector. The first right turn is named Pravara. Aim for the speed shown in the menu for your difficulty and weather. On Medium, this is 60 km/h in Sunset or 51 km/h in Storm. Start braking earlier in rain. Tap right to keep the kart off the outside kerb. Release the brake and press the accelerator to pick up speed on the exit.

The game checks your speed at the apex, the centre of the bend. A small margin above the target is allowed. Stay inside the white lines and avoid contact. **Retry** restores the same standing start and clears damage feedback, tyre marks and boost use. Only clean runs set a practice record. **Race menu** goes back to the starting grid.

### Controls

| Action | Desktop | Touchscreen |
| --- | --- | --- |
| Steer | A / D or left / right arrows | Tap or hold either arrow for a full turn. Slide the gold stick for partial steering. Lift to centre it. |
| Accelerate | Hold W or the up arrow | Hold Gas |
| Brake | S or down arrow | Hold the brake pedal |
| Boost | Hold W and Space | Slide from Gas up to the lightning bolt without lifting, or hold both buttons |
| Pause or resume | P | Tap pause or Resume |
| Change camera | C | Tap the camera icon |
| Sound | M | Tap the speaker |

The kart starts at rest in both modes. Hold the accelerator through the countdown to launch at GO, or press it later. Release to coast. The brake overrides the accelerator. Boost only works with the accelerator held. On touchscreens you can steer and use the pedals at the same time. The game pauses if the tab loses focus.

Sound starts with the race. Web Audio synthesizes the effects as you drive. The game automatically scales rendering resolution and has a software renderer for browsers without WebGL. The game draws the driver and kart with original 3D meshes. The tree canopies use layers of leaf textures drawn on the device. Shaders distinguish rubber, paint, cloth, visor glass and metal. Opponent karts have fewer parts to reduce rendering cost. The browser keeps separate records for clean practice runs and full races in both weather conditions, plus the sound preference. Storage is local and can vary when opening files directly. The course and handling are fictional. Game values are for play and do not predict the performance of the team’s real kart.

## Credits and scope

Team photographs, logo and CAD views come from Team Vajra's materials. The hero is AI-generated concept artwork. The rotatable model is a simplified visualization inspired by the team's design. The CAD gallery shows the engineering work. Game speeds and sounds are fictional. The iMT system is a proposed design.

The bundled Barlow Condensed and DM Sans fonts use the SIL Open Font License. See `assets/fonts/` for both license files.
