# Stranded (steps 3 to 7: stars, waves and dragons)

Your ship came down hard. Pick a real world to crash on, dig, make tools, build the four missing parts and fly away.


## New in Version 41: sound everywhere
Every sound is made by the game itself (src/audio.js), in its own style: no sound files.
- **World sounds** for each planet: Mars wind in gusts and hissing sand, the Moon's quiet suit breathing, Europa's cracking ice and deep hum, crackling heat and bubbling lava on Proxima b, rain, waves and birds on TRAPPIST-1e, big slow waves on LHS 1140 b, ringing crystals on the Glass world, an ocean on Tide, a humming ring, birds at the Friends' camp, machines on your space station. Storms, rain and thunder, crickets at night, drips in caves, and everything goes dull under water.
- **Blocks sound like what they are made of** when you dig, place and walk on them (rock, sand, dirt, ice, glass, metal, wood, brick).
- **Creatures**: every find, fighting creature, tame animal and villager has its own call, heard from where it is (left or right, near or far). Each dragon has its own roar, wing beats and fireballs.
- **Engines**: Rover, Star Kart, boats and carts (clack-clack on the rails), wind when you fall or fly fast.
- **Everything else**: forge hammer, eating, drinking, cooking, farming, fishing, doors, gates, levers, star jumps and landings, low-air beeps, a heartbeat when hurt badly, badges, photo shutter, chat, menu taps and page turns.
- **Settings** has three sliders: Music, Effects and World sounds. On phones the sound pauses when the game is hidden and plays even with the silent switch on (iPhone).
- Tests: `node test/sound.js` checks every sound really makes a sound; `node test/filmsound.js` films a short video with sound (film/sounds.mp4).

## New in Version 40: your own planet

- **Wild space.** Visit all six starting worlds (Mars, the Moon, Europa, Proxima b, TRAPPIST-1e and LHS 1140 b) and wild space opens on the star map: five made-up planets nobody owns yet, each with its own land, colours, sky and ore. Flying there needs the Star engine.
- **Conquer a planet.** Land on an unclaimed planet, open the book on the Planets page and press Claim this planet. Beat three waves of guardians (the last has a big Planet guardian) and the planet is yours: +500 coins, 2 Gems and the gold badge Planet owner.
- **Planet maker.** Name your planet and shape it from scratch: kind of land (red desert, grey craters, cracked ice, fire hills, rocky shores, frozen canyons, crystal peaks, ocean islands or golden dunes), ground colour, sky colour, what hangs in the sky (moons, huge rings, a galaxy), mountains from flat to huge, water or lava seas, gravity, which rare ore and how much. A little picture shows it before you save; press Save my planet to land again and see it.
- **Classic camera.** The game starts in first person again, looking through your pilot's eyes. Press **Y** (or **View** on phones) for the over-the-shoulder camera; the game remembers your choice.
- **Your base, shared.** Build your base there with a Home flag as usual. Online, press Share my planet: other pilots see it on their star map, fly there, mine it, fight its waves and walk around your base, all with your colours. Offline, Dash's planet Sunny Rock and Nova's Pink Peaks are always there to visit (badge: Space tourist).

## New in Version 39: game feel, badges and photo mode

- **Game feel**: time slows right down for a moment when a dragon falls (a shorter slow motion for big bosses), there is a tiny pause when a creature is knocked out, the view kicks and shakes on big hits, and rare ore (Gold, Purple crystal, Salt...) **sparkles and chimes** when it comes into view and when you dig it out. Each one can be turned off in Settings, Game feel.
- **More badges**: 20 new ones for everything from Versions 34 to 39 (Robot pal, Rider, Night watch, Faster than Dash, Dragon keeper, Ruin explorer, Up above, Raid breaker, Photographer...), now in **bronze, silver and gold**. Each still gives 50 coins.
- **Pilot card** (book, Badges page): your best numbers and up to **3 badges you pick to show off**. They also appear next to your name on the leaderboards.
- **Photo mode** (P, the Photo button, or the pause menu): the game holds still and the screen is cleared. Drag (or use the arrow keys) to swing the camera around your pilot and the mouse wheel to zoom. Pick a look (Warm, Cool, Black and white, Bright, Old photo) and a frame (Photo card or Film strip), then press Space or Take photo to save a picture.

## New in Version 38: playing with others

Everything is on the book's new **Friends** page. In the online game (the Claude link) it uses the game's own shared store, the same one the Friends' camp uses. Offline (or in the public test build) it still works: computer pilots, travelling traders and your own clan stand in for other players. No new server is used.

- **Leaderboards**: top pilots for Waves cleared, Dragons beaten, Season points and Coins, with clan tags.
- **Clans**: start one for 200 coins, or join one with its 5-letter code (up to 20 pilots). Everything you do earns clan points for the week. Reach the weekly goal together and everyone opens a **clan chest** (300 coins, a Lucky crate and a Gem). Offline, your clan is you and Buddy.
- **Player market**: put up to 6 things from your bag up for sale at your own price (it shows a fair price), buy what others sell, and collect your coins when something sells. Offline, travelling traders (Old Fen, Rusty Jo and Captain Lark) sell new things every hour and buy yours if the price is fair.
- **Base visits**: share your base (everything near your Home flag) and visit other pilots' bases to look around and leave a like. Visiting is look only: nothing can be dug or built. **Dash's camp** is always there to visit, even offline.
- **Raids**: in a team world (Team play on the title screen) anyone can start a **team raid**: creatures attack your shared base for everyone at once, and beating them gives coins, a Lucky crate and a Gem. On your own you can fight a smaller practice raid.

