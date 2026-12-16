import { supabase, isSupabaseConfigured } from './supabase';
import { Auction, AuctionStatus } from '../types';
import type { SyncResult } from './productsRepository';
function fromDb(status:string):AuctionStatus {
  const map:Record<string,AuctionStatus>={scheduled:'SCHEDULED',active:'ACTIVE',suspended:'SUSPENDED',ended:'ENDED',ended_no_winner:'ENDED_NO_WINNER',payment_pending:'PAYMENT_PENDING',payment_expired:'PAYMENT_EXPIRED',completed:'COMPLETED',cancelled:'CANCELLED'};
  return map[status]||'DRAFT';
}
export async function fetchAuctionsFromSupabase():Promise<SyncResult<Auction[]>> {
  if(!isSupabaseConfigured||!supabase) return {success:false,error:'Supabase não configurado.'};
  const {data,error}=await supabase.from('auctions').select('*').order('created_at',{ascending:false});
  if(error) return {success:false,error:error.message};
  const rows=(data||[]) as any[]; if(!rows.length)return {success:true,data:[]};
  const ids=rows.map(r=>String(r.id));
  const bidsResult=await supabase.from('bids').select('id,auction_id,bidder_id,bidder_display_name,amount_aoa,created_at').in('auction_id',ids).order('created_at',{ascending:false});
  if(bidsResult.error)return {success:false,error:bidsResult.error.message};
  const grouped=new Map<string,any[]>();
  for(const b of bidsResult.data||[]){const key=String(b.auction_id);grouped.set(key,[...(grouped.get(key)||[]),{id:String(b.id),auctionId:key,userId:String(b.bidder_id),userName:String(b.bidder_display_name||'Utilizador'),amount:Number(b.amount_aoa)||0,timestamp:String(b.created_at)}]);}
  return {success:true,data:rows.map(r=>{
    const bids=grouped.get(String(r.id))||[],winner=bids.find(b=>b.userId===String(r.winner_id||''));
    return {id:String(r.id),title:String(r.title||''),description:String(r.description||''),category:String(r.category||'Outras'),placeSlug:String(r.place_slug||'market-finds'),images:r.image_url?[String(r.image_url)]:['/src/assets/images/jam_hero_market_1796720486008.jpg'],startingPrice:Number(r.starting_price_aoa)||0,currentBid:Number(r.current_bid_aoa)||Number(r.starting_price_aoa)||0,minIncrement:Number(r.min_increment_aoa)||1,reservePrice:r.reserve_price_aoa==null?undefined:Number(r.reserve_price_aoa),startTime:String(r.start_time),endTime:String(r.end_time),createdAt:String(r.created_at),status:fromDb(String(r.status)),bidsCount:bids.length,winnerId:typeof r.winner_id==='string'?r.winner_id:undefined,winnerName:winner?.userName,paymentDeadlineHours:Number(r.payment_deadline_hours)||48,paymentDeadlineTimestamp:typeof r.payment_deadline_at==='string'?r.payment_deadline_at:undefined,bids};
  })};
}
export async function createAuctionInSupabase(data:Omit<Auction,'id'|'currentBid'|'bidsCount'|'createdAt'|'bids'>):Promise<SyncResult<Auction>>{
  if(!isSupabaseConfigured||!supabase)return {success:false,error:'Supabase não configurado.'};
  const {data:auth}=await supabase.auth.getUser();if(!auth.user)return {success:false,error:'Inicia sessão como administrador.'};
  const {data:row,error}=await supabase.from('auctions').insert({title:data.title.trim(),description:data.description||'',category:data.category,place_slug:data.placeSlug,starting_price_aoa:data.startingPrice,current_bid_aoa:data.startingPrice,min_increment_aoa:data.minIncrement,reserve_price_aoa:data.reservePrice??null,start_time:data.startTime,end_time:data.endTime,payment_deadline_hours:Math.max(1,data.paymentDeadlineHours||48),image_url:data.images?.[0]||null,status:data.status.toLowerCase(),created_by:auth.user.id}).select('*').single();
  if(error||!row)return {success:false,error:error?.message||'Não foi possível criar a licitação.'};
  const refresh=await fetchAuctionsFromSupabase();const created=refresh.data?.find(a=>a.id===row.id);
  return created?{success:true,data:created}:{success:true,data:{id:String(row.id),...data,currentBid:data.startingPrice,bidsCount:0,createdAt:String(row.created_at),bids:[]}};
}
export async function placeBidInSupabase(id:string,amount:number):Promise<SyncResult>{
  if(!isSupabaseConfigured||!supabase)return {success:false,error:'Supabase não configurado.'};
  const {error}=await supabase.rpc('place_bid',{p_auction_id:id,p_amount_aoa:amount});
  return error?{success:false,error:error.message}:{success:true};
}
export async function updateAuctionStatusInSupabase(id:string,status:AuctionStatus):Promise<SyncResult>{
  if(!isSupabaseConfigured||!supabase)return {success:false,error:'Supabase não configurado.'};
  const {error}=await supabase.from('auctions').update({status:status.toLowerCase()}).eq('id',id);
  return error?{success:false,error:error.message}:{success:true};
}
export async function confirmAuctionDemoPaymentInSupabase(id:string):Promise<SyncResult>{
  if(!isSupabaseConfigured||!supabase)return {success:false,error:'Supabase não configurado.'};
  const {data,error}=await supabase.rpc('confirm_auction_demo_payment',{p_auction_id:id});
  if(error)return {success:false,error:error.message};
  return data?{success:true}:{success:false,error:'A liquidação só pode ser confirmada pelo vencedor dentro do prazo.'};
}