/**
 * Savings-hierarchy methodology — progress-ring geometry.
 *
 * Pure and deterministic: maps a HierarchyEvaluation onto the segments of a
 * full-circle ring (the Escalera screen's header visual). Fractions of one
 * turn, not angles or pixels — the component owns the rendering.
 *
 * Honesty rules (mirrors the app-wide "no invented numbers" principle):
 * - Completed levels fill their whole segment.
 * - The current level fills proportionally to its measurable progress; when
 *   the level has no measurable ratio (expensive debts without a known
 *   starting total, goals) the segment fills whole as a "you are here" pin
 *   and is flagged `indeterminate` so the UI never derives a percentage.
 * - Locked levels never fill, even when the engine knows partial progress
 *   toward them — the ring narrates the path, one level at a time.
 */

import { LEVEL_IDS, type HierarchyEvaluation, type LevelId, type LevelState } from './types';

export interface RingSegment {
  id: LevelId;
  /** 1-based position in the hierarchy. */
  index: number;
  state: LevelState;
  /** Segment start, as a fraction of the full turn in [0, 1). */
  start: number;
  /** Segment end, as a fraction of the full turn in (0, 1]. */
  end: number;
  /**
   * End of the filled sub-arc, in [start, end]. Equal to `start` when
   * nothing is filled and to `end` when the segment is full.
   */
  fillEnd: number;
  /** True when the fill is a position pin, not a measured ratio. */
  indeterminate: boolean;
}

const SEGMENT_SPAN = 1 / LEVEL_IDS.length;

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * The five ring segments in methodology order, starting at fraction 0 (the
 * component decides where fraction 0 points, typically 12 o'clock).
 */
export function ladderRingSegments(evaluation: HierarchyEvaluation): RingSegment[] {
  return evaluation.levels.map((level) => {
    const start = (level.index - 1) * SEGMENT_SPAN;
    const end = level.index * SEGMENT_SPAN;

    let fillEnd = start;
    let indeterminate = false;
    if (level.state === 'completed') {
      fillEnd = end;
    } else if (level.state === 'current') {
      if (level.progress != null) {
        fillEnd = start + clamp01(level.progress) * SEGMENT_SPAN;
      } else {
        fillEnd = end;
        indeterminate = true;
      }
    }

    return { id: level.id, index: level.index, state: level.state, start, end, fillEnd, indeterminate };
  });
}

/**
 * The percentage shown in the ring's center: the current level's measurable
 * progress rounded to whole percent, or null when the level has none (the
 * UI falls back to the "index/5" step label — never an invented number).
 */
export function ladderRingPercent(evaluation: HierarchyEvaluation): number | null {
  const current = evaluation.levels.find((level) => level.id === evaluation.currentLevelId);
  if (current?.progress == null) {
    return null;
  }
  return Math.round(clamp01(current.progress) * 100);
}
