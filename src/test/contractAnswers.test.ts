import { createAnswerChecker } from './contractAnswers';

// The checker itself, on one plain operation of the contract (`GET /v1/units`).
const check = createAnswerChecker();

const unit = {
  id: '5e0d0000-0000-4000-8000-000000000001',
  createdAt: '2026-12-24T00:00:00.000Z',
  updatedAt: '2026-12-24T00:00:00.000Z',
  systemKey: null,
  name: 'yeşik',
  shortName: 'yeş',
  active: true,
};
const codes = (body: unknown) => check('GET', '/v1/units', 200, body).map((item) => item.code);

describe('createAnswerChecker', () => {
  it('accepts an answer of the declared shape', () => {
    expect(check('GET', '/v1/units', 200, { data: [unit] })).toEqual([]);
  });

  it('names a key the backend does not send, a missing key and a wrong type', () => {
    expect(codes({ data: [{ ...unit, invented: 1 }] })).toEqual(['unrecognized_keys']);
    const { name: _name, ...nameless } = unit;
    expect(check('GET', '/v1/units', 200, { data: [nameless] })).toMatchObject([
      { op: 'GET /v1/units', path: '[].name', code: 'invalid_type' },
    ]);
    expect(codes({ data: [{ ...unit, active: 'yes' }] })).toEqual(['invalid_type']);
  });

  it('names an undeclared route and an undeclared status', () => {
    expect(check('GET', '/v1/nothing-here', 200, {})).toMatchObject([{ code: 'route' }]);
    expect(check('GET', '/v1/units', 202, {})).toMatchObject([{ code: 'status' }]);
  });
});
