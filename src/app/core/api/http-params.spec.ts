import { toHttpParams } from './http-params';

describe('toHttpParams', () => {
  it('omits null, undefined and empty string values', () => {
    const params = toHttpParams({
      keep: 'yes',
      empty: '',
      nil: null,
      missing: undefined,
      zero: 0,
      no: false,
    });
    expect(params.keys()).toEqual(['keep', 'zero', 'no']);
    expect(params.get('keep')).toBe('yes');
    expect(params.get('zero')).toBe('0');
    expect(params.get('no')).toBe('false');
    expect(params.get('empty')).toBeNull();
  });

  it('stringifies numbers and booleans', () => {
    const params = toHttpParams({ page: 2, unreadOnly: true });
    expect(params.get('page')).toBe('2');
    expect(params.get('unreadOnly')).toBe('true');
  });
});