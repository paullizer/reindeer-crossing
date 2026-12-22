# Reindeer Crossing: World Tour

A holiday street-crossing game for the browser. Hop from Washington, D.C. to the North Pole through ten cities, dodging taxis, camels, bullet trains, ski runs and one very determined Grandma.

It works on phones, tablets and computers, upright or sideways.

## What's in it

- **Ten cities:** Washington D.C., New York, Paris, Cairo, Sydney, Tokyo, Seattle, Colorado, West Michigan and the North Pole. Each has its own landmarks, traffic, weather, music and sounds.
- **Twelve characters:** seven to start with, including Rudolph, Santa, Mrs. Claus, a cat and a corgi, and five to win.
- **Prizes:** hats, sleds, a magic carpet, trails and more. Finish a city to open a present.
- **Power-ups:** Super Jump, Jingle Bomb, Zap, Freeze and Bubble.
- **Saved trips:** progress is saved after every crossing. Running out of lives restarts the city, never the whole trip.
- **High scores** for the whole trip and for each city.
- **Logins:** one admin account adds and removes players.

## Controls

| | Computer | Phone or tablet |
|---|---|---|
| Move | Arrow keys or WASD | Arrow buttons, or swipe. Tap to hop forward |
| Power-ups | 1 to 5, Space for Super Jump | Power-up buttons |
| Pause | P or Esc | Pause button |

## Run it

You need Node.js 22 or newer. There is nothing to install.

```powershell
$env:ADMIN_PASSWORD = 'choose-a-long-password'
```

```powershell
npm start
```

Open http://localhost:8080 and log in as `admin`. **Manage players** on the menu adds everyone else.

| Setting | What it does |
|---|---|
| `ADMIN_PASSWORD` | Needed on first start, at least 10 characters. Changing it later resets the admin password. |
| `DATA_DIR` | Where players, saves and scores are kept. The default is `./data`, or `/home/data` on Azure App Service. |
| `PORT` | The default is 8080. |

Run the tests with `npm test`. One of them searches for a route to every chimney in every city, so a level can't be made impossible by accident.

## Put it on Azure

`deploy.ps1` creates a resource group, a Linux App Service plan (Basic B1, about $13 a month) and the web app, then uploads the game. Run it again to update.

```powershell
./deploy.ps1 -AppName my-reindeer-game -Subscription "My subscription"
```

Add `-Sku F1` for the free plan. It has a small daily limit and sleeps when nobody is playing, so the first visit can take up to a minute. If Azure says there is no quota for a plan, try another region, such as `-Location westus2`.

The first run makes an admin password and writes it to `admin-password.txt`, which git ignores. Run only one instance, because players and scores live in one file.

## How it's built

`server.js` is a small web server with no dependencies. Passwords are stored as salted scrypt hashes, sessions are signed cookies, and repeated wrong passwords are blocked for a while. The game is plain JavaScript drawing on a canvas:

| File | What it holds |
|---|---|
| `public/js/cities.js` | Every city: colors, landmarks, traffic and prizes. Start here to add one. |
| `public/js/sprites.js` | All the pixel art |
| `public/js/game.js` | The rules |
| `public/js/app.js` | Menus, controls and saving |
| `public/js/audio.js` | Music that reacts to the action, and sound effects |

The music and city sounds were made with ElevenLabs through Creative Claw.
