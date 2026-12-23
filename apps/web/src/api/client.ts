import type { Brand, CarrierEvent, ChatTurn, Policy, PortalOrder, ReturnLineRequest, ReturnQuote, ReturnRecord, Store } from '@shared/types';

export interface PortalData {
  store: { id: string; slug: string; url: string; brand: Brand; currency: string };
  policy: Policy | null;
  preview: boolean;
  orders: PortalOrder[];
  returns: ReturnRecord[];
}

const request = async <T>(path: string, payload?: unknown): Promise<T> => {
  const response = await fetch(`/api${path}`, {
    method: payload ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const body = (await response.json().catch(() => null)) as { status: 'success' | 'error'; data: T & { message?: string } } | null;
  if (!response.ok || body?.status !== 'success') throw new Error(body?.data?.message ?? `Request failed (${response.status})`);
  return body.data;
};

export const api = {
  stores: () => request<Store[]>('/stores'),
  store: (id: string) => request<Store>(`/stores/${id}`),
  createStore: (url: string, prompt: string) => request<Store>('/stores', { url, prompt }),
  conversation: (id: string) => request<ChatTurn[]>(`/stores/${id}/conversation`),
  publish: (id: string, version: number) => request<Store>(`/stores/${id}/publish`, { version }),
  portal: (slug: string) => request<PortalData>(`/portal/${slug}`),
  quote: (orderId: string, lines: ReturnLineRequest[]) => request<ReturnQuote>('/returns/quote', { orderId, lines }),
  createReturn: (orderId: string, lines: ReturnLineRequest[]) => request<ReturnRecord>('/returns', { orderId, lines }),
  getReturn: (id: string) => request<ReturnRecord>(`/returns/${id}`),
  carrier: (id: string, event: CarrierEvent) => request<ReturnRecord>(`/returns/${id}/carrier`, { event }),
};
