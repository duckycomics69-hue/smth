# Black Chamber

A complete static first-person tactical roulette roguelike.

## Run

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

Use the mouse to aim and select actions. Use `1`-`6` for quick item use where enabled, `E` for objects, and `Space`/`Enter` for confirmations.

Progress, cash, items, badges, skins, and rebirth state are stored in `localStorage`.

The chamber HUD shows the remaining live and blank shells. Every time a chamber is loaded, both the player and dealer gain up to two items, with a six-item cap; clearing a round also offers a reward choice. Use the Pause button to freeze the match or return to the main menu. The Black Market has ten baseline round upgrades and 290 unique two-effect combinations; sealed supply intel reveals three combinations for $250 per cache. Stocked upgrades appear as reward choices after a round clear, with rebirth requirements shown in the shop. If Rack ejects the final shell, a new chamber loads immediately and your turn continues; an empty chamber can never be fired as a phantom blank. The ending receipt scrolls when it is taller than the screen.

The Saw shrinks the player's shotgun until the next shot; at level 1, only one Saw can be loaded at a time, while level 10 allows stacking. Lens flashes the next shell's type, and dealer Cuffs briefly lock the player's dodge and show a cuffed status. Using one Cuffs while holding another puts the remaining Cuffs on a three-player-turn cooldown; defeating the dealer clears that cooldown. For Timing Ring and Dead Center dodges, gold is safe, gray has a 75% dodge chance, and outside is a hit; Dead Center moves at a steadier pace with a wider safe target. An unattempted timeout deals double damage, while a failed attempt deals normal damage. Key Sequence uses WASD; even a partial key input counts as an attempt. All QTEs run 35% faster. When the dealer knows the next shell is live (the player has used Lens this chamber, the dealer has its chamber-reading trait, no blanks remain, or one shell is left), it has a 25% chance to show a decoy using the normal QTE layout and interaction. Its shortened countdown, red glow, wider timing targets, and easier sequence are subtle tells; answering costs 1 HP, while waiting leads to the normal dodge check. The dealer waits 300–800 ms before showing a dodge check for a live shot at the player and 250 ms for other shots; turns now hand off with shorter pauses. Successful dodges hide the check immediately and animate a duck under the table; hits flash red. AI item use appears as a temporary icon over the dealer.

QTE Practice repeats the selected check type (or a new random type in Random Mix) until you press ×. The Endless Gauntlet adds harder checks and decoys: correct checks and ignored decoys build a streak, while a mistake resets it. Check speed and decoy frequency rise with the streak. Opponent level and dodge chance are displayed below the dealer's ability. The first round starts with a low-HP Rookie with minimal dodge and weak aim; stronger opponents and abilities unlock gradually, while HP, dodge chance, aim, and item use scale with rounds. Defeats show the end screen with retry, safe room, and main-menu options.

Rebirth is available from the main menu, Safe Room, or Black Market. Each level requires a lifetime best round of 10 times the next level (rounds 10, 20, 30, and so on) and increasing cash ($500 × the next level); rebirth resets cash but keeps your best round and collection, and permanently adds 15% to cash payouts per level. Higher rebirth levels unlock selected items, badges, skins, and round upgrades; their requirements are shown in the shop.

## Credits

Black Chamber is an original fan-made game inspired by *Buckshot Roulette* by Mike Klubnika. It is not affiliated with or endorsed by the creator. No *Buckshot Roulette* artwork, audio, or other game assets are included. Opponent-passive and turn-strategy ideas are also informed by the user-created [Shell Syndicate Play](https://shell-syndicate-play.base44.app/); no source code or assets are reused.

The in-game dealer uses two matching low-poly Sketchfab models by [Razvan Savescu](https://sketchfab.com/razvansavescu): [Low-poly Man](https://sketchfab.com/3d-models/low-poly-man-7b93db2d46d847f191cf5e841b322856) and [Low-poly Woman](https://sketchfab.com/3d-models/low-poly-woman-752778128b9a4b578586dbce40c0366f), both under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each model includes three animation tracks and autoplays in its embedded Sketchfab viewer; hit, dodge, cuff, and idle-watch actions add game feedback to both. The models share an artist and low-poly style to fit the original scene. Sketchfab serves them remotely, so an internet connection is needed; the original drawn dealer remains visible while a model loads and when Reduce Motion is enabled.
