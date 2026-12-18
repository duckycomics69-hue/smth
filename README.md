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

The Saw shrinks the player's shotgun until the next shot, Lens flashes the next shell's type, and dealer Cuffs briefly lock the player's dodge and show a cuffed status. For Timing Ring and Dead Center dodges, gold is safe, gray is a 50/50 dodge, and outside is a hit; timing out deals double damage. When the dealer knows the next shell is live (the player has used Lens this chamber, the dealer has its chamber-reading trait, no blanks remain, or one shell is left), it has a 25% chance to show an “AI Predicting You” decoy check before firing. The red check uses one of the normal QTE types, has a fast 1.2-second millisecond countdown, and costs 1 HP if answered; waiting leads to the normal dodge check. Defeats show the end screen with retry, safe room, and main-menu options.

## Credits

Black Chamber is an original fan-made game inspired by *Buckshot Roulette* by Mike Klubnika. It is not affiliated with or endorsed by the creator. No *Buckshot Roulette* artwork, audio, or other game assets are included; the game's visuals are drawn with original code. Opponent-passive and turn-strategy ideas are also informed by the user-created [Shell Syndicate Play](https://shell-syndicate-play.base44.app/); no source code or assets are reused.
