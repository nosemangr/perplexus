# Perplexus v1: Gameplay Manual

For installation and connecting an AI agent, see [README.md](README.md).

## The idea

Perplexus is an AI who believes he can read you. Before each level he makes three predictions about what you will do. Every time he is right, he becomes more certain about you. Your job is to clear his mazes and prove him wrong.

**You win** when his Certainty falls to 0% and you clear the one last maze he builds after that.

**He wins** when you run out of lives, or when you lie down on his couch.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint. Minions hear it |
| Space | Jump |
| Left button (hold) | Laser |
| Right button (hold, release) | Aim a grenade, then throw it |
| Middle button or wheel | Throw distance |
| **Tab** | Show or hide the telemetry screen with the heatmap |
| Esc | Pause |
| 1 to 4 | Pick an answer between levels |

## A round, step by step

1. **He talks.** He tells you what he thinks of the way you play. If you have heard enough, press "Stop rambling and get to the point".
2. **He asks one question.** Pick one of the answers. He reacts to it, and it can change his Vengeance. He keeps it in mind for later.
3. **He builds the level.** This takes a while, because he starts after you answer.
4. **You get the level card.** It shows the goal, the law, his tips and his Vengeance. Press "Enter the maze".
5. **You play.** He can't change the plan during the level. Everything he says there was written before it began.
6. **Level clear.** He is told how you played, and it starts again.

If you don't want to wait, press "I cannot wait. Play a dumb level". The game then builds a level without him, unless his is already finished. A level without him doesn't change his Certainty.

## Certainty and Vengeance

**Certainty** starts at 50%.

| What happens | Certainty |
| --- | --- |
| A prediction is right | +6 |
| A prediction is wrong and you cleared the level | -11 |
| A prediction is wrong but you died | No change |

He predicts habits: whether you sprint most of the time, throw a grenade early, fight before you go for the goal, turn right more than left, stand still, back away, finish under par, and so on. You don't see the predictions before the level. The way to beat him is to notice your own habits and change them.

**Vengeance** goes from 0 to 10 and starts at 5. The higher it is, the harder his minions hit. Your answers move it up or down. In the last maze it is always 10.

## Tips, and the lie

With each level he gives you three tips: where the **goal** is, where a **gift** waits, and where the **ambush** is. **One of them is a lie.** On survive levels there are only two tips, and one is still a lie.

The tips use north, south, east and west. North is the top of your map. After the level he shows you which tip was the lie, and he is told whether you fell for it.

## Goals

| Goal | What to do |
| --- | --- |
| Collect | Take every trophy |
| Ordered | Take the trophies in number order. A wrong one does nothing |
| Deliver | Carry the packages to the blue circle, one at a time. You can't sprint while carrying |
| Hold | Stand in the green circle until it is charged. It moves once, halfway |
| Hunt | Destroy the marked minions. You can ignore the rest |
| Survive | Stay alive until the clock runs out. More minions keep coming |

A level can also have a twist:

- **Vault:** part of the goal is locked away. Find the key first.
- **Exit:** when the goal is done, an exit opens far away. Reach it to finish.
- **White minion:** don't hurt it. If you kill it, you lose 60 health and three more minions come.

## Laws

Most levels have one special law. It is on the level card, and under the goal while you play.

| Law | Effect |
| --- | --- |
| Loud feet | Sprinting is heard from twice as far |
| Soft feet | Walking makes no sound |
| Loud lasers | Every laser shot is heard nearby |
| Grenades wake | Every explosion wakes the whole maze |
| Revenge | Killing a minion tells all the others where you are |
| Still, seen | Stand still for 3 seconds and every minion knows where you are |
| Hot floor | Standing still for more than 2 seconds burns |
| Statues | Minions move only while you move |
| Shy | Minions freeze while you look at them |
| Greed | Every pickup calls one more minion |
| Blood tax | Every kill costs you 4 health |
| Vampire | Every kill heals you 8. Health orbs do nothing |
| Glass | Everybody deals double damage |
| Pickpocket | Being hit costs you a grenade |
| Bounty | Every laser kill gives you a grenade |
| Grenade only | Lasers barely scratch |
| Hot gun | The laser overheats twice as fast |
| Cold gun | The laser never overheats, but hits half as hard |
| Swarm | Minions have half the health and move faster |
| Giants | Minions have double health and move slower |
| Low gravity | Long, slow jumps |
| Hiccups | Now and then you jump without asking |
| Mirror | Left and right steps are swapped |
| Late tax | After par time, your health drains slowly |
| No radar, No map | That display is dead |

## Weapons

**Laser.** It heats up as you fire. Above 75% it fires more slowly. At 100% it locks until it cools below 50%, so fire in bursts.

