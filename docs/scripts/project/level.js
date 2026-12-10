// level.js
// Levels from total EXP, and the student view's progress bar.
//
// ---------------------------------------------------------------- levels
// Linear: every level takes the same amount of EXP.
//
// Sized so a student who ticks every checklist item, 5 days a week, levels up
// once a week:
//
//   a full day today  = 10 + 15 + 20 + 25 = 70 EXP   (MOCK_ITEMS in data.js)
//   one level         = 70 x 5 days       = 350 EXP
//
//   total needed:  L2: 350   L3: 700   L4: 1050   L5: 1400 ...
//
// If the checklist items or their EXP change, update FULL_DAY_EXP to match
// (the sum of every item's exp) so a level still takes one full week.
export const FULL_DAY_EXP   = 70;
export const DAYS_PER_LEVEL = 5;
export const EXP_PER_LEVEL  = FULL_DAY_EXP * DAYS_PER_LEVEL;   // 350

// -> { level, levelStart, nextLevelAt, intoLevel, neededThisLevel, fraction }
//   level            the level this total EXP puts you on (starts at 1)
//   levelStart       total EXP where this level began
//   nextLevelAt      total EXP where the next level begins
//   intoLevel        EXP earned since this level began
//   neededThisLevel  EXP this level takes in all (always EXP_PER_LEVEL)
//   fraction         0..1, how far through this level
export function levelInfo(totalExp) {
  const total = Math.max(0, Math.floor(Number(totalExp) || 0));
  const perLevel = Math.max(1, EXP_PER_LEVEL);

  const levelsDone = Math.floor(total / perLevel);
  const levelStart = levelsDone * perLevel;
  const intoLevel  = total - levelStart;

  return {
    level: levelsDone + 1,
    levelStart,
    nextLevelAt: levelStart + perLevel,
    intoLevel,
    neededThisLevel: perLevel,
    fraction: intoLevel / perLevel
  };
}

// ---------------------------------------------------------------- the bar
// SSpriteProgBar is stretched from the left edge of SSpriteProgBarBG to show
// how far the student is through their current level. STextProgBarNum shows
// their total EXP over the total EXP the next level starts at, e.g. "340 / 350 EXP".
// STextLevel, near the top of the student view, shows the level, e.g. "Level 1".
//
// The bar fills over the background exactly, whatever origin the sprites
// have, so move or resize SSpriteProgBarBG in the editor and the bar follows.

const BAR_TEXT   = info => `${info.total} / ${info.nextLevelAt} EXP`;
const LEVEL_TEXT = info => `Level ${info.level}`;

// Where the fill's origin sits across its width (0 = left, 0.5 = middle),
// read once per instance before we start changing its width.
const originFraction = new WeakMap();

export function updateProgressBar(runtime, totalExp) {
  const info = { ...levelInfo(totalExp), total: Math.max(0, Math.floor(Number(totalExp) || 0)) };

  const bar  = runtime.objects.SSpriteProgBar?.getFirstInstance();
  const bg   = runtime.objects.SSpriteProgBarBG?.getFirstInstance();
  const text = runtime.objects.STextProgBarNum?.getFirstInstance();
  const levelText = runtime.objects.STextLevel?.getFirstInstance();

  // The track to fill: the background if it is there, otherwise the bar's own spot.
  if (bar) fillBar(bar, (bg ?? bar).getBoundingBox(), info.fraction);

  if (text) text.text = BAR_TEXT(info);
  if (levelText) levelText.text = LEVEL_TEXT(info);

  return info;
}

// Stretches `bar` from the left edge of `track` (a bounding box) to `fraction`
// (0..1) of its width, whatever origin the sprite has.
function fillBar(bar, track, fraction) {
  if (!originFraction.has(bar)) {
    const bb = bar.getBoundingBox();
    originFraction.set(bar, bb.width > 0 ? (bar.x - bb.left) / bb.width : 0.5);
  }
  const f = Math.min(1, Math.max(0, Number(fraction) || 0));
  const width = track.width * f;

  bar.width = width;
  bar.x = track.left + width * originFraction.get(bar);
  bar.isVisible = width >= 1;
}

// ---------------------------------------------------------------- the daily bar
// GUI_DailyEXPBar (student view) shows how much of today's checklist EXP the
// student has earned: empty with nothing ticked, full with everything ticked.
//
// "Everything" is the sum of the EXP of the items actually on today's list
// (after itemsForToday() in schedule.js), so a day with an extra item, like
// the Friday item, just has a bigger total - the bar still ends up full when
// every box is ticked. On a weekend-locked day the list is empty and the bar
// stays empty.
//
// The bar has no background, so the size and spot it was given in the editor
// is the full bar: move or resize it there and the fill follows.
//
// Two things feed it, and either can arrive first:
//   LoadChecklist -> updateDailyBar(runtime, { items })   today's list
//   LoadTotals    -> updateDailyBar(runtime, { earned })  today's pending_exp

const dailyBar = { earned: 0, max: 0 };
const dailyTrack = new WeakMap();   // the bar's editor-placed box, per instance

export function updateDailyBar(runtime, { items, earned } = {}) {
  if (items !== undefined)
    dailyBar.max = (items ?? []).reduce((sum, i) => sum + (Number(i.exp) || 0), 0);
  if (earned !== undefined)
    dailyBar.earned = Math.max(0, Number(earned) || 0);

  const fraction = dailyBar.max > 0 ? dailyBar.earned / dailyBar.max : 0;

  const bar = runtime.objects.GUI_DailyEXPBar?.getFirstInstance();
  if (bar) {
    if (!dailyTrack.has(bar)) {
      const bb = bar.getBoundingBox();
      dailyTrack.set(bar, { left: bb.left, width: bb.width });
    }
    fillBar(bar, dailyTrack.get(bar), fraction);
  }
  return { ...dailyBar, fraction: Math.min(1, fraction) };
}
