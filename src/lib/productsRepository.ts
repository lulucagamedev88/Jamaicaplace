import { supabase, isSupabaseConfigured } from './supabase';
import {
  PlaceOfMarketInfo,
  Product,
  ProductCondition,
  ProductModerationStatus,
} from '../types';
import { INITIAL_PRODUCTS, PLACES_OF_MARKET } from '../data/seedData';

export interface SyncResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

const VALID_CONDITIONS = new Set<ProductCondition>(['novo', 'como-novo', 'bom-estado']);
const VALID_STATUSES = new Set<ProductModerationStatus>([
  'published',
  'pending',
  'approved',
  'rejected',
  'archived',
]);
const OPTIONAL_PRODUCT_COLUMNS = new Set(['status', 'active', 'featured', 'updated_at', 'updatedAt']);

// Detected at runtime if a pre-existing Supabase table uses camelCase columns
let detectedCamelCaseSchema = false;

export function isProductPubliclyVisible(product: Product): boolean {
  if (product.active === false) return false;
  if (
    product.status === 'rejected' ||
    product.status === 'archived' ||
    product.status === 'pending'
  ) {
    return false;
  }
  return true;
}

export function sortProductsByNewest(items: Product[]): Product[] {
  return [...items].sort((a, b) => {
    const tA = new Date(a.createdAt).getTime();
    const tB = new Date(b.createdAt).getTime();
    if (Number.isNaN(tA) && Number.isNaN(tB)) return 0;
    if (Number.isNaN(tA)) return 1;
    if (Number.isNaN(tB)) return -1;
    return tB - tA;
  });
}

export function deduplicateProducts(items: Product[]): Product[] {
  const seen = new Set<string>();
  const unique: Product[] = [];
  for (const item of items) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    unique.push(item);
  }
  return unique;
}

export function upsertProductInList(list: Product[], product: Product): Product[] {
  const exists = list.some((p) => p.id === product.id);
  const updated = exists
    ? list.map((p) => (p.id === product.id ? product : p))
    : [product, ...list];
  return deduplicateProducts(updated);
}

function parseImagesField(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
      }
    } catch {
      return [raw.trim()];
    }
  }
  return [];
}

export function mapRowToProduct(row: Record<string, unknown> | null | undefined): Product | null {
  if (!row || typeof row !== 'object') return null;

  if ('placeSlug' in row && !('place_slug' in row)) {
    detectedCamelCaseSchema = true;
  }

  const id = typeof row.id === 'string' ? row.id : row.id != null ? String(row.id) : '';
  const title = typeof row.title === 'string' ? row.title : '';
  const placeSlug =
    (typeof row.place_slug === 'string' && row.place_slug) ||
    (typeof row.placeSlug === 'string' && row.placeSlug) ||
    '';

  if (!id || !title || !placeSlug) return null;

  const rawCondition = row.condition;
  const condition: ProductCondition =
    typeof rawCondition === 'string' && VALID_CONDITIONS.has(rawCondition as ProductCondition)
      ? (rawCondition as ProductCondition)
      : 'novo';

  const rawDelivery = row.delivery_method ?? row.deliveryMethod;
  const deliveryMethod: 'jamaicaplace' | 'seller-managed' =
    rawDelivery === 'seller-managed' ? 'seller-managed' : 'jamaicaplace';

  const rawStatus = row.status ?? row.moderation_status ?? row.moderationStatus;
  const status: ProductModerationStatus | undefined =
    typeof rawStatus === 'string' && VALID_STATUSES.has(rawStatus as ProductModerationStatus)
      ? (rawStatus as ProductModerationStatus)
      : undefined;

  const originalPriceRaw = row.original_price ?? row.originalPrice;
  const originalPrice =
    originalPriceRaw != null && !Number.isNaN(Number(originalPriceRaw))
      ? Number(originalPriceRaw)
      : undefined;

  const active = typeof row.active === 'boolean' ? row.active : undefined;

  const createdAtRaw = row.created_at ?? row.createdAt;
  const createdAt =
    typeof createdAtRaw === 'string' && createdAtRaw.trim()
      ? createdAtRaw
      : new Date().toISOString();

  return {
    id,
    title,
    description: typeof row.description === 'string' ? row.description : '',
    price: Number(row.price) || 0,
    originalPrice,
    category: typeof row.category === 'string' && row.category ? row.category : 'Geral',
    placeSlug,
    condition,
    images: parseImagesField(row.images),
    stock: Math.max(0, Number(row.stock) || 0),
    sellerId:
      (typeof row.seller_id === 'string' && row.seller_id) ||
      (typeof row.sellerId === 'string' && row.sellerId) ||
      'seller-unknown',
    sellerName:
      (typeof row.seller_name === 'string' && row.seller_name) ||
      (typeof row.sellerName === 'string' && row.sellerName) ||
      'Vendedor Jamaicaplace',
    isOfficial: Boolean(row.is_official ?? row.isOfficial ?? false),
    location: typeof row.location === 'string' && row.location ? row.location : 'Luanda',
    deliveryMethod,
    createdAt,
    featured: typeof row.featured === 'boolean' ? row.featured : undefined,
    status: status ?? (active === false ? 'archived' : 'published'),
    active: active ?? (status === 'rejected' || status === 'archived' || status === 'pending' ? false : true),
  };
}

