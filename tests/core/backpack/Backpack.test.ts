import { describe, it, expect } from 'vitest';
import {
  createEmptyBackpack,
  placeAt,
  swap,
  plantAt,
  findEmpty,
  collectOccupied,
} from '../../../src/core/backpack/Backpack';
import { asPlantId } from '../../../src/types/ids';

describe('Backpack', () => {
  it('starts empty', () => {
    const b = createEmptyBackpack(2, 4);
    expect(b.slots.length).toBe(8);
    expect(collectOccupied(b).length).toBe(0);
  });

  it('placeAt places and reads back', () => {
    const id = asPlantId('p1');
    let b = createEmptyBackpack(2, 4);
    b = placeAt(b, 0, 1, id);
    expect(plantAt(b, 0, 1)).toBe(id);
    expect(plantAt(b, 0, 0)).toBeUndefined();
  });

  it('swap exchanges two cells', () => {
    const id1 = asPlantId('p1');
    const id2 = asPlantId('p2');
    let b = createEmptyBackpack(2, 4);
    b = placeAt(b, 0, 0, id1);
    b = placeAt(b, 1, 1, id2);
    b = swap(b, { row: 0, col: 0 }, { row: 1, col: 1 });
    expect(plantAt(b, 0, 0)).toBe(id2);
    expect(plantAt(b, 1, 1)).toBe(id1);
  });

  it('findEmpty returns first empty slot', () => {
    let b = createEmptyBackpack(2, 4);
    b = placeAt(b, 0, 0, asPlantId('p1'));
    const e = findEmpty(b);
    expect(e).toEqual({ row: 0, col: 1 });
  });

  it('findEmpty returns undefined when full', () => {
    let b = createEmptyBackpack(1, 2);
    b = placeAt(b, 0, 0, asPlantId('p1'));
    b = placeAt(b, 0, 1, asPlantId('p2'));
    expect(findEmpty(b)).toBeUndefined();
  });

  it('throws on out-of-bounds', () => {
    const b = createEmptyBackpack(2, 4);
    expect(() => placeAt(b, 5, 5, asPlantId('p1'))).toThrow();
  });
});
