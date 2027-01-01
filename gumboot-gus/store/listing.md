# Google Play listing

Everything Play Console asks for, in the order it asks. Copy each box as it is.

## Main store listing

**App name** (30 characters at most)

```
Gumboot Gus: Retro Platformer
```

**Short description** (80 at most)

```
A chunky 3D platformer like the old days. Run, bubble-hop and tail-whack.
```

**Full description** (4,000 at most)

```
Somebody has turned the creek to gloop. Gus has the gumboots for it.

Gumboot Gus is a 3D platform game made the way they were made in the mid-1990s: one path, one platypus, chunky pixels, and a lot of things that want to squash you. Run up the screen, run at the screen, and run away from a harvester with a grudge.

RUN, HOP, WHACK
• Jump, then jump again in mid-air for a bubble hop
• Swing your tail to smash pots and send villains flying
• Collect a hundred opals for an extra life
• Two thumbs are all it takes. Keyboards and gamepads work too

THREE WORLDS, FIFTEEN LEVELS
• Reedy Creek: reeds, mines, wheat fields and a storm on the silos
• The Long Way Round: beaches, ice, treetops and an emu who does not do brakes
• Baron's Ground: drains, a factory, a tip and airships above the clouds
• Three boss fights, two chases and one very large crab

MORE TO FIND
• Three badges on every level: smash every pot, lose no lives, beat the clock
• Win enough of them for ruby gumboots, then opal ones
• Options for bigger pixels and old TV lines

FAIR AND SIMPLE
• The first world, five levels long, is free to play for as long as you like
• One payment unlocks the other two worlds, ten more levels, for good
• No ads, no subscription, no timers and no coins to buy
• Plays offline. You need a connection only to buy the full game

Pull your gumboots up. The Baron has left the tap running.
```

**Pictures** (all in this folder)

| Where it goes | File |
| --- | --- |
| App icon | `icon-512.png` |
| Feature graphic | `banner.png` |
| Phone screenshots | `phone-1.jpg` to `phone-8.jpg` |
| 7-inch and 10-inch tablet screenshots | `tablet-1.jpg` to `tablet-4.jpg` in both |

`node tools/store.cjs` takes them all again from the running game.

## Store settings

- **App or game:** Game
- **Category:** Adventure
- **Tags:** the nearest the list offers to Platformer, 3D, Retro, Single player and Offline
- **Email:** use one made for the game. Google shows it to everyone.

## The full game, as a one-time product

Under *Monetize with Play > Products > One-time products*. The game asks for this exact ID, and it can never be
changed or used again, so copy it carefully.

- **Product ID:** `full_game`
- **Name:** `Full game`
- **Description:** `Opens The Long Way Round and Baron's Ground: ten more levels, for good.`
- **Purchase option ID:** `buy`, of type *Buy*
- **Price:** the game shows whatever is set here, in each player's own money

Then **activate** the purchase option. While it is a draft the game says "not selling this just yet".

To try it without paying, add your own Google account under *Settings > Licence testing*, then install
`android/gumboot-gus-shop.apk` or the version on a test track.

## App content forms

| Form | Answer |
| --- | --- |
| Privacy policy | The address where `privacy.html` is published |
| Ads | No, the app has no ads |
| App access | Everything can be reached without signing in. Levels 6 to 15 are bought through Google Play |
| Target audience | 13–15, 16–17, and 18 and over. See below |
| News, government, health and financial features | No, or none |

**Content rating.** Choose *Game*. Answer yes to violence, then: cartoon or fantasy characters only, no blood, no
injuries shown, nothing realistic. Enemies are bonked with a tail and vanish in a puff. Answer no to fear, sex,
language, drugs, gambling, and players talking to or sharing with each other. Answer **yes** to buying digital goods.

**Target audience.** The people who will pay for this remember the originals, so aim it at 13 and over. The art is a
cartoon, though, and Google may decide that it attracts children. If so, add the younger age groups. That brings in
Google's Families rules, and with no ads, accounts or tracking the game is well placed to meet them.

**Data safety.** The game itself collects and shares nothing. Google's payment library, which is inside it, can send
Google technical logs, and Google counts what a library sends as collected. It publishes no ready answer for this
library, so this is the careful one:

- **Does your app collect or share any of the required user data types?** Yes
- **Encrypted in transit?** Yes
- **Can people create an account?** No
- **Data types:** App info and performance > *Diagnostics* only
- **Collected or shared:** collected, not shared. Not processed ephemerally. Required, not optional
- **Why:** App functionality

Card details and payments do not go here: Google Play handles those itself.

## Release notes for the first version (500 at most)

```
The first release. Fifteen levels in three worlds, with three bosses, two chases and an emu. The first world is free.
```