**Grenades.** You start a new game with 10. When you have one left or none, a pack of 10 drops somewhere in the maze, shown in green on the map. Grenades go over walls, and they can hurt you too.

## Health and lives

- You start with 3 lives and 100 health.
- A pink health orb gives 40 health. It disappears after 15 seconds and another takes its place.
- Killing a green (skittish) minion gives 20 health.
- With fewer than 3 lives, your health can rise above 100. At 150 the game takes 100 of it and gives you a life.
- Clearing level 5 and level 10 gives you a life, or 2,000 points if you already have 3.

## Pods

- **Shield pod:** nothing can hurt you for 8 seconds.
- **Ice pod:** no minion moves for 3 seconds.

The "gift" tip is about a pod and a health orb.

## Minions

| Colour | Type | Behaviour |
| --- | --- | --- |
| Red | Shooter | Shoots from a distance |
| Green | Skittish | Fast and hard to catch |
| Violet | Rusher | Runs straight at you |

Perplexus can give them extra skills: some steal trophies, lay mines, dodge, play dead, heal each other, hide from the radar or explode next to you. They can also attack as a squad.

**Make one your friend.** Jump onto a minion and it fights for you for 15 seconds. You can't hurt it during that time, except in the last 3 seconds, when it flashes. After that it is your enemy again.

## Cheats

Perplexus can plan one cheat for any level he builds. In levels built without him, cheats start at level 5, or earlier if you clear two levels in a row under par without losing a life.

- **Blackout:** the maze goes dark.
- **Portal swarm:** extra minions come out of a portal and later vanish.
- **Runaway health:** the health orbs run away from you.
- **Style switch:** minions suddenly behave like another type.

## Par and score

Each level has a par time: 45 seconds, plus 7 for each level number. Finish faster and the points you earned in that level are multiplied, up to double. Going over par costs you nothing, except under the Late tax law.

## The couch

After each level, and when you die, Perplexus invites you to lie on his couch. If you accept:

- your run ends, and no more mazes are built
- he asks you a question or two
- he writes a full reading of you, half psychoanalysis and half horoscope. The numbers in it are true. The conclusions are his.

You can print the reading or save it as a PDF. It also stays in your list of games.

If you don't want it, press "No, I'll continue playing" or just answer his question. He counts how often you ignore him, and he takes it personally.

## Saving, dying and continuing

The game saves by itself. "Save and leave" between levels takes you back to the start page.

When you lose your last life, you can continue from the same level with 3 lives. Your score goes back to what it was when that level began. You can also continue a game that ended on the couch. Only a won game is closed.

## The telemetry screen (Tab)

Press **Tab** while you play to see what the game is recording about you. Press it again to hide it. The game doesn't pause.

![The telemetry screen, open on the side](library/images/telemetry.png)

From top to bottom:

1. **Heatmap.** The maze from above, coloured by how much time you spent in each spot. Dark means you were never there. Colours run from red (a short time) through yellow, green and blue to violet (the longest). The white dot is you. It starts again with each level.
2. **Numbers.** Your last four positions, one line every half second: position across, position down, direction you face, and time spent in that spot.
3. **Export JSON.** Saves the recording as a file, if you want to look at it yourself.
4. **Event log.** What just happened: hits, pickups, grenades, sounds the minions heard, skills they used.

### What Perplexus gets

This is partly what the game collects to tell the AI about you. He doesn't receive the heatmap picture, your exact positions or the event log. After each level the game turns the same tracking into a short written report, and that is what it sends.

The report contains:

- your player name, whether you cleared the level, your time and the par time
- kills and how you made them, shots fired, how many hit, grenades thrown, and how often you hit yourself
- damage taken and from what, lowest health, lives lost, health orbs taken
- how much you sprinted, how often you backed away, your longest pause, left and right turns
- the order in which you visited the sides of the maze
- whether you fought first or went for the goal first
- which of his predictions were right, and whether you fell for his lie
- your answers, his own notes about you, and a short summary of earlier levels
- how often you ignored his couch

With a **local model**, all of this stays on your computer. With a **cloud model**, the report and your answers go to that provider.

The full recordings are saved in the `telemetry` folder on your computer, and only the last few are kept. The game never sends those files to anyone.

## Advice

- Look at the heatmap. If you always stand in the same places or always go the same way first, he will notice too.
- Do the opposite of what you did last time. If you ran, walk. If you threw a grenade early, wait.
- A level you clear badly still hurts him. A level you die in doesn't.
- His tips can't all be true. If two of them don't fit what you see, you have found the lie.
- You can lie to him when you answer. He expects it.