## New in Version 37: ship builder and your own space station

- **Ship builder** (book, Ship builder page, or the button in your ship): once your ship is fixed, design your own on a grid with two decks. Parts: Hull, Engine, Cockpit window, Cargo hold, Fuel tank, Wing and Light, each with its own cost and weight. Engines push and everything has weight, so the speed stars show how well it flies. Fast ships use 1 or 2 fewer fuel cells per trip, each Fuel tank holds 1 more fuel cell (up to 3), and each Cargo hold stores 4 kinds of things. A ship needs a window, an engine, and every part touching another. You only pay for parts you did not pay for before. A 3D picture spins as you build, and once you build it, your design is the ship standing by your landing spot and the one that takes off.
- **Cargo hold**: things you put in your ship's cargo hold travel with you to every world. Walk up to your ship to put things in or take them out.
- **Space station**: make a **Station kit** in your bag (12 Metal sheets, 4 Purple crystal, 2 Gems, 2 Fuel cells). Then open your ship and pick **Fly up to your station**: a big metal deck high above the world, with the planet far below. No monsters and no waves, low gravity, a **free fuel cell every day**, and room to build out as far as you like (fall off and your suit pulls you back). Your ship docks there, so you can fly from the station to any world on the star map, or fly back down.

## New in Version 36: sky events, old ruins and the season road

