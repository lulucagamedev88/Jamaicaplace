import { supabase, isSupabaseConfigured } from './supabase';
import { PlaceOfMarketInfo, Product, ProductCondition, ProductModerationStatus } from '../types';
import { PLACES_OF_MARKET } from '../data/seedData';

export interface SyncResult<T = void> { success: boolean; data?: T; error?: string; }

const VALID_CONDITIONS = new Set<ProductCondition>(['novo', 'como-novo', 'bom-estado']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isProductPubliclyVisible(p: Product): boolean {
  return p.active !== false && !['rejected', 'archived', 'pending'].includes(p.status || '');
}
export function sortProductsByNewest(items: Product[]): Product[] {
  return [...items].sort((a,b) => new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
}
export function deduplicateProducts(items: Product[]): Product[] {
  const seen = new Set<string>();
  return items.filter(p => Boolean(p?.id) && !seen.has(p.id) && Boolean(seen.add(p.id)));
}
export function upsertProductInList(list: Product[], product: Product): Product[] {
  return deduplicateProducts([product, ...list.filter(p => p.id !== product.id)]);
}
function rowToProduct(row: any, images: string[] = [], sellerName?: string): Product | null {
  if (!row?.id || !row?.title || !row?.place_slug) return null;
  const condition = VALID_CONDITIONS.has(row.condition) ? row.condition as ProductCondition : 'novo';
  const status: ProductModerationStatus = row.status === 'draft' ? 'pending'
    : row.status === 'paused' || row.status === 'sold' ? 'archived' : 'published';
  return {
    id: String(row.id), title: String(row.title), description: String(row.description || ''),
    price: Number(row.price_aoa) || 0,
    originalPrice: row.original_price_aoa == null ? undefined : Number(row.original_price_aoa),
    category: String(row.category || 'Geral'), placeSlug: String(row.place_slug),
    condition, images: images.length ? images : row.image_url ? [String(row.image_url)] : [],
    stock: Math.max(0, Number(row.stock) || 0), sellerId: String(row.seller_id || ''),
    sellerName: sellerName || 'Vendedor Jamaicaplace', isOfficial: false,
    location: String(row.location || 'Luanda'),
    deliveryMethod: row.delivery_method === 'seller-managed' ? 'seller-managed' : 'jamaicaplace',
    createdAt: String(row.created_at || new Date().toISOString()), status,
    active: row.status === 'active',
  };
}
export async function fetchProductsFromSupabase(): Promise<SyncResult<Product[]>> {
  if (!isSupabaseConfigured || !supabase) return {success:false,error:'Supabase não configurado.'};
  try {
    const {data,error}=await supabase.from('products').select('*').eq('status','active').order('created_at',{ascending:false});
    if(error) return {success:false,error:error.message};
    const rows=(data||[]) as any[];
    if(!rows.length) return {success:true,data:[]};
    const ids=rows.map(r=>String(r.id));
    const sellerIds=[...new Set(rows.map(r=>String(r.seller_id)).filter(Boolean))];
    const [images,sellers]=await Promise.all([
      supabase.from('product_images').select('product_id,storage_path,sort_order').in('product_id',ids).order('sort_order'),
      sellerIds.length ? supabase.from('seller_profiles').select('user_id,store_name,is_active').in('user_id',sellerIds) : Promise.resolve({data:[],error:null})
    ]);
    const imageMap=new Map<string,string[]>();
    for(const item of (images.data||[]) as any[]) {
      const url=supabase.storage.from('product-images').getPublicUrl(item.storage_path).data.publicUrl;
      imageMap.set(item.product_id,[...(imageMap.get(item.product_id)||[]),url]);
    }
    const sellerMap=new Map<string,string>();
    for(const seller of (sellers.data||[]) as any[]) if(seller.is_active) sellerMap.set(seller.user_id,seller.store_name);
    return {success:true,data:sortProductsByNewest(deduplicateProducts(rows.map(r=>rowToProduct(r,imageMap.get(String(r.id))||[],sellerMap.get(String(r.seller_id)))).filter((p):p is Product=>Boolean(p))))};
  } catch(e) { return {success:false,error:e instanceof Error?e.message:'Erro ao carregar produtos.'}; }
}
async function uploadImage(source:string,userId:string,productId:string,index:number):Promise<{path:string,url:string}|null>{
  if(!supabase) return null;
  try {
    const response=await fetch(source); if(!response.ok) return null;
    const blob=await response.blob();
    if(!blob.type.startsWith('image/')||blob.size>3*1024*1024) return null;
    const ext=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg';
    const path=userId+'/'+productId+'/'+crypto.randomUUID()+'-'+index+'.'+ext;
    const {error}=await supabase.storage.from('product-images').upload(path,blob,{contentType:blob.type,upsert:false,cacheControl:'31536000'});
    if(error) throw error;
    return {path,url:supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl};
  } catch(e) { console.warn('[Jamaicaplace] Upload da fotografia falhou:',e); return null; }
}
export async function upsertProductInSupabase(product:Product):Promise<SyncResult<Product>>{
  if(!isSupabaseConfigured||!supabase) return {success:false,error:'Supabase não configurado.'};
  try {
    const {data:auth,error:authError}=await supabase.auth.getUser();
    if(authError||!auth.user) return {success:false,error:'Inicia sessão para publicar produtos.'};
    const [{data:seller,error:sellerError},{data:profile,error:profileError}]=await Promise.all([
      supabase.from('seller_profiles').select('store_name,location,is_active').eq('user_id',auth.user.id).maybeSingle(),
      supabase.from('profiles').select('role').eq('id',auth.user.id).single(),
    ]);
    if(profileError) return {success:false,error:profileError.message};
    const isAdmin = profile?.role === 'admin';
    if(sellerError||!seller?.is_active) return {success:false,error:isAdmin?'A conta ADM ainda não tem o perfil interno de vendas configurado.':'Ativa primeiro a tua loja de vendedor.'};
    const payload={
      seller_id:auth.user.id,place_slug:product.placeSlug,title:product.title.trim(),description:product.description||'',
      price_aoa:Number(product.price),original_price_aoa:product.originalPrice??null,category:product.category||'Geral',
      condition:product.condition,stock:Math.max(0,Math.floor(product.stock)),location:product.location||'Luanda',
      delivery_method:product.deliveryMethod,status:product.status==='pending'?'draft':product.status==='archived'?'paused':'active'
    };
    const existing=UUID.test(product.id);
    const write=existing
      ? await supabase.from('products').update(payload).eq('id',product.id).eq('seller_id',auth.user.id).select('*').single()
      : await supabase.from('products').insert(payload).select('*').single();
    if(write.error||!write.data) return {success:false,error:write.error?.message||'Não foi possível guardar o produto.'};
    const row=write.data as any, productId=String(row.id);
    const sources=(product.images||[]).filter(src=>src&&(src.startsWith('data:')||src.startsWith('/')));
    const uploads=[];
    for(let i=0;i<sources.length;i++){const result=await uploadImage(sources[i],auth.user.id,productId,i);if(result)uploads.push(result);}
    if(sources.length&&!uploads.length) return {success:false,error:'Não foi possível carregar a fotografia. Verifica o formato e o limite de 3 MB.'};
    if(uploads.length){
      const {data:old}=await supabase.from('product_images').select('storage_path').eq('product_id',productId);
      const oldPaths=(old||[]).map(x=>String(x.storage_path));
      if(oldPaths.length) await supabase.storage.from('product-images').remove(oldPaths);
      await supabase.from('product_images').delete().eq('product_id',productId);
      const {error:imageError}=await supabase.from('product_images').insert(uploads.map((x,i)=>({product_id:productId,seller_id:auth.user.id,storage_path:x.path,sort_order:i})));
      if(imageError){await supabase.storage.from('product-images').remove(uploads.map(x=>x.path));return {success:false,error:'Falha ao associar fotografias: '+imageError.message};}
      await supabase.from('products').update({image_url:uploads[0].url}).eq('id',productId);
    } else if(product.images?.[0]?.startsWith('http')) await supabase.from('products').update({image_url:product.images[0]}).eq('id',productId);
    const mapped=rowToProduct({...row,image_url:uploads[0]?.url||product.images?.[0]||row.image_url},uploads.map(x=>x.url),seller.store_name);
    return mapped?{success:true,data:mapped}:{success:false,error:'Resposta inválida do servidor.'};
  } catch(e){return {success:false,error:e instanceof Error?e.message:'Erro ao guardar produto.'};}
}
export async function deleteProductInSupabase(id:string):Promise<SyncResult>{
  if(!isSupabaseConfigured||!supabase) return {success:false,error:'Supabase não configurado.'};
  const {data:images}=await supabase.from('product_images').select('storage_path').eq('product_id',id);
  const paths=(images||[]).map(x=>String(x.storage_path));
  if(paths.length) await supabase.storage.from('product-images').remove(paths);
  const {error}=await supabase.from('products').delete().eq('id',id);
  return error?{success:false,error:error.message}:{success:true};
}
export async function updateProductStockInSupabase(id:string,stock:number):Promise<SyncResult>{
  if(!isSupabaseConfigured||!supabase) return {success:false,error:'Supabase não configurado.'};
  const {error}=await supabase.from('products').update({stock:Math.max(0,stock)}).eq('id',id);
  return error?{success:false,error:error.message}:{success:true};
}
export function subscribeToProductsRealtime(callbacks:{onUpsert:(p:Product)=>void;onDelete:(id:string)=>void}):()=>void{
  const client=supabase;
  if(!isSupabaseConfigured||!client) return ()=>undefined;
  const channel=client.channel('jamaicaplace-products-sync').on('postgres_changes',{event:'*',schema:'public',table:'products'},payload=>{
    if(payload.eventType==='DELETE'){const id=(payload.old as any)?.id;if(typeof id==='string')callbacks.onDelete(id);return;}
    const product=rowToProduct(payload.new as any);if(product)callbacks.onUpsert(product);
  }).subscribe();
  return ()=>{void client.removeChannel(channel);};
}
function mapPlace(row:any):PlaceOfMarketInfo|null{
  const seed=PLACES_OF_MARKET.find(p=>p.slug===row.slug);
  if(!row.slug||!row.name) return null;
  return {...(seed||{slug:row.slug,tagline:'',sellTagline:'Vender em '+row.name,bannerImage:'/src/assets/images/jam_hero_market_1796720486008.jpg',accentColor:'#FF7900',categoryList:['Destaques','Outros']}),slug:row.slug,name:row.name,description:row.description||seed?.description||'',active:Boolean(row.active),order:Number(row.sort_order)||0} as PlaceOfMarketInfo;
}
export async function fetchPlacesFromSupabase():Promise<SyncResult<PlaceOfMarketInfo[]>>{
  if(!isSupabaseConfigured||!supabase) return {success:false,error:'Supabase não configurado.'};
  const {data,error}=await supabase.from('places').select('*').eq('active',true).order('sort_order');
  if(error) return {success:false,error:error.message};
  return {success:true,data:(data||[]).map(mapPlace).filter((p):p is PlaceOfMarketInfo=>Boolean(p))};
}
export async function upsertPlaceInSupabase(place:PlaceOfMarketInfo):Promise<SyncResult>{
  if(!isSupabaseConfigured||!supabase) return {success:false,error:'Supabase não configurado.'};
  const {error}=await supabase.from('places').upsert({slug:place.slug,name:place.name,description:place.description||'',active:place.active,sort_order:place.order},{onConflict:'slug'});
  return error?{success:false,error:error.message}:{success:true};
}
