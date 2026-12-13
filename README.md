# Emberfall Tactics

An original turn-based tactics game in the browser: four sky-knights
(knight, archer, mage, cleric) cross the rope bridges of a floating island
at dusk to rout six ash goblins.

- Isometric 10×8 grid: sky-river, two rope bridges, pinewood and ruins
  cover, high crags that extend ranged units' reach
- Click a hero: blue tiles are move range, red tiles strike range
- Damage forecast before every blow: damage, hit chance, cover, and the
  counterattack waiting for you — misses say why
- Class abilities on cooldowns (Aegis Slam shove, Twin Volley, Cinder Nova
  splash, Dawn Mend), counterattacks, initiative strip by speed
- Enemy AI that seeks cover and crags, finishes wounded heroes, hunts your
  cleric and mage, and heals its own
- Keyboard + mouse (Tab / arrows / Enter / Q / E), WebAudio feedback,
  hand-drawn canvas art, no network, no assets

Play: `node serve.ts`, then open http://localhost:8080
Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

Built for the make.fun best turn-based tactics game bounty.

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mehrshad22020/tactics-game-makefun/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mehrshad22020/tactics-game-makefun/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