function mapProductToRow(
  product: Product,
  camelCase: boolean = detectedCamelCaseSchema
): Record<string, unknown> {
  const status = product.status ?? 'published';
  const active =
    product.active ??
    (status !== 'rejected' && status !== 'archived' && status !== 'pending');

  if (camelCase) {
    return {
      id: product.id,
      title: product.title,
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice ?? null,
      category: product.category,
      placeSlug: product.placeSlug,
      condition: product.condition,
      images: product.images,
      stock: product.stock,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      isOfficial: product.isOfficial,
      location: product.location,
      deliveryMethod: product.deliveryMethod,
      featured: Boolean(product.featured),
      status,
      active,
      createdAt: product.createdAt,
    };
  }

  return {
    id: product.id,
    title: product.title,
    description: product.description,
    price: product.price,
    original_price: product.originalPrice ?? null,
    category: product.category,
    place_slug: product.placeSlug,
    condition: product.condition,
    images: product.images,
    stock: product.stock,
    seller_id: product.sellerId,
    seller_name: product.sellerName,
    is_official: product.isOfficial,
    location: product.location,
    delivery_method: product.deliveryMethod,
    featured: Boolean(product.featured),
    status,
    active,
    created_at: product.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function extractMissingColumnName(errorMessage: string): string | null {
  const match =
    errorMessage.match(/Could not find the '([^']+)' column/i) ||
    errorMessage.match(/column "([^"]+)" of relation/i);
  return match ? match[1] : null;
}

export async function fetchProductsFromSupabase(options?: {
  seedIfEmpty?: boolean;
}): Promise<SyncResult<Product[]>> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase não configurado.' };
  }

  try {
    const { data, error } = await supabase.from('products').select('*');
    if (error) {
      return { success: false, error: error.message };
    }

    const mapped = sortProductsByNewest(
      deduplicateProducts(
        (data || [])
          .map((row) => mapRowToProduct(row as Record<string, unknown>))
          .filter((item): item is Product => item !== null)
      )
    );

    if (mapped.length === 0 && options?.seedIfEmpty) {
      const seededRows = INITIAL_PRODUCTS.map((item) => mapProductToRow(item));
      const { error: seedError } = await supabase
        .from('products')
        .upsert(seededRows, { onConflict: 'id', ignoreDuplicates: true });

      if (!seedError) {
        const { data: afterSeed, error: refetchError } = await supabase.from('products').select('*');
        if (!refetchError && Array.isArray(afterSeed)) {
          const seededMapped = sortProductsByNewest(
            deduplicateProducts(
              afterSeed
                .map((row) => mapRowToProduct(row as Record<string, unknown>))
                .filter((item): item is Product => item !== null)
            )
          );
          return { success: true, data: seededMapped };
        }
      }
    }

    return { success: true, data: mapped };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro desconhecido ao carregar artigos.',
    };
  }
}

export async function upsertProductInSupabase(product: Product): Promise<SyncResult<Product>> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase não configurado.' };
  }

  let useCamelCase = detectedCamelCaseSchema;
  let payload: Record<string, unknown> = mapProductToRow(product, useCamelCase);

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from('products')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (!error) {
      const normalized = mapRowToProduct((data as Record<string, unknown>) || payload) || product;
      return { success: true, data: normalized };
    }

    const missingCol = extractMissingColumnName(error.message || '');
    if (missingCol) {
      if ((missingCol === 'place_slug' || missingCol === 'seller_id') && !useCamelCase) {
        useCamelCase = true;
        detectedCamelCaseSchema = true;
        payload = mapProductToRow(product, true);
        continue;
      }
      if (OPTIONAL_PRODUCT_COLUMNS.has(missingCol) && missingCol in payload) {
        const nextPayload = { ...payload };
        delete nextPayload[missingCol];
        payload = nextPayload;
        continue;
      }
    }

    return { success: false, error: error.message };
  }

  return { success: false, error: 'Não foi possível compatibilizar as colunas do produto no Supabase.' };
}

