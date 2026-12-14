import { resolveModel, type Habitat, type OceanModel } from '../../studio/ocean-models';
import { productPath, type Locale } from '../i18n';
import type { ProductDocument } from '../types/sanity';

export interface OceanProduct {
  name: string;
  href: string;
  model: OceanModel;
  habitat: Habitat;
  copy: number;
}

export function oceanProducts(products: ProductDocument[], locale: Locale): OceanProduct[] {
  return products.flatMap(product => {
    const settings = product.ocean;
    const model = resolveModel(product.slug, settings?.model);
    if (!model || settings?.enabled === false) return [];
    const count = settings?.count ?? 1;
    const habitat = settings?.habitat;
    const canSwim = model.habitat !== 'sand' && (habitat === 'open' || habitat === 'reef' || habitat === 'surface');
    return Array.from({ length: Number.isInteger(count) ? Math.min(3, Math.max(1, count)) : 1 }, (_, copy) => ({
      name: product.name,
      href: productPath(locale, product.slug),
      model: model.value,
      habitat: canSwim ? habitat : model.habitat,
      copy,
    }));
  });
}
