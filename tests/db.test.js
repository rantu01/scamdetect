import { beforeEach, describe, expect, it } from 'vitest';
import * as db from '@/lib/db';

describe('file-backed development repository', () => {
  beforeEach(async () => {
    await db.resetDevelopmentStore();
  });

  it('inserts, reads and serializes documents without exposing internal ids', async () => {
    const created = await db.insertOne('users', { email: 'a@example.com', name: 'A' });
    expect(created.id).toMatch(/^[a-f0-9]{24}$/);
    expect(created._id).toBeUndefined();

    const found = await db.findOne('users', { _id: created.id });
    expect(found.email).toBe('a@example.com');
  });

  it('supports filters, sorting, pagination and counting', async () => {
    for (const level of ['low', 'high', 'critical', 'medium']) {
      await db.insertOne('analyses', { riskLevel: level, score: level.length, createdAt: new Date() });
    }
    const page = await db.findMany('analyses', {
      filter: { riskLevel: { $in: ['high', 'critical'] } },
      sort: { score: -1 },
      skip: 0,
      limit: 1,
    });
    expect(page).toHaveLength(1);
    expect(page[0].riskLevel).toBe('critical');
    await expect(db.count('analyses', {})).resolves.toBe(4);
    await expect(db.count('analyses', { riskLevel: 'low' })).resolves.toBe(1);
  });

  it('applies set, inc and push updates', async () => {
    const created = await db.insertOne('users', { email: 'b@example.com', visits: 1, tags: [] });
    await db.updateOne('users', { _id: created.id }, {
      $set: { name: 'B' },
      $inc: { visits: 2 },
      $push: { tags: 'verified' },
    });
    const found = await db.findOne('users', { _id: created.id });
    expect(found.name).toBe('B');
    expect(found.visits).toBe(3);
    expect(found.tags).toEqual(['verified']);
  });

  it('updates all matching documents', async () => {
    await db.insertOne('service_sos_contacts', { userId: 'owner', isPrimary: true });
    await db.insertOne('service_sos_contacts', { userId: 'owner', isPrimary: true });
    await db.insertOne('service_sos_contacts', { userId: 'other', isPrimary: true });

    await expect(
      db.updateMany('service_sos_contacts', { userId: 'owner' }, { $set: { isPrimary: false } }),
    ).resolves.toEqual({ matchedCount: 2, modifiedCount: 2 });
    await expect(db.findMany('service_sos_contacts', {
      filter: { userId: 'owner', isPrimary: true },
    })).resolves.toHaveLength(0);
    await expect(db.findMany('service_sos_contacts', {
      filter: { userId: 'other', isPrimary: true },
    })).resolves.toHaveLength(1);
  });

  it('deletes by owner id only', async () => {
    const mine = await db.insertOne('analyses', { userId: 'a'.repeat(24) });
    const theirs = await db.insertOne('analyses', { userId: 'b'.repeat(24) });
    await db.deleteOne('analyses', { _id: mine.id, userId: mine.userId });
    await expect(db.findOne('analyses', { _id: mine.id })).resolves.toBeNull();
    await expect(db.findOne('analyses', { _id: theirs.id })).resolves.not.toBeNull();
  });

  it('groups counts by a field using real records', async () => {
    await db.insertOne('analyses', { category: 'phishing' });
    await db.insertOne('analyses', { category: 'phishing' });
    await db.insertOne('analyses', { category: 'fake_job_offer' });
    const groups = await db.groupCount('analyses', 'category');
    expect(groups).toEqual({ phishing: 2, fake_job_offer: 1 });
  });
});