export async function deleteProductInSupabase(productId: string): Promise<SyncResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase não configurado.' };
  }

  try {
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro ao remover artigo no Supabase.',
    };
  }
}

export async function updateProductStockInSupabase(
  productId: string,
  nextStock: number
): Promise<SyncResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase não configurado.' };
  }

  try {
    const { error } = await supabase
      .from('products')
      .update({ stock: Math.max(0, nextStock) })
      .eq('id', productId);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro ao atualizar stock no Supabase.',
    };
  }
}

export function subscribeToProductsRealtime(callbacks: {
  onUpsert: (product: Product) => void;
  onDelete: (productId: string) => void;
}): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => undefined;
  }

  const channel = supabase
    .channel('jamaicaplace-products-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products' },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const deletedId = (payload.old as Record<string, unknown> | null)?.id;
          if (typeof deletedId === 'string' && deletedId) {
            callbacks.onDelete(deletedId);
          }
          return;
        }
        const mapped = mapRowToProduct(payload.new as Record<string, unknown>);
        if (mapped) {
          callbacks.onUpsert(mapped);
        }
      }
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
}

function mapRowToPlace(row: Record<string, unknown> | null | undefined): PlaceOfMarketInfo | null {
  if (!row || typeof row !== 'object') return null;
  const slug = typeof row.slug === 'string' ? row.slug : '';
  const name = typeof row.name === 'string' ? row.name : '';
  if (!slug || !name) return null;

  const rawCategories = row.category_list ?? row.categoryList;
  const categoryList = Array.isArray(rawCategories)
    ? rawCategories.filter((v): v is string => typeof v === 'string')
    : ['Destaques', 'Outros'];

  return {
    slug,
    name,
    tagline: typeof row.tagline === 'string' ? row.tagline : '',
    sellTagline:
      (typeof row.sell_tagline === 'string' && row.sell_tagline) ||
      (typeof row.sellTagline === 'string' && row.sellTagline) ||
      `Vender em ${name}`,
    description: typeof row.description === 'string' ? row.description : '',
    bannerImage:
      (typeof row.banner_image === 'string' && row.banner_image) ||
      (typeof row.bannerImage === 'string' && row.bannerImage) ||
      '/src/assets/images/jam_hero_market_1796720486008.jpg',
    accentColor:
      (typeof row.accent_color === 'string' && row.accent_color) ||
      (typeof row.accentColor === 'string' && row.accentColor) ||
      '#FF7900',
    categoryList,
    active: typeof row.active === 'boolean' ? row.active : true,
    order: Number(row.order) || 1,
  };
}

export async function fetchPlacesFromSupabase(): Promise<SyncResult<PlaceOfMarketInfo[]>> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase não configurado.' };
  }

  try {
    const { data, error } = await supabase.from('places').select('*');
    if (error) {
      return { success: false, error: error.message };
    }

    const mapped = (data || [])
      .map((row) => mapRowToPlace(row as Record<string, unknown>))
      .filter((item): item is PlaceOfMarketInfo => item !== null)
      .sort((a, b) => a.order - b.order);

    if (mapped.length === 0) {
      const seedRows = PLACES_OF_MARKET.map((pl) => ({
        slug: pl.slug,
        name: pl.name,
        tagline: pl.tagline,
        sell_tagline: pl.sellTagline,
        description: pl.description,
        banner_image: pl.bannerImage,
        accent_color: pl.accentColor,
        category_list: pl.categoryList,
        active: pl.active,
        order: pl.order,
      }));
      await supabase.from('places').upsert(seedRows, { onConflict: 'slug', ignoreDuplicates: true });
      return { success: true, data: PLACES_OF_MARKET };
    }

    return { success: true, data: mapped };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro ao carregar Places.',
    };
  }
}

export async function upsertPlaceInSupabase(place: PlaceOfMarketInfo): Promise<SyncResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase não configurado.' };
  }

  try {
    const { error } = await supabase.from('places').upsert(
      {
        slug: place.slug,
        name: place.name,
        tagline: place.tagline,
        sell_tagline: place.sellTagline,
        description: place.description,
        banner_image: place.bannerImage,
        accent_color: place.accentColor,
        category_list: place.categoryList,
        active: place.active,
        order: place.order,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'slug' }
    );
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro ao guardar Place.',
    };
  }
}
