# Battle Chess: The Game

A 3D chess game in which every move is named, every capture is its own stone-statue fight, and each position shows how often White, Black or neither side wins from it.

## Put it online

1. Settings → Pages.
2. Under "Build and deployment", set Source to "Deploy from a branch".
3. Pick `main` and `/ (root)`, then Save.
4. After a minute or two the game is at <https://chiasson5773.github.io/Battle-Chess-The-Game/>.

There is nothing to build or install.

## Play a friend

Open the game from its web address, press **Play a friend online**, and send the invite link. Keep the page open. The game starts when your friend opens the link. The free public PeerJS server introduces the two browsers, and the moves then go directly between them. Some office and school networks block direct connections.

## See every scene

Press **Examples** on the board to watch the promotion, the draw, a checkmate by each piece, the queen falling to each piece, and every other fight.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page and its controls |
| `engine.js` | Chess rules and the computer player |
| `names.js` | Names every move |
| `figures.js`, `stage.js`, `battles.js` | The statues, the hall and the 30 attacks |
| `voice.js`, `voice/` | Recorded names, and the player that joins them |
| `online.js`, `peerjs.min.js` | Games between two computers |
| `openings.json` | 3,865 named opening positions |
| `results.json` | White wins, draws and Black wins for 48,554 positions |

## Credits

- Opening names: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), public domain (CC0).
- Results: counted from 1,796,568 games in the KingBase 2017 archive (players rated 2000 or higher), as mirrored in [rozim/ChessData](https://github.com/rozim/ChessData).
- Voice: generated with the Kokoro speech model (Apache 2.0).
- [three.js](https://threejs.org) and [PeerJS](https://peerjs.com), both MIT licensed.
