# Google Play listing

Everything Play Console asks for, in the order it asks. Copy each box as it is.

## First: the account, and whose address is on it

Google shows a seller's full street address to everyone on Google Play. It comes from the payments profile, has to
be proved with documents, and **cannot be a PO box**. Turning selling on may not be something you can undo, so do
these in order.

**With a registered business that has a street address of its own:** open an *Organisation* account with it. It needs a
D-U-N-S number, which is free from Dun & Bradstreet but can take up to 30 days. Google's rule about 12 testers for
14 days is written for personal accounts only.

**Without one:** open a *Personal* account, and say that you do not plan to earn money yet.

1. Upload the bundle to a closed test with at least 12 testers, and leave out the product below. They get the whole first
   world, and the shop says "not selling this just yet". Nothing is sold, so only your name, country and email show.
2. If they finish the first world and ask for more, it is worth paying for an address. If they don't, you have saved it.
3. Then register the business, give it a street address, and change the account to *Organisation* under *Change account
   type*. That needs a website that Google has verified as yours, and the D-U-N-S number.
4. Create the product below, and launch.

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

For anyone who grew up with a grey console under the telly.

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

For a launch sale, add a discount offer to the same purchase option. The game shows and charges the lowest price on
offer.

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

**Target audience.** Tick 13–15, 16–17, and 18 and over, and nothing younger. If it asks whether the listing could appeal
to children without meaning to, say yes: the art is a cartoon, and saying no invites Google to overrule it.

If Google still rejects it, add the ages under 13 and send it again. That brings in the Families rules, and this is how
the game stands against them:

| Rule | The game |
| --- | --- |
| Only approved ad software, and no personal ads | No ads at all |
| Never send an advertising ID, or a SIM, phone or network ID | It asks for none of these, and has no permission to read them |
| No location | No location permission |
| Warnings before children share or chat | There is no sharing or chat |
| A privacy policy | `privacy.html` |

**Data safety.** The game itself collects and shares nothing. Google's payment library, which is inside it, can send
Google technical logs, and Google counts what a library sends as collected. It publishes no ready answer for this
library. Looking inside version 9.2.1, each log is labelled with the phone's make and model, Android build, language,
country, mobile network code and the game's version, and goes to Google over an encrypted connection. The label has no
place for a name, an account or an advertising ID. What the logs themselves say cannot be read from outside. So:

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
