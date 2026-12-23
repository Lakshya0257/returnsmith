import type { Brand, Store as StoreResponse } from '@shared/types';
import type { BrandSignals } from '@/services/shopify.service';
import { dataSource } from '@/config/database';
import { Store } from '@/entities';
import { HttpError } from '@/utils/http-error';
import { shopifyService } from '@/services/shopify.service';
import { demoDataService } from '@/services/demo-data.service';
import { agentSession } from '@/agents/session';
import { brandAgent } from '@/agents/brand-agent';
import { policyAgent } from '@/agents/policy-agent';
import { emitter } from '@/socket/emitter';

export const storeService = () => {
  const storeRepo = () => dataSource.getRepository(Store);

  const toResponse = (store: Store): StoreResponse => ({
    id: store.id,
    slug: store.slug,
    url: store.url,
    currency: store.currency,
    brand: store.brand,
    products: store.products,
    versions: store.versions,
    publishedVersion: store.publishedVersion,
    brandReady: store.brandReady,
    agentRunning: agentSession.isRunning(store.id),
  });

  const findById = async (id: string) => {
    const store = await storeRepo().findOneBy({ id });
    if (!store) throw new HttpError(404, 'Store not found');
    return store;
  };

  const findBySlug = async (slug: string) => {
    const store = await storeRepo().findOneBy({ slug });
    if (!store) throw new HttpError(404, 'Store not found');
    return store;
  };

  const uniqueSlug = async (hostname: string) => {
    const base = hostname.replace(/^www\./, '').split('.')[0].toLowerCase();
    let slug = base;
    for (let n = 2; await storeRepo().existsBy({ slug }); n++) slug = `${base}-${n}`;
    return slug;
  };

  const createStore = async (url: string, prompt: string) => {
    const { origin, currency, brand, signals, products } = await shopifyService().importStore(url);
    const store = await storeRepo().save(
      storeRepo().create({ slug: await uniqueSlug(origin.hostname), url: origin.toString(), currency, brand, products, brandReady: false }),
    );
    await demoDataService().seedOrders(store.id, origin.hostname, currency, products);

    void finishSetup(store, signals, brand, prompt);

    return toResponse(store);
  };

  const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

  /**
   * The slow part of creating a store, after the response has gone back: pick the
   * brand, mark it ready, then run the agent on the merchant's first message.
   * Each stage is caught on its own and reported to the workspace, so one failure
   * never leaves the store stuck or takes the server down.
   */
  const finishSetup = async (store: Store, signals: BrandSignals, scraped: Brand, prompt: string) => {
    try {
      store.brand = await brandAgent.pick(signals, scraped);
    } catch (error) {
      console.error(`[store ${store.id}] brand agent failed`, error);
      store.brand = scraped;
    }

    store.brandReady = true;
    try {
      emitter.storeUpdated(toResponse(await storeRepo().save(store)));
    } catch (error) {
      console.error(`[store ${store.id}] saving the brand failed`, error);
      emitter.storeError(store.id, `Could not save your brand: ${describe(error)}`);
    }
    emitter.brandReady(store.id, store.brand);

    try {
      await policyAgent.run(store.id, prompt);
    } catch (error) {
      console.error(`[store ${store.id}] first agent run failed`, error);
      emitter.storeError(store.id, `The agent could not start: ${describe(error)}. Send your message again to retry.`);
    }
  };

  const getStores = async () => (await storeRepo().find({ order: { createdAt: 'DESC' } })).map(toResponse);

  const getStore = async (id: string) => toResponse(await findById(id));

  const publishVersion = async (id: string, number: number) => {
    const store = await findById(id);
    const version = store.versions.find((v) => v.number === number);
    if (!version?.proof || version.proof.failed > 0) throw new HttpError(400, 'Only versions whose proof fully passes can go live');
    store.publishedVersion = number;
    const response = toResponse(await storeRepo().save(store));
    emitter.storeUpdated(response);
    return response;
  };

  /** Takes the portal back to preview mode: shoppers see the latest draft marked as a preview. */
  const unpublish = async (id: string) => {
    const store = await findById(id);
    store.publishedVersion = null;
    const response = toResponse(await storeRepo().save(store));
    emitter.storeUpdated(response);
    return response;
  };

  const saveStore = (store: Store) => storeRepo().save(store);

  /** Reads the storefront again for its logo, colours, fonts and product links. */
  const refreshBrand = async (id: string) => {
    const store = await findById(id);
    const { brand, signals, products } = await shopifyService().importStore(store.url);
    store.brand = await brandAgent.pick(signals, brand);
    store.brandReady = true;
    store.products = products;
    const response = toResponse(await storeRepo().save(store));
    await demoDataService().linkProducts(id, products);
    emitter.storeUpdated(response);
    emitter.brandReady(id, store.brand);
    return response;
  };

  return { toResponse, findById, findBySlug, createStore, finishSetup, getStores, getStore, publishVersion, unpublish, saveStore, refreshBrand };
};
