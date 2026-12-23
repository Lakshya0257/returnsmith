import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Brand } from '@shared/types';
import type { Store } from '@/entities';
import { bindSocketServer } from '@/socket/emitter';
import { brandAgent } from '@/agents/brand-agent';
import { policyAgent } from '@/agents/policy-agent';
import { storeService } from '@/services/store.service';

/** A stand-in socket server that records what would reach the workspace. */
const recordEmits = () => {
  const sent: Array<{ room: string; event: string; payload: unknown }> = [];
  const io = { to: (room: string) => ({ emit: (event: string, payload: unknown) => sent.push({ room, event, payload }) }) };
  bindSocketServer(io as never);
  return sent;
};

describe('store setup when things fail', () => {
  it('marks the brand ready, reports each failure, and never throws', async () => {
    const sent = recordEmits();
    const scraped: Brand = { name: 'Acme', logoUrl: null, color: '#123456' };
    const store = { id: 'store-1', brand: scraped, brandReady: false, versions: [], publishedVersion: null } as unknown as Store;

    const pick = brandAgent.pick;
    const run = policyAgent.run;
    brandAgent.pick = async () => {
      throw new Error('model unavailable');
    };
    policyAgent.run = async () => {
      throw new Error('agent crashed');
    };
    try {
      // The database is not connected in tests, so saving fails too.
      await assert.doesNotReject(storeService().finishSetup(store, { title: '', themeLogo: null, logoCandidates: [], themeColor: null, cssColors: [] }, scraped, 'hi'));
    } finally {
      brandAgent.pick = pick;
      policyAgent.run = run;
    }

    assert.equal(store.brandReady, true);
    assert.deepEqual(store.brand, scraped);
    const events = sent.map((s) => s.event);
    assert.ok(events.includes('brand_ready'), 'the workspace still gets its brand');
    const errors = sent.filter((s) => s.event === 'error').map((s) => (s.payload as { message: string }).message);
    assert.ok(errors.some((m) => m.startsWith('Could not save your brand')));
    assert.ok(errors.some((m) => m.includes('agent crashed') && m.includes('Send your message again')));
    assert.ok(sent.every((s) => s.room === 'store-1'));
  });
});
