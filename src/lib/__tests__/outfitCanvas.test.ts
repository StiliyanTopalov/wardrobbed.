import {
  addPlacement,
  applyLive,
  NO_LIVE,
  startTracking,
  trackMove,
  bringToFront,
  defaultOutfitName,
  hitTest,
  localISODate,
  MAX_SCALE,
  MIN_SCALE,
  moveZ,
  normalizeRotation,
  normalizeZ,
  removePlacement,
  samePlacements,
  updatePlacement,
  type Placement,
} from '../outfitCanvas';

const p = (item_id: string, z: number, extra: Partial<Placement> = {}): Placement => ({
  item_id,
  x: 0.5,
  y: 0.5,
  scale: 1,
  rotation: 0,
  z,
  ...extra,
});
const order = (ps: Placement[]) => normalizeZ(ps).map((x) => x.item_id);

describe('z-order', () => {
  it('normalizes to 0..n-1 keeping order', () => {
    expect(normalizeZ([p('a', 5), p('b', -2), p('c', 9)]).map((x) => [x.item_id, x.z])).toEqual([
      ['b', 0],
      ['a', 1],
      ['c', 2],
    ]);
  });
  it('moves forward / backward by one and stops at the edges', () => {
    const ps = [p('a', 0), p('b', 1), p('c', 2)];
    expect(order(moveZ(ps, 'a', 1))).toEqual(['b', 'a', 'c']);
    expect(order(moveZ(ps, 'c', -1))).toEqual(['a', 'c', 'b']);
    expect(order(moveZ(ps, 'c', 1))).toEqual(['a', 'b', 'c']);
    expect(order(moveZ(ps, 'a', -1))).toEqual(['a', 'b', 'c']);
  });
  it('brings to front', () => {
    expect(order(bringToFront([p('a', 0), p('b', 1), p('c', 2)], 'a'))).toEqual(['b', 'c', 'a']);
  });
});

describe('add / remove / update', () => {
  it('adds on top with category defaults, ignores duplicates', () => {
    const one = addPlacement([], 'shoe', 'footwear');
    expect(one[0]).toMatchObject({ item_id: 'shoe', z: 0, rotation: 0 });
    expect(one[0]!.y).toBeGreaterThan(0.8);
    const two = addPlacement(one, 'tee', 'top');
    expect(two[1]!.z).toBe(1);
    expect(addPlacement(two, 'tee', 'top')).toHaveLength(2);
  });
  it('offsets an item added onto an occupied spot', () => {
    const ps = addPlacement(addPlacement([], 'a', 'top'), 'b', 'top');
    expect(ps[1]!.x).not.toBe(ps[0]!.x);
  });
  it('removes and renumbers z', () => {
    expect(removePlacement([p('a', 0), p('b', 1), p('c', 2)], 'b').map((x) => x.z)).toEqual([0, 1]);
  });
  it('clamps position, scale and rotation', () => {
    const [r] = updatePlacement([p('a', 0)], 'a', { x: 1.4, y: -1, scale: 99, rotation: 270 });
    expect(r).toMatchObject({ x: 1, y: 0, scale: MAX_SCALE, rotation: -90 });
    expect(updatePlacement([p('a', 0)], 'a', { scale: 0 })[0]!.scale).toBe(MIN_SCALE);
  });
});

describe('helpers', () => {
  it('normalizes rotation to (-180, 180]', () => {
    expect(normalizeRotation(540)).toBe(180);
    expect(normalizeRotation(-190)).toBe(170);
    expect(normalizeRotation(-360)).toBe(0);
    expect(Object.is(normalizeRotation(-360), -0)).toBe(false);
  });
  it('uses the local date, not UTC', () => {
    expect(localISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(defaultOutfitName(new Date(2026, 11, 3))).toBe('Аутфит 03.12');
  });
  it('compares placements regardless of array order', () => {
    const a = [p('a', 0), p('b', 1)];
    expect(samePlacements(a, [a[1]!, a[0]!])).toBe(true);
    expect(samePlacements(a, [p('a', 0, { x: 0.6 }), p('b', 1)])).toBe(false);
  });
});

describe('hitTest', () => {
  // канвас 300x400; BASE_BOX 0.45 → кутия 135px при scale 1
  const W = 300;
  const H = 400;
  it('returns the topmost item under the point', () => {
    const ps = [p('under', 0), p('over', 1)];
    expect(hitTest(ps, 150, 200, W, H)).toBe('over');
    expect(hitTest(ps, 5, 5, W, H)).toBeNull();
  });
  it('respects rotation', () => {
    // ъгълът на кутията е вътре без ротация, но извън при 45°
    const corner = { x: 150 + 55, y: 200 + 55 };
    expect(hitTest([p('a', 0)], corner.x, corner.y, W, H)).toBe('a');
    expect(hitTest([p('a', 0, { rotation: 45 })], corner.x, corner.y, W, H)).toBeNull();
  });
});

describe('touch tracking', () => {
  it('one finger moves by the finger delta', () => {
    const t = startTracking([{ x: 10, y: 10 }], NO_LIVE);
    expect(trackMove(t, [{ x: 40, y: 0 }])).toEqual({ dx: 30, dy: -10, ds: 1, dr: 0 });
  });
  it('two fingers scale by span ratio and rotate by angle change', () => {
    const t = startTracking(
      [
        { x: 100, y: 100 },
        { x: 140, y: 100 },
      ],
      NO_LIVE,
    );
    // разстояние 40 → 100 (2.5x), ъгъл 0° → 90°, фокусът остава на място
    const l = trackMove(t, [
      { x: 120, y: 50 },
      { x: 120, y: 150 },
    ]);
    expect(l.ds).toBeCloseTo(2.5);
    expect(l.dr).toBeCloseTo(90);
    expect(l.dx).toBeCloseTo(0);
  });
  it('continues from the accumulated state when a finger is added', () => {
    const moved = { dx: 20, dy: 0, ds: 1, dr: 0 };
    const t = startTracking(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
      moved,
    );
    expect(
      trackMove(t, [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ]),
    ).toEqual(moved);
  });
  it('does not jump when the angle crosses ±180°', () => {
    const t = startTracking(
      [
        { x: 0, y: 0 },
        { x: -10, y: 1 },
      ],
      NO_LIVE,
    );
    expect(
      Math.abs(
        trackMove(t, [
          { x: 0, y: 0 },
          { x: -10, y: -1 },
        ]).dr,
      ),
    ).toBeLessThan(15);
  });
  it('applies accumulated changes with clamping', () => {
    const [r] = applyLive([p('a', 0)], 'a', { dx: 30, dy: -40, ds: 10, dr: 30 }, 300, 400);
    expect(r).toMatchObject({ x: 0.6, y: 0.4, scale: MAX_SCALE, rotation: 30 });
  });
});
