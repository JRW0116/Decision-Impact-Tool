import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateInputs} from '../netlify/functions/decisions.mjs';
test('permits partial inputs and ignores a supplied owner', () => {
  const value = validateInputs({sources:'2', owner_id:'other-user'});
  assert.equal(value.sources, '2'); assert.equal(value.owner_id, undefined);
});
test('rejects negative and fractional counts', () => {
  assert.equal(validateInputs({people:'-1'}), null);
  assert.equal(validateInputs({people:'1.5'}), null);
});
test('rejects invalid decision and reversed dates', () => {
  assert.equal(validateInputs({repealed:'Maybe'}), null);
  assert.equal(validateInputs({discovered:'2026-12-05T12:00',implemented:'2026-12-05T11:00'}), null);
});
