# Explore mode: where it stands (evening of 2 January 2027)

New Town is live since the evening of 2 January. Work goes on in branch `feature/explore-areas`. The map tiles of `cc2` are kept out of `main` until that area is finished.

## Built in Area 1, New Town
- Tiles that load ahead and unload behind, no loading screen or fade inside the area
- Roudrachaya and the Biswa Bangla Gate (reused), Candor TechSpace with both gates, the NKDA food park
- 48 map edges: road works, traffic jam, colony gate, fields with mist
- Explore menu with the New Town card, small map, place names on arrival, time of day, rain

## Measured
Laptop, automatic rider at up to 90 km/h, other traffic cleared from its path, dev build, graphics card mostly free:
- 1600 x 900, full loop before the texture fix: 88 to 91 fps, slowest 1 % at 16 to 21 ms, worst riding frame 50 ms
- 960 x 540, through both Candor gates after the fix: 100 to 119 fps, slowest 1 % at 13 to 15 ms, worst frame 69 ms, once, at (1310, 92)
- A single 112 ms frame when riding on after the police scene
With Unreal Editor running at the same time: 23 to 28 fps at 1600 x 900.

## Fixed during the tests
- Textures of people who left were never freed (369 rising to 1325, now steady near 260 to 276)
- Candor railing, bus stop and people stood on the road; all 32,617 solid things were checked afterwards

## Left in Area 1
1. Both Candor gates can be ridden in and out. The rider got stuck once between Gate 1 and Gate 2, spot not recorded: find it
2. Repeat the speed test with the graphics card free, then on a phone (goal: 30 fps)
3. Replay the chapter 1 story: people, stall sellers, strays and road names share changed code
4. Evening and night pictures of each place against the reference sheets
5. Touch buttons for place, time and rain (they are in the pause menu). The card picture and the credits are done
6. On a phone, a grey block fills the view just after getting on the bike at Roudrachaya: look into it
7. Android and the new `sideways.html` fallback: the last test run was stopped before it finished
8. Report

## Then
Area 2 (City Centre 1, with the metro station and train), Area 3 (City Centre 2, Munshi, the flat), Area 4 (Park Street). Map data for all three is ready, nothing is modelled yet.

## Guesses to confirm
How Candor Gate 2 looks, food park shop names and numbers, building heights.

Test scripts are kept in `private/tools-explore/` (not in Git).