- **Sky events** every few minutes: **Gold meteor rain** (glowing rocks fall and leave Gold, Purple crystal or a Gem; don't stand under them), **Solar storm** (for a minute every block you dig counts double, but air runs out twice as fast outside), **Cargo pod** (a pod crashes nearby; reach the blue light within 90 seconds for its loot) and **Find swarm** (lots of friendly finds at once). The top right shows how long is left.
- **Old ruins** under the ground on every world. The first one is about 110 blocks west of the ship (the top right shows the way). Go down the stairs, jump the **spike pit**, get past the **dart walls**, then press the **Sun, Moon and Star switches** in the order the old carvings above them show. Wrong order and they reset. The gate opens to a treasure room with two **Old chests** (coins, Gold, Gems, sometimes a Lucky crate or an Old key). Ruin walls cannot be dug through.
- **Season road** (book, Season page): a free prize road that starts over every month with a new name (December is Snow season). Everything you do earns season points; every 100 points opens the next of 30 prizes, with Lucky crates every 5 and Dragon scales at 10 and 20. (Only the free road. A paid road would need a payment service, so it is not built.)

## New in Version 35: merchant ship, night raiders, rides, Dash and baby dragons

- **Merchant ship**: a travelling shop lands near your home (or ship) for 4 minutes, every 25 minutes of real time. The top right shows when it comes next. It sells rare things (Dragon scales, Star shards, Moon pearls, Lucky crates, Gems, Saddles, Box locks...) and pays double for one kind of thing each visit.
- **Night raiders**: at night (in a storm on worlds with no night) small gangs sneak in and steal from your Storage boxes. Catch them before they get away to get your things back. A **Box lock** (bag: 1 Metal sheet, 1 Gold makes 2) keeps them out; Spike traps and Buddy on guard help too.
- **Rides**: every world has its own creature: Sand lizard (Mars), Moon goat, Ice whale (Europa), Ember goat (Proxima b), Sea glider (TRAPPIST-1e), Rock beetle (LHS 1140 b), Glass deer, Tide turtle and Ring bird. Feed it its favourite food a few times to tame it, make a **Saddle** (3 Metal sheets, 4 Rock), then Use it to climb on. Runners are fast, goats jump high, whales, gliders and birds float down slowly.
- **Dash, the rival pilot**: every few minutes Dash lands, points at a fallen cargo pod (a gold light in the sky) and races you to it. Get there first for coins, a Gem and more.
- **Baby dragons**: beat a world's dragon to get its egg (always the first time). Put it in the nest on the book's Dragons page; it hatches after 10 minutes of play. Baby dragons fly with you and puff flames at creatures. Collect all nine.

## New in Version 34: jobs, big bosses, Buddy and lucky crates

- **Jobs** (book, B, first page): a **daily visit** gift that grows every day you come back in a row (day 7 gives 2 Gems and a Lucky crate, then it repeats; miss a day and it starts again), three **daily jobs** (now also "Dig 50 Ice", "Win a Star Kart race", "Cook 3 meals" and more) and three bigger **weekly jobs** that change every Monday (each pays coins and a Gem; all three pay 400 coins, 2 Gems and a Lucky crate).
- **Big bosses** at waves 10, 20, 30 and 40, each with its own trick: **Chomper** glows, then charges; **Boulder** breaks into smaller rollers as you hit it; **Spit mother** spits five at once and calls her young; **Night wing** swoops and calls its flock. A boss health bar shows at the top. Each one drops coins and a Lucky crate.
- **Buddy, your helper robot** (book, Buddy page): build it (6 Metal sheets, 3 Purple crystals, a Gem, 100 coins) or win wave 20. Give it a job: **Follow me** (lights the dark, zaps creatures that get close), **Dig** (flies to ore near you, digs it and keeps it in its own pack; it keeps digging while the game is closed) or **Guard home** (circles your Home flag or the ship and zaps everything that comes near). Upgrade it 4 times up to Star Buddy: faster digging, a bigger pack, a stronger zap.
- **Lucky crates**: win them from bosses, weekly jobs and your daily visit, or buy one in the Shop for 150 coins. Opening one spins a strip of prizes that slows to a stop. Everything in a crate can also be won by playing; the odds are shown on the crate.

## New: see your pilot dig

The camera now sits just over your pilot's right shoulder, so you watch them walk, swing their pickaxe or drill (it is in their hand) and fight. Each chop lands as the chips fly. The aim is still the cross in the middle of the screen, and you reach as far as before. Press **Y** (or **View** on phones) to look through your eyes instead; the game remembers your choice. Add `?eyes` to the link to start that way.

## New in steps 3 to 7

- **Star map** (ship panel after the ship is fixed): fly between the six worlds. Trips cost Fuel cells (4 ice + 1 purple crystal). The Moon and Europa need only the repaired engine. Proxima b needs the Strong engine (1 Dragon scale). TRAPPIST-1e and LHS 1140 b need the Star engine (2 Dragon scales) and the Bigger fuel tank. Your bag flies with you. A world unlocks once you have been there.
- **Waves**: the Wave beacon next to the ship. 50 waves per world in 5 stages (Landing, First night, Storm, Deep dark, Dragon). Waves 10, 20, 30, 40 bring a big creature. Wave 50 is that world's dragon: Dust, Crater, Ice, Red sun, Sea and Stone dragon, each with its own special move. Every wave gives coins and a chest; every stage gives a bigger prize.
- **Forge**: make it in the bag, place it, use it. Weapons Rock club, Iron sword, Crystal sword, Gold spear, Star blade (levels 1 to 5) and four shields. Each stage needs that level of weapon. You keep weapons on every world.
- **Health and air**: air runs down outside (faster on colder worlds and in storms) and fills near the ship or an Air maker. If you fall, your bag stays where you were (marked on screen) and you wake at your Bed or the ship.
- **Day and night** from real day lengths (Mars, Moon, Europa). Proxima b, TRAPPIST-1e and LHS 1140 b always face their star: no night. Dust or snow storms, and meteor showers on airless worlds.
- **Friendly finds**: Hopper, Rock crab, Glow jelly, Salt snail, Gold mole, Dust puff, Ice fish (rare golden one), Star moth (at night or in caves), Shiny beetle (in caves), Sky ray. Walk up to them for a reward. All go in the **Collection book** (B).
- **Buried wrecks** with Old supply boxes, the **Scanner** (Q), the **Trader** who lands by the ship now and then, **Buddy** the robot (after wave 20).
- **Free roam** (title screen or pause): no air loss, no night creatures, fly with G. **Castle bricks**, **Gold blocks**, **Spike traps** (hurt creatures that step on them).
- **Mining rigs**: place on the ground; they dig what is under them every 3 minutes, even when the game is closed, up to 200 finds. The first 2 rigs are free; more slots cost 250 coins each. "Welcome back" shows what they dug.
- **Rig treasures** (only rigs find these, never by mining, in chests or at the Trader): Star shard, Moon pearl, Ember stone (super rare) and Sun heart, Shadow gem (legendary). Your very first rig find is always a Star shard, and each new rig's first 10 finds are 5 times as likely to be treasure. At the Forge they make unique gear: Ember sword (hits 26), Moon hammer (hits 30, knocks down creatures nearby), Star armour (blocks 70%), and the legendary Sun blade (hits 45, burns everything nearby) and Shadow armour (blocks 80%, every hit you land heals you).
- **Watch an ad**: in the rig panel. All rigs dig 5 times as fast (80% less waiting) for 1 hour, up to 3 times a day. For now it is a 15-second stand-in; a real ad network goes in once the game is online. Extra rig slots cost coins for now; the plan is ₹29 per rig once the game is hosted with a payment service.
- **New finds**: Crater bunny (the Moon, gives Orange glass) and Lost robot (every world, rare: fix it with a Metal sheet for a Gem and 60 coins).
- Testing: `?all` unlocks every world, `?god` stops damage.

## The worlds

Each world is shaped by its real data (NASA planetary fact sheets and the NASA Exoplanet Archive, bundled in `src/planets.js` so the game works offline).

| World | Gravity | Temperature | What's different |
|---|---|---|---|
| Mars | about a third of Earth | about -65 °C | The step 1 world, unchanged. Two lumpy moons. |
| The Moon | about a sixth | -173 °C to 127 °C | Big jumps, craters everywhere, black sky, Earth overhead. Rare: Orange glass on crater rims. |
| Europa | about a seventh | about -160 °C | Highest jumps. Ice shell under the snow, brown salt cracks, Jupiter fills the sky. Rare: Salt. |
| Proxima b | about Earth (best guess) | about -39 °C | Rugged hills under a red star, Alpha Centauri A and B in the sky. Rare: Gold. |
| TRAPPIST-1e | a bit less than Earth | about -23 °C | Dark sand, frozen seas, a big dim red sun and neighbour planets as big as our Moon. |
| LHS 1140 b | almost twice Earth | about -47 °C | Heavy: short jumps, slower walking, flatter land, snow and frozen seas, hazy peach sky. Rare: Gold. |

How the data is used:
- **Gravity** sets how fast you fall and how high you jump (you can always climb one block). It also sets mountain height: light worlds get taller hills, heavy ones are flatter.
- **Temperature** sets how much ice there is. Water-rich worlds get frozen seas.
- **Density** sets how much iron there is, and whether gold appears (worlds as dense as Earth or denser).
- **Air**: airless worlds keep lots of craters and have black skies with harsh shadows; thick air wears craters down.
- **The star**: its real temperature sets the colour of the sunlight, and its real size and distance set how big the sun looks (drawn 3 times bigger so you can see it). Earth, Jupiter and the TRAPPIST-1 neighbours are drawn bigger too, using their real sizes as the base.
- Surface colours for planets around other stars are our guess: nobody has seen their ground yet.

Each world has its own save. Mars keeps your step 1 save. "Pick another world" is in the pause menu.

## Playing on a phone or tablet

Open the game link in your phone's browser (Chrome or Safari), or open play.html on the phone. It switches to touch controls by itself:

| Do this | Touch |
|---|---|
| Walk | Left thumb on the round pad (push far to run) |
| Look | Drag anywhere on the right side |
| Dig | Hold **Dig** |
| Place a block | Tap **Place**. Tap a slot at the bottom to pick the block |
| Jump | **Jump** |
| Bag, ship, pause | **Bag**, **Ship**, **II** at the top right |

Turn the phone sideways for more room. "Full screen" is in the pause menu (where the phone allows it). On phones the game draws a bit less of the world and skips shadows so it runs smoothly. Add `?touch` to the URL to force touch controls, or `?desktop` to turn them off.

## How to play

Open **play.html** in Chrome, Edge or Firefox (double-click it; no install, works offline). Pick a world, click **Land**, then click the game to grab the mouse.

| Do this | Keys |
|---|---|
| Walk, jump, run | W A S D, Space, Shift |
| Look | Mouse |
| Dig | Hold left click |
| Place a block | Right click |
| Choose a block | 1 to 9, or the mouse wheel |
| Bag and making things | E |
| Fix the ship | F when you're next to it |
| See your pilot, or look through your eyes | Y (View on phones) |
| Pause | Esc |

The game saves by itself in your browser. "Start over" is in the pause menu.

## The path to fixing the ship (about 15 to 20 minutes)

1. **Rock**: dig 4 grey rocks lying around by hand, then make a **Rock pickaxe** (E).
2. **Iron**: dig under the red dirt and dust. Iron is dark stone with silver specks. Turn each one into a **Metal sheet**.
3. **Iron drill** (2 metal sheets, 3 rock) lets you dig **purple crystal**.
4. **Ice** is pale blue, in the bottom of craters (on Europa it's under the snow; on TRAPPIST-1e and LHS 1140 b it's the frozen sea). There is a crater just east of the ship.
5. **Purple crystal** glows. Find it in craters or about 14 blocks below the ship.
6. Make the four parts and fit them at the ship (F):
   - Hull patch: 3 metal sheets
   - Engine: 2 metal sheets, 6 dark stone
   - Fuel tank: 6 ice, 1 purple crystal
   - Ship computer: 3 purple crystal, 1 metal sheet
7. Press **Take off**.

Extras: Crystal drill (digs much faster), Metal blocks, Stone bricks and Crystal lamps for building.

## New in step 8: make it a home, and build

- **Home flag**: place it to make that place your home, give it a name, and open a daily gift (bigger for days in a row). Cosy things near the flag (bed, doors, windows, lamps, gardens, colourful blocks, castle pieces, Dragon trophies) raise the home level: Camp, Shelter, Cosy home, Fine home, Star home. Each level gives coins and a perk: creatures can't break your walls there, no night creatures inside, endless air at home, the Trader lands at your home and pays 20% more, and a free extra rig slot.
- **Doors and castle gates** open and close. **Windows and coloured glass** are see-through.
- **Garden beds** grow Moss fruit, even while you are away. Hold it and use it to eat (health and air up).
- **Build panel (K, or the rainbow button in the bag)**: walls, bricks, roofs, glass, lamps and banners in up to 8 bright colours, plus castle brick, castle tops, pillars, railings, gates and two floors.
- **Build plans**: a Castle tower, Castle wall, Castle gate or Bright house, built in front of you in one go, in the colour you pick. "Make the missing blocks and build" crafts what you're short of. You can undo the last build.
- Beating a dragon also gives a **Dragon trophy** for your home.

## Star Kart racing

From the title screen or the pause menu. Three tracks (Red dust loop, Ice canyon, Crystal night), three laps, boost pads, power boxes and drifting (hold Shift while turning, let go for a boost). Every racer gets the same four powers with the same chances: Rocket boost, Crystal shot, Dust bomb and Bubble shield. Race the computer, or race online with anyone who has the game open from its claude.ai link at the same time (computer racers fill empty places). Coins for every finish, extra for online races.

## Step 9: play with friends

- **Friends' camp** (title screen): one world everyone shares. Every block anyone places or digs there is saved for everyone and shows up live. It's peaceful: no waves, no air loss. You start with a building kit. Rigs don't work there, and the camp bag stays in the camp.
- **See your friends**: other pilots walk around the camp with their names over their heads.
- **Say something** (T, or Say on a phone): quick phrases shown over your head and in a little chat box.
- **Gifts**: look at a friend and right click (or Use) to give them things from your bag.
- **Friends online**: the title screen lists who has the game open and where they are.
- Works when the game is opened from its claude.ai link by people it is shared with (edit or contributor access to build).

## For developers

- Three.js, plain JavaScript, no game engine. All block art is drawn in code (16×16 pixels, our own palette).
- `src/world.js` makes the terrain in 16×16 chunks (craters, tunnels, ore layers) and builds the block meshes.
- `src/planets.js` is the real data and the plain-words text. `src/looks.js` turns it into terrain, ores, colours and sky.
- `src/blocks.js` has every block, item and recipe in one place, so names and costs are easy to change.
- Rebuild `play.html`: `npm install` then `node build.mjs` (writes to `dist/`).
- Add `?world=europa` (or moon, proxima, trappist1e, lhs1140b) to the URL to preselect a world.
- Add `?debug` to the URL and press G to fly. `?fps` shows the frame rate. `?r=4` draws less of the world on slow computers.

## Ready for players (Version 9)
- Guided start: six short steps for new players (look, walk, jump, dig, bag, place), 100 coins in all.
- Daily quests: three a day in the book (B), with a bonus for finishing all three.
- Badges: 18 badges, 50 coins each, shown in the book.
- Music: a calm tune for each world, plus race music. Settings: sound, music, picture quality, mouse speed.
- Test: test/ready.js

## Pets (Version 10)
- Any friendly find you have caught can come along as a pet (book, Pets tab). It follows you and brings a present every few minutes (src/pets.js). New badge: Best friend. Test: test/pets.js

## Rover (Version 11)
- Make a Rover in the bag after fixing the ship (4 Metal sheet, 3 Iron, 1 Fuel cell). V (or Drive on phones) to hop in/out. About 3x walking speed, climbs one block, A/D turn. Model makeRover in characters.js. Test: test/rover.js

## Seeing yourself + Looks (Version 12)
- Y (View on phones): camera behind you shows your pilot, pet and Rover. Book > Looks: suits (Sea/Sun 100, Berry/Frost 250 coins) and Rover colours (150). Suit shows to friends in the camp. Test: test/looks.js

## Way finder (Version 13)
- Before the ship is fixed, one clear "Next:" step at a time (stepNow in main.js), with a top arrow + distance to the exact block to dig (glowing beam and bouncing arrow over it), "Press E" prompt when it is time to make something, and the ship when a part is ready. Test: test/way.js

## Graphics pass (Version 14)
- Real water (src/water.js): smooth moving sea with ripples and sun shine on TRAPPIST-1e and LHS 1140 b (liquid seas with ice floes), swimming, underwater tint. Glow (bloom) on bright things, off on Fast setting. Test: test/gfx.js <world>

## Version 15
- Settings > Try everything: Unlock everything (all worlds, ship fixed, Sun blade + Shadow armour, Rover, 5000 coins, 12 fuel cells) and Jump to wave 11/21/31/41/Dragon. profile.testAll.
- Digging chips, landing dust puffs, footprints (fx2.js createPrints), sunset glow, aurora (Europa, LHS 1140 b, faint on Moon), weather (rain TRAPPIST-1e, snow Europa/LHS, dust Proxima + Mars storms), lava sea on Proxima b (hurts). Test: test/v15.js

## Version 16: never stuck in holes
- Hold Jump against any wall to climb it (player.touchingWall). 6+ blocks down: "Back to the top" button (U) puts you on the highest ground nearby. Test: test/climb.js

## Version 17: villains, rewards, Shop, team play
- Gloom imp camps (enemies.js `imp`, adventure.js camps): fires with skulls 30-48 blocks out; imps attack within 9 blocks. Each imp gives coins, a cleared camp gives a chest + coins (+ maybe a Gem).
- Rewards: first win of the day pays double, every 5th wave a free Gem, every 10th wave a stage bonus.
- Shop (H): next weapon, Sharper weapon (+12% hit per level), Tougher suit (-8% hurt per level), Faster digging (+20%), ship tank/engines, fuel cells, Gems. Stored in profile.ups.
- Team up (title screen): same world for up to 3 friends with a 4-letter code. Blocks and fitted ship parts are shared (db `team/<code>/chunks` and `team/<code>/info`), and the 4 ship parts are split between players (myJobs). Works in the claude.ai link only; the public site and phone app need a server. Tests: test/imps.js, test/team.js

## Version 18: Prizes (more reasons to come back)
- src/hooks.js. Pilot level: everything you do gives points (XP table; digging 1, imp 10, wave 30, dragon 400). Each level pays coins + 1 spin, Fuel cells every 3rd, a Gem every 5th, 500 coins + 3 Gems every 10th. HUD shows level bar and a Prizes button with a red dot when something is waiting.
- Prizes panel (R, or Prizes on phones): Lucky wheel (1 free spin a day plus spins from levels; up to a 1000-coin jackpot), free chest every 4 hours, Rewards road showing the next 8 levels.
- Lucky digs: about 1 in 25 dug blocks hides 5-25 coins (gold sparkle), very rarely a Gem. Saved in profile.hk. Test: test/hooks.js

## Version 19: never lost, never stuck
- "Back to the top" now uses the ground around you (groundAbove: highest ground in 5x5 minus your feet) and shows at 3+ blocks down anywhere, not only measured from the ship height. Climbing: wall check 0.35, climb speed 5.5.
- Mission line (#mission, renderMission): always says "Mission N of 4: fix your ship" (or the wave) plus the one thing to do now.
- Find ship (N; on phones the Ship button turns into Find ship when you are away): green ground arrows toward the ship, a tall green light over it, top arrow points home; stops when you arrive. The light also turns on by itself at night when you are 20+ blocks away. Test: test/stuck.js

## Version 20: fixes found by the walkthrough bot
- Back to the top now works during waves too, so digging into a hole mid-fight never traps you.
- Wave creatures that fall into a pit or get stuck on a ledge hop back out next to you after 3 seconds.
- A wave can no longer get stuck at "1 left" with nothing to hit.
- Film mode (`?film`) lets the game be recorded frame by frame. The Mars walkthrough video is `mars-walkthrough.mp4`, made by `test/walkthrough.js`.

## Version 22: real Mars landscapes and colours
Each new place is based on a real place on Mars:
- A giant volcano to the north-east of the ship, with a crater on top, a cliff round its foot and frost on the summit (Olympus Mons). More volcanoes far away.
- Deep winding canyons with striped walls (Valles Marineris).
- Stepped, striped hills of tan rock, pale clay and purple rock (Mount Sharp in Gale crater). One is just west of the ship.
- Fields of dark grey sand dunes with wind ripples (the Bagnold dunes). One is south-east of the ship.
- White frost on high, cold ground.
- New blocks: Dark sand, Tan rock, Pale clay, Purple rock, Black rock, Frost (gives Ice), and two rare ones: Yellow stone (real: Curiosity cracked open a yellow rock in 2024) and Green stone (real: green crystals in Jezero crater).
- The day sky is now butterscotch tan, and at sunrise and sunset the sky round the sun glows blue, like real Mars.
- Far mountains on the horizon, and dust devils that wander across the plains on sunny days.
- Screenshots: screenshots/mars-v21/. Test: test/mars.js.

## Version 23: more real landscapes, on every world
- Mars: pebbles and small stones on open ground; old rover tracks running east from near the ship to an old rover with a supply box on its back; thin blue-white clouds; the air turns hazy a minute before a dust storm (with a warning); the north ice cap far to the north (walk about 300 blocks), ice with dark dusty layers and curving valleys.
- The Moon: dark flat lava seas (the maria), bright rays around young craters (like Tycho), a winding rille.
- Europa: chaos ground, where the ice broke into rafts and froze again (Conamara Chaos), and tall water plumes shooting out of the ice.
- Proxima b: small ash volcanoes. TRAPPIST-1e: sandy beaches and grey sea cliffs. LHS 1140 b: ice cliffs and blue crevasses.
- Clouds on worlds with air. New block: Sand.
- Screenshots: screenshots/worlds-v23/. Test: test/worlds2.js. The walkthrough bot now plays in first person.

## Version 24: treasures and suits
- 36 treasures, 6 on each world, each one based on something real (iron rocks from space on Mars, the Apollo orange glass beads, Europa's salt, and more). Each comes with a short true fact.
- Find them three ways: hidden in certain blocks when you dig, inside old supply boxes, or as a sparkle with a light beam lying on the ground nearby (walk to it). Each treasure gives 40 coins and XP.
- New Treasures page in the book (B) with a picture of each treasure and a hint for the missing ones.
- 14 new suits with patterns: Lime, Rust (camo), Racing (stripes) for coins; Night sky (stars), Glow lines, Lava for Gems; reward suits for finishing each world's treasures (Red planet, Moon dust, Ice crystal, Red sun, Deep sea, Snow), Gold for every treasure, Dragon scale for beating a dragon.
- The Looks page shows a picture of every suit. Friends see your suit in the camp.
- Code: src/treasures.js, suit patterns in src/characters.js. Test: test/treasures.js.

## Version 25: better visuals
- Colour grading on Normal and Far view: richer colour, warm days, cool blue nights, golden sunsets, soft dark corners.
- Low haze: dust (or mist) settles in valleys, canyons and craters, so deep places look deep.
- Lamps light up the ground round them at night (the 6 nearest; off on the Fast setting).
- The ship has red and green side lights and a white blink on top.
- Floating dust on Mars, ice glitter on cold worlds, embers on Proxima b, shooting stars on clear nights.
- Far mountains on the horizon on every world with air.
- Screenshots: screenshots/visuals-v25/. Test: test/visuals.js.

## Version 26: the final mission, to another galaxy
- New end goal: build antimatter fuel and fly to the Andromeda galaxy. After 10 waves on a world the mission line starts showing the next step (it takes turns with the wave line), and the book (B) has a "Final mission" page with all 9 steps.
- Mine special minerals on different worlds and forge them (Forge, new section at the bottom):
  Magnet ring (iron + yellow stone, Mars), Focus lens (glass + sand, Moon / TRAPPIST-1e), Cold core (salt + ice, Europa), Heat shield (black rock + gold, Proxima b / LHS 1140 b), Power crystal (purple crystal + Gems).
  The four parts make an Antimatter trap (real idea: CERN holds antimatter in magnet traps). Trap + power crystal + dragon scale = 1 Antimatter cell.
- 2 Antimatter cells + 1 dragon scale + 10 metal sheets fit the Galaxy drive (star map, M). Then fly 2.5 million light years to Andromeda (6 fuel cells; 2 between its worlds).
- Three new made-up worlds there, each with its own colours, sky, 50 waves and a dragon at wave 50:
  Glass world (blue-white star, blue crystal ground, Crystal dragon), Blue world (warm ocean world with beaches, Wave dragon), Ring world (desert under a giant ring, Gold dragon). From there the Milky Way hangs in the sky.
- Arriving the first time: big celebration, +3000 coins and the Star traveller suit. Mars nights now show a faint Andromeda in the sky.
- Test: test/final.js (forges every part, fits the drive, flies to all three new worlds).

## Version 27: text chat and voice chat
- Press T or Enter (Say button on phones, shown when friends are online) to open Chat. Type a message and press Enter, or tap a quick phrase. Everyone online sees it, with where they are ("on Mars", "Friends' camp"). Messages also pop up over a friend's pilot in the camp and team worlds. Code: src/chat.js.
- Kept friendly (src/chatfilter.js): rude words (English, and common Urdu/Hindi ones in English letters, including tricks like sh1t, f u c k, fuuuck) become stars; links, emails, phone numbers and @handles become ***. It runs on what you send and on what you receive. No more than 5 messages in 10 seconds, no repeats.
- Players tab: Mute (hides their chat and voice for now), Block (also hides their pilot, remembered on this device), Report (picks a reason; saved with their last messages in db `reports/<reporter id>`, which only the reporter and the owner/Editors can read; they are muted too).
- Voice tab: voice is always off when the game starts. Turn it on, then hold Z (Talk button on phones) to talk, or pick Always on. Only players in the same place hear you. Nearby voice: in the Friends' camp and team worlds friends get quieter with distance and can't be heard past 48 blocks. Per-player volume in Players.
  Voice goes straight between players (WebRTC, Google's free STUN); the room only carries the hand-shake (topic `rtc`).
- The claude.ai page is not allowed to open the microphone, so there voice turns into "talk to type": hold Z and what you say becomes a chat message (🎤). You still hear friends whose device can talk. The 🎤 button in the chat box fills the text box by voice. Optional "Read chat out loud" uses Claude's voice.
- Real voice everywhere (public website, phone app) needs a small online server; on hold until Maaz says go.
- Artifact capabilities now also: room topics `chat` and `rtc` (Contributor), db rules `reports` (write self, read owner/Editors) + `reports/{self}`, `dictation`, `tts`.
- Test: test/chat.js (two players: typing, filter both ways, spam guard, block, report, voice connect, push to talk, nearby fade, hang up).

## Version 28: food, farming, cooking, Creative mode, Hardcore and difficulty
- **Food**: a third bar next to Health and Air. It runs down over about 18 minutes (faster when you run or fight). You only heal when you have some food, and faster when you are full. At empty you slowly lose health. The first time you get hungry you find 4 potatoes and some bean seeds in the ship's food locker.
- **Eating**: food goes in your hotbar. Hold it and Use (right click). Tap anything in the bag to hold it in the slot you picked.
- **Farming**: make Farm soil in the bag (3 dust + 1 ice gives 4). Hold a potato, Bean seeds or Lettuce seeds and Use on top of the soil. Plants grow in 3 steps in about 4 minutes, twice as fast with ice or frost within 2 blocks (or next to a sea), even while you are away. Use a ripe plant to pick it and plant it again; dig it to just pick it. Seeds come from old supply boxes, the Trader and ripe plants. Each crop has a real fact.
- **Cooking**: Camp stove (6 rock + 1 metal sheet). Baked potato, Cooked fish, Bean stew, Salad, Moss pie. Ice fish now give Raw fish.
- **Ways to play** (title screen): Survival, Creative and Hardcore, each with its own save per world.
  - Creative: every block in the bag, as many as you like, instant digging, flying, no danger, no hunger. No rewards, waves, rigs or trading there.
  - Hardcore: one life, always Hard. If you fall the world (and its wave count) is gone and starts again. Coins and level stay.
- **Difficulty** (Settings): Easy (half damage, air and food last longer, hunger never knocks you out, keep your bag), Normal, Hard (1.5x damage, faster air and food, hunger can knock you out).
- Code: src/farm.js, crops/food/stove in src/blocks.js, plant drawing (`cross` blocks) in src/world.js. Tests: test/farm.js (add `phone`), test/farmshot.js.

## Version 29: wiring, mine carts, fishing and boats
- **Wiring** (bag, after the ship is fixed): Switch (Use to flip it), Step plate (on while you or a creature stands on it), Blinker (flips every second by itself), Wire (lay it on the ground; it glows red when it carries power, and runs up and down one step). Power reaches doors, castle gates and Wire lamps next to a powered wire or source. Doors and gates open, lamps light up, and they go back when the power stops. Up to 64 wires in a line.
- **Mine carts**: lay Track (it lines up with the way you face) and Fast track (pushes the cart faster). Hold a Mine cart and Use on a track to ride. W (or push the pad up) to go, S to brake, Space/Jump (or Use) to get off; the cart goes back in your bag. It follows corners and goes up and down one block.
- **Fishing rod**: Use on the sea (TRAPPIST-1e, LHS 1140 b, Blue world) or on the top of ice (Europa, Glass world). Wait for the bite, then Use again within about a second and a half. Raw fish, coins, seeds, sometimes a Gem or a golden fish, or an Old can.
- **Boat**: hold it and Use on open water. W to sail, A/D to turn, Jump to step off onto the nearest land.
- Code: src/machines.js, `low` blocks (thin, on the ground) in src/world.js. Test: test/machines.js (add `phone`).

## Version 30: villages, potions, taming and breeding
- **Villages**: small settlements of other stranded pilots, on every world. The first one on each world is a short walk north-east of the ship; more appear further out. Each has a well, lamp posts, a farm and four houses with a bed and a work block. A banner shows the village name the first time you find it.
- **Villagers**: five per village, each with a job: Farmer, Cook, Smith, Potion maker, Miner. Use on a villager to trade (coins or goods). After 10 trades you are a friend of the village and coin prices are 10% lower.
- **Potion table** (bag, needs Bottles made from Ice and Purple crystal): Healing, Speed, Jump, Strength, Air and Night potions. Hold a potion and Use to drink it; the bottle comes back. The running effect shows next to the bars.
- **Taming**: hold a friendly creature's favourite food (e.g. Lettuce for hoppers and bunnies, Beans for crabs, Raw fish for jellies) and Use on it. It goes to live at your home (Home flag, else bed, else the ship). Up to 12.
- **Breeding**: feed two tamed creatures of the same kind their favourite food within 30 seconds and a baby comes. It grows up in about 5 minutes. Grown-ups bring you small presents while you are home.
- Code: src/villages.js, src/herd.js, potions in src/main.js (drink, updateFx). Test: test/village.js (add `phone`).

## Version 31: signs, map and slingshot
- **Sign** (bag: 1 Metal sheet makes 2): place it and write up to 40 letters on it. The words float above the sign for anyone near. Use it again to change the words. Rude words and links are hidden.
- **Map** (M, or the Map button on phones): the ground you have explored on this world, seen from above, with you, the ship, your home, bed, villages you found and your signs. Closer/Further to zoom. The map is saved with the world and grows as you travel.
- **Slingshot** (bag: 1 Metal sheet + 1 Iron, or from a village Smith): hold it and Use to shoot Rock at monsters from far away. Each shot uses 1 Rock.
- Code: src/signs.js, src/landmap.js, src/sling.js. Test: test/signs.js (add `phone`).

## Version 32: softer music
- The background music was too sharp. It is now only soft sine tones (no buzzy triangle waves), played lower, through a warm low filter and a gentle echo. The tune steps between nearby notes instead of jumping to high bell notes, and it is quieter overall (src/audio.js).

## Version 33: unlock everything, updated
- Settings (Esc, then Settings) > "Unlock everything" now also opens the three Andromeda worlds (fits the Galaxy drive), gives every suit, and gives enough minerals plus 2 Antimatter cells to try the whole final mission.

## Public test build (dist/test.html)
- `node build.mjs` also writes dist/test.html for itch.io. `GC=<code> node build.mjs` sets the GoatCounter site code (default stranded-game).
- The test build has no Unlock everything or Jump to wave, ignores cheat switches in the link (?god, ?all, ?debug...), and has chat off.
- It sends anonymous counts only (src/telemetry.js): new/returning visits by day, minutes per visit, progress steps, and the "Give feedback" stars and comment (contact details are hidden). No names, ids or cookies.
- Test: test/testbuild.js. Post texts: game/playtest/posts.md.
