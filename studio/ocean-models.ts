// Shared by the product editor and the static homepage build.
export const models = [
  { value: 'yellowfin', title: 'Tuna', slugs: ['tuna-loin-fresh', 'tuna'], habitat: 'open' },
  { value: 'bonito', title: 'Tongkol', slugs: ['tongkol', 'babytuna'], habitat: 'open' },
  { value: 'mahi', title: 'Lemadang', slugs: ['lemadang', 'mahi-mahi'], habitat: 'surface' },
  { value: 'hairtail', title: 'Layur', slugs: ['layur', 'hairtail', 'ribbonfish'], habitat: 'reef' },
  { value: 'grouper', title: 'Kerapu', slugs: ['kerapu', 'grouper'], habitat: 'reef' },
  { value: 'snapper', title: 'Kakap', slugs: ['kakap', 'snapper'], habitat: 'reef' },
  { value: 'squid', title: 'Cumi', slugs: ['cumi', 'cumi-cumi', 'squid'], habitat: 'reef' },
  { value: 'shrimp', title: 'Udang', slugs: ['udang', 'shrimp'], habitat: 'sand' },
  { value: 'crab', title: 'Kepiting', slugs: ['kepiting', 'crab'], habitat: 'sand' },
  { value: 'lobster', title: 'Lobster', slugs: ['lobster'], habitat: 'sand' },
] as const;

export type OceanModel = typeof models[number]['value'];
export type Habitat = typeof models[number]['habitat'];
export interface OceanSettings {
  enabled?: boolean;
  model?: OceanModel | 'auto';
  count?: number;
  habitat?: Habitat | 'auto';
}

export function resolveModel(slug: string, model?: string) {
  return model && model !== 'auto'
    ? models.find(item => item.value === model)
    : models.find(item => item.slugs.some(alias => alias === slug));
}
