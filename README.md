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

The chamber HUD shows the remaining live and blank shells. Every time a chamber is loaded, both the player and dealer gain up to two items, with a six-item cap; clearing a round also offers a reward choice. Use the Pause button to freeze the match or return to the main menu. Round upgrades bought in the Black Market become reward choices after a round clear, and the skill tree has three branches with prerequisites.

The Saw shrinks the player's shotgun until the next shot; at level 1, only one Saw can be loaded at a time, while level 10 allows stacking. Lens flashes the next shell's type, and dealer Cuffs briefly lock the player's dodge and show a cuffed status. Using one Cuffs while holding another puts the remaining Cuffs on a three-player-turn cooldown. For Timing Ring and Dead Center dodges, gold is safe, gray is a 50/50 dodge, and outside is a hit; Dead Center moves at a steadier pace with a wider safe target. An unattempted timeout deals double damage, while a failed attempt deals normal damage. Key Sequence uses WASD; even a partial key input counts as an attempt. When the dealer knows the next shell is live (the player has used Lens this chamber, the dealer has its chamber-reading trait, no blanks remain, or one shell is left), it has a 25% chance to show a decoy using the normal QTE layout and interaction. Its shortened countdown, red glow, wider timing targets, and easier sequence are subtle tells; answering costs 1 HP, while waiting leads to the normal dodge check. Defeats show the end screen with retry, safe room, and main-menu options.

QTE Practice also has an Endless Gauntlet: correct checks and ignored decoys build a streak, while a mistake resets it. Check speed and decoy frequency rise with the streak; use the × button to return to practice selection.

Rebirth is available from the main menu, Safe Room, or Black Market. Each level requires a lifetime best round (20, then +5 per level) and increasing cash ($500 × the next level); rebirth resets cash but keeps your best round and collection, and permanently adds 15% to cash payouts per level. Higher rebirth levels unlock selected items, badges, skins, and round upgrades; their requirements are shown in the shop.

## Credits

Black Chamber is an original fan-made game inspired by *Buckshot Roulette* by Mike Klubnika. It is not affiliated with or endorsed by the creator. No *Buckshot Roulette* artwork, audio, or other game assets are included; the game's visuals are drawn with original code. Opponent-passive and turn-strategy ideas are also informed by the user-created [Shell Syndicate Play](https://shell-syndicate-play.base44.app/); no source code or assets are reused.
