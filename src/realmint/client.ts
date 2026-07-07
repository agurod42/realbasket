import { REALMINT_API_URL } from "../constants.js";
import type { MarketSnapshot, RealmintAsset, RealmintScore } from "../types.js";
import { FIXTURE_ASSETS, FIXTURE_MARKET, FIXTURE_SCORES } from "./fixtures.js";

export class RealmintApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    body: string,
  ) {
    super(`Realmint API ${status} on ${path}: ${body.slice(0, 200)}`);
    this.name = "RealmintApiError";
  }
}

export interface RealmintClientOptions {
  baseUrl?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}

/**
 * Thin client for Realmint's production REST API (api.realmint.io).
 * Read endpoints require an API key (`x-api-key`).
 */
export class RealmintClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: RealmintClientOptions = {}) {
    this.baseUrl = (opts.baseUrl ?? process.env.REALMINT_API_URL ?? REALMINT_API_URL).replace(/\/$/, "");
    this.apiKey = opts.apiKey ?? process.env.REALMINT_API_KEY;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  get hasCredentials(): boolean {
    return Boolean(this.apiKey);
  }

  private async get<T>(path: string): Promise<T> {
    const headers: Record<string, string> = { accept: "application/json" };
    if (this.apiKey) headers["x-api-key"] = this.apiKey;
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, { headers });
    if (!res.ok) throw new RealmintApiError(res.status, path, await res.text());
    return (await res.json()) as T;
  }

  listAssets(): Promise<RealmintAsset[]> {
    return this.get<RealmintAsset[]>("/v1/assets");
  }

  async listMarket(ids?: string[]): Promise<MarketSnapshot[]> {
    const query = ids?.length ? `?ids=${encodeURIComponent(ids.join(","))}&strict=false` : "";
    const body = await this.get<{ data?: MarketSnapshot[] } | MarketSnapshot[]>(`/v1/assets/market${query}`);
    return Array.isArray(body) ? body : (body.data ?? []);
  }

  getAsset(assetId: string): Promise<RealmintAsset> {
    return this.get<RealmintAsset>(`/v1/assets/${encodeURIComponent(assetId)}`);
  }

  /** The Risk & Rights score — live-computed by Realmint's scoring engine. */
  getScore(assetId: string): Promise<RealmintScore> {
    return this.get<RealmintScore>(`/v1/assets/${encodeURIComponent(assetId)}/score`);
  }

  getRouteSupport(assetId: string): Promise<unknown> {
    return this.get<unknown>(`/v1/assets/${encodeURIComponent(assetId)}/route-support`);
  }
}

export interface RealmintDataSource {
  readonly mode: "live" | "fixture";
  listAssets(): Promise<RealmintAsset[]>;
  getScore(assetId: string): Promise<RealmintScore>;
  listMarket(ids?: string[]): Promise<MarketSnapshot[]>;
}

class LiveDataSource implements RealmintDataSource {
  readonly mode = "live";
  constructor(private readonly client: RealmintClient) {}
  listAssets() {
    return this.client.listAssets();
  }
  getScore(assetId: string) {
    return this.client.getScore(assetId);
  }
  listMarket(ids?: string[]) {
    return this.client.listMarket(ids);
  }
}

class FixtureDataSource implements RealmintDataSource {
  readonly mode = "fixture";
  async listAssets() {
    return FIXTURE_ASSETS;
  }
  async getScore(assetId: string) {
    const score = FIXTURE_SCORES[assetId];
    if (!score) throw new Error(`No fixture score for asset '${assetId}'`);
    return score;
  }
  async listMarket(ids?: string[]) {
    return ids?.length ? FIXTURE_MARKET.filter((m) => ids.includes(m.asset_id)) : FIXTURE_MARKET;
  }
}

/**
 * Live data source when a Realmint API key is available, otherwise the
 * bundled schema-accurate fixtures (so the plugin is runnable out of the box).
 */
export function resolveDataSource(opts: RealmintClientOptions = {}): RealmintDataSource {
  const client = new RealmintClient(opts);
  return client.hasCredentials ? new LiveDataSource(client) : new FixtureDataSource();
}
