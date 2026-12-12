import { vi } from 'vitest';
import { saveBlob } from './download';

describe('saveBlob', () => {
  it('creates a download link and revokes the object URL', () => {
    vi.useFakeTimers();
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    try {
      saveBlob(new Blob(['x']), 'export.csv');
      expect(create).toHaveBeenCalled();
      expect(click).toHaveBeenCalled();
      vi.runAllTimers();
      expect(revoke).toHaveBeenCalledWith('blob:test');
    } finally {
      create.mockRestore();
      revoke.mockRestore();
      click.mockRestore();
      vi.useRealTimers();
    }
  });
});