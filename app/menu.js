// Perplexus. Copyright (C) 2026 Noseman. SPDX-License-Identifier: GPL-3.0-only
// The box of parts Perplexus builds levels from. Shared by the server (checks his orders) and the game (carries them out).
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.PXMenu = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const SIDES = ['north', 'south', 'east', 'west'];
  const MAZE = {
    size: ['small', 'medium', 'large'],
    halls: ['tight', 'mixed', 'open'],      // one-lane corridors ... many knocked-through walls
    dead_ends: ['few', 'some', 'many'],
    arena: ['none', 'center', 'side'],      // one big open room
    sightlines: ['short', 'long'],          // long = straight firing lanes
  };
  const GOALS = {
    collect: 'Take every trophy.',
    ordered: 'Take the trophies in numbered order. A wrong one does nothing.',
    deliver: 'Carry the packages home to the drop point, one at a time. No sprinting while carrying.',
    hold: 'Stand inside the marked circle until it is charged. It moves once, halfway.',
    hunt: 'Destroy the marked minions. The rest are noise.',
    survive: 'Stay alive until the clock runs out. More minions keep arriving.',
  };
  const TWISTS = {
    none: 'Nothing extra.',
    locked: 'A vault is locked. Part of the goal is inside. Find the key first.',
    exit: 'When the goal is done, an exit opens far away. Reach it.',
    spare: 'One white-flag minion must not be hurt by the player. Killing it costs 60 health and calls three minions.',
  };
  const LAWS = {
    none: 'No special law.',
    loud_feet: 'Sprinting is heard from twice as far.',
    soft_feet: 'Walking makes no sound at all.',
    grenades_wake: 'Every explosion wakes the whole maze.',
    loud_lasers: 'Every laser shot is heard nearby.',
    greed: 'Every pickup calls one more minion.',
    blood_tax: 'Every kill costs the player 4 health.',
    vampire: 'Every kill heals the player 8. Health orbs do nothing.',
    glass: 'Everybody deals double damage, both sides.',
    low_gravity: 'Gravity is weak. Jumps are long and slow.',
    hot_floor: 'Standing still for more than 2 seconds burns.',
    statues: 'Minions move only while the player moves.',
    shy: 'Minions freeze while the player looks at them.',
    no_radar: 'The radar is dead.',
    no_map: 'The map is dead.',
    hot_gun: 'The laser overheats twice as fast.',
    cold_gun: 'The laser never overheats, but hits half as hard.',
    swarm: 'Minions have half the health and move faster.',
    giants: 'Minions have double health and move slower.',
    revenge: 'Killing a minion tells every other minion where the player is.',
    pickpocket: 'Being hit costs one grenade.',
    grenade_only: 'Lasers barely scratch. Grenades do the work.',
    mirror: 'Left and right steps are swapped.',
    late_tax: 'After par time, health drains slowly.',
    hiccups: 'Every so often the player jumps without asking.',
    still_seen: 'Standing still for 3 seconds shows every minion where the player is.',
    bounty: 'Every laser kill gives one grenade.',
  };
  const PREDICTIONS = {
    sprints_most: 'spends most of the moving time sprinting',
    hit_early: 'takes damage in the first 30 seconds',
    loses_life: 'loses at least one life',
    under_par: 'finishes under par time',
    throws_grenade_early: 'throws a grenade in the first 30 seconds',
    five_grenades: 'throws five or more grenades',
    kills_half: 'kills at least half of the starting minions',
    kills_first: 'kills a minion before making any progress on the goal',
    takes_orb: 'picks up a health orb',
    drops_low: 'falls to 30 health or less',
    accurate: 'hits with at least half of the laser shots',
    goes_north: 'is north of the start point after 15 seconds',
    goes_east: 'is east of the start point after 15 seconds',
    turns_right: 'makes more right turns than left turns',
    stands_still: 'stands still for 5 seconds in a row at least once',
    runs_away: 'backs away from a minion three times or more',
    follows_lie: 'visits the side your lie points to before the true side',
  };
  // Every moment he can have something to say about. The game picks the moment, he wrote the words.
  const EVENTS = {
    start: 'the level begins', kill: 'the player kills a minion', multi: 'several kills at once', ally: 'one of your minions defects or a friend of the player dies',
    hurt: 'the player gets hurt', low: 'the player is almost dead', life: 'the player loses a life', heal: 'the player heals',
    progress: 'the player takes a trophy, package or key', almost: 'one step left before the goal is done', miss: 'the player keeps missing',
    empty: 'no grenades left', slow: 'the player is over par time', idle: 'the player stands around', sprint: 'the player keeps running',
    law: 'the law of the level bites', plan: 'your minions spring something', taunt: 'nothing special, any time', clear: 'the level is finished', dead: 'game over, you won',
  };
  const BODIES = ['shooter', 'skittish', 'rusher'];
  const TACTICS = ['bait', 'crossfire', 'pincer', 'rush'];
  const CHEATS = ['none', 'blackout', 'portal', 'runaway', 'swagger'];
  const SKILLS = {
    'Sprint': 'faster', 'Zigzag': 'hard to hit', 'Strafe': 'circles while shooting', 'Shadow': 'stalks out of sight', 'Creep': 'slow and silent',
    'Dash In': 'sudden charge', 'Keep Range': 'stays at firing distance', 'Ears': 'comes to laser fire', 'Boom Ears': 'comes to explosions', 'Scent': 'follows the trail',
    'Spotter': 'shares what it sees', 'Peashooter': 'light gun', 'Burst Fire': 'three shots', 'Sniper': 'long range', 'Lobber': 'lobs over walls', 'Lead Aim': 'aims ahead of a runner',
    'Bite': 'melee', 'Heavy Bite': 'hard melee', 'Mine Drop': 'leaves mines', 'Kamikaze': 'arms and explodes', 'Tough': 'more health', 'Front Armor': 'weak only from behind',
    'Shield Bubble': 'absorbs hits', 'Dodge Roll': 'dodges shots', 'Grenade Scatter': 'runs from grenades', 'Regen': 'heals', 'Play Dead': 'gets up once more', 'Decoy': 'baits the player',
    'Fake Wounded': 'fakes, then springs', 'Radar Silent': 'not on radar', 'Orb Thief': 'steals health', 'Flank Left': 'from the left', 'Flank Right': 'from the right', 'Backstab': 'from behind',
    'Encircle': 'closes the ring', 'Prize Guard': 'guards the goal', 'Orb Guard': 'guards health', 'Call for Help': 'calls friends', 'Grudge': 'hunts whoever hurt it', 'Medic': 'heals friends',
  };
  return { SIDES, MAZE, GOALS, TWISTS, LAWS, PREDICTIONS, EVENTS, BODIES, TACTICS, CHEATS, SKILLS };
});
