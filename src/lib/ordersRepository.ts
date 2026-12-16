import { supabase, isSupabaseConfigured } from './supabase';
import { CartItem, Order, OrderItem, SubOrder } from '../types';
import type { SyncResult } from './productsRepository';
function mapStatus(status:string):SubOrder['status']{const map:Record<string,SubOrder['status']>={confirmed:'pago',processing:'em-preparacao',shipped:'enviado',delivered:'entregue',cancelled:'cancelado'};return map[status]||'aguardando-pagamento';}
export async function createDemoOrderInSupabase(cart:CartItem[],location:string,note:string):Promise<SyncResult<Order>>{
 if(!isSupabaseConfigured||!supabase)return {success:false,error:'Supabase não configurado.'};
 if(!cart.length)return {success:false,error:'O carrinho está vazio.'};
 const {data:auth}=await supabase.auth.getUser();const user=auth.user;if(!user)return {success:false,error:'Inicia sessão para concluir a encomenda.'};
 const {error:cartError}=await supabase.from('cart_items').upsert(cart.map(i=>({user_id:user.id,product_id:i.product.id,quantity:i.quantity})),{onConflict:'user_id,product_id'});
 if(cartError)return {success:false,error:cartError.message};
 const {data,error}=await supabase.rpc('create_demo_order',{p_delivery_location:location,p_buyer_note:note||''});
 if(error||!data)return {success:false,error:error?.message||'Não foi possível registar a encomenda.'};
 const row=data as any,groups=new Map<string,{name:string;items:OrderItem[];subtotal:number}>();
 for(const i of cart){const sid=i.product.sellerId,g=groups.get(sid)||{name:i.product.sellerName,items:[],subtotal:0};const item:OrderItem={productId:i.product.id,title:i.product.title,price:i.product.price,quantity:i.quantity,image:i.product.images[0]||'',sellerId:sid,sellerName:i.product.sellerName};g.items.push(item);g.subtotal+=item.price*item.quantity;groups.set(sid,g);}
 const subOrders:SubOrder[]=Array.from(groups.entries()).map(([sellerId,g])=>({sellerId,sellerName:g.name,items:g.items,subtotal:g.subtotal,deliveryFee:2500,status:'aguardando-pagamento'}));
 return {success:true,data:{id:String(row.id),userId:user.id,customerName:String(user.user_metadata?.full_name||user.email||'Cliente'),email:user.email||'',phone:String(user.user_metadata?.phone||''),address:{street:location,city:'',province:'',notes:note||undefined},subOrders,totalAmount:Number(row.total_aoa)||subOrders.reduce((s,x)=>s+x.subtotal+x.deliveryFee,0),paymentMethod:'sandbox-card',paymentStatus:'sandbox-teste',createdAt:String(row.created_at)}};
}
export async function fetchOrdersFromSupabase():Promise<SyncResult<Order[]>>{
 if(!isSupabaseConfigured||!supabase)return {success:false,error:'Supabase não configurado.'};
 const {data:auth}=await supabase.auth.getUser();if(!auth.user)return {success:true,data:[]};
 const {data:rows,error}=await supabase.from('orders').select('*').order('created_at',{ascending:false});if(error)return {success:false,error:error.message};if(!rows?.length)return {success:true,data:[]};
 const ids=rows.map(r=>String(r.id));const itemsResult=await supabase.from('order_items').select('*').in('order_id',ids);if(itemsResult.error)return {success:false,error:itemsResult.error.message};
 const sellerIds=[...new Set((itemsResult.data||[]).map(i=>String(i.seller_id)))];const sellerResult=sellerIds.length?await supabase.from('seller_profiles').select('user_id,store_name').in('user_id',sellerIds):{data:[] as any[],error:null};
 const names=new Map((sellerResult.data||[]).map(s=>[s.user_id,s.store_name]));
 const orders:Order[]=(rows as any[]).map(row=>{
  const related=(itemsResult.data||[]).filter(i=>String(i.order_id)===String(row.id)),groups=new Map<string,{items:OrderItem[];status:SubOrder['status']}>();
  for(const i of related){const sid=String(i.seller_id),name=names.get(sid)||'Vendedor',group=groups.get(sid)||{items:[],status:mapStatus(String(i.seller_status||row.status))};group.items.push({productId:String(i.product_id),title:String(i.product_title),price:Number(i.unit_price_aoa)||0,quantity:Number(i.quantity)||1,image:'',sellerId:sid,sellerName:name});group.status=mapStatus(String(i.seller_status||row.status));groups.set(sid,group);}
  const subOrders:SubOrder[]=Array.from(groups.entries()).map(([sellerId,group])=>({sellerId,sellerName:names.get(sellerId)||'Vendedor',items:group.items,subtotal:group.items.reduce((s,i)=>s+i.price*i.quantity,0),deliveryFee:2500,status:group.status}));
  return {id:String(row.id),userId:String(row.buyer_id),customerName:String(auth.user?.user_metadata?.full_name||auth.user?.email||'Cliente'),email:auth.user?.email||'',phone:String(auth.user?.user_metadata?.phone||''),address:{street:String(row.delivery_location||''),city:'',province:'',notes:String(row.buyer_note||'')},subOrders,totalAmount:Number(row.total_aoa)||0,paymentMethod:'sandbox-card',paymentStatus:row.status==='cancelled'?'falhou':'sandbox-teste',createdAt:String(row.created_at)};
 });
 return {success:true,data:orders};
}