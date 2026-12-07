import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBillsSummary, listBills } from '@/lib/service-client';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('service API client', () => {
  it('unwraps the API response envelope for collection and summary requests', async () => {
    const bills = [{ id: 'bill-1', name: 'Internet' }];
    const summary = { total: 1200, billCount: 1 };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { data: bills } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { data: summary } }),
      });
    vi.stubGlobal('fetch', fetchMock);

    await expect(listBills()).resolves.toEqual(bills);
    await expect(getBillsSummary()).resolves.toEqual(summary);
  });

  it('surfaces API error messages to the caller', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ success: false, error: { message: 'Authentication required' } }),
    }));

    await expect(listBills()).rejects.toThrow('Authentication required');
  });
});
