import { ChatConversation, ChatMessage, Product, UserProfile } from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

export interface ChatSyncResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

function rowToChatMessage(row: any): ChatMessage | null {
  if (!row?.id || !row?.conversation_id || !row?.sender_id) return null;
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    senderId: String(row.sender_id),
    senderName: String(row.sender_name || 'Utilizador'),
    text: String(row.body || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function rowToConversation(row: any): ChatConversation | null {
  if (!row?.id || !row?.product_id || !row?.buyer_id || !row?.seller_id) return null;
  const messages = Array.isArray(row.marketplace_messages)
    ? row.marketplace_messages.map(rowToChatMessage).filter(Boolean) as ChatMessage[]
    : [];

  return {
    id: String(row.id),
    productId: String(row.product_id),
    productTitle: String(row.product_title || 'Anúncio'),
    productPrice: Number(row.product_price_aoa) || 0,
    productImage: String(row.product_image || ''),
    buyerId: String(row.buyer_id),
    buyerName: String(row.buyer_name || 'Comprador'),
    sellerId: String(row.seller_id),
    sellerName: String(row.seller_name || 'Vendedor'),
    lastMessageText: String(row.last_message_text || ''),
    lastMessageAt: String(row.last_message_at || row.created_at || new Date().toISOString()),
    unreadForBuyer: Number(row.unread_for_buyer) || 0,
    unreadForSeller: Number(row.unread_for_seller) || 0,
    messages: messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
  };
}

const CONVERSATION_SELECT = 'id,product_id,buyer_id,seller_id,product_title,product_price_aoa,product_image,buyer_name,seller_name,last_message_text,last_message_at,unread_for_buyer,unread_for_seller,created_at,marketplace_messages(id,conversation_id,sender_id,sender_name,body,created_at)';

export async function fetchMarketplaceConversations(): Promise<ChatSyncResult<ChatConversation[]>> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: 'Supabase não está configurado.' };
  const { data, error } = await supabase
    .from('marketplace_conversations')
    .select(CONVERSATION_SELECT)
    .order('last_message_at', { ascending: false });

  if (error) return { success: false, error: error.message };
  const conversations = (data || []).map(rowToConversation).filter(Boolean) as ChatConversation[];
  return { success: true, data: conversations };
}

export async function createMarketplaceConversation(
  product: Product,
  buyer: UserProfile
): Promise<ChatSyncResult<ChatConversation>> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: 'Supabase não está configurado.' };
  if (!buyer.isAuthenticated || !buyer.id || buyer.id === product.sellerId) {
    return { success: false, error: 'Não podes iniciar uma conversa com a tua própria loja.' };
  }

  const payload = {
    product_id: product.id,
    buyer_id: buyer.id,
    seller_id: product.sellerId,
    product_title: product.title,
    product_price_aoa: product.price,
    product_image: product.images?.[0] || '',
    buyer_name: buyer.name,
    seller_name: product.sellerName,
  };

  const { data, error } = await supabase
    .from('marketplace_conversations')
    .insert(payload)
    .select('*')
    .maybeSingle();

  if (!error && data) {
    const conversation = rowToConversation({ ...data, marketplace_messages: [] });
    return conversation ? { success: true, data: conversation } : { success: false, error: 'A conversa foi criada, mas não pôde ser carregada.' };
  }

  if (error?.code === '23505') {
    const { data: existing, error: fetchError } = await supabase
      .from('marketplace_conversations')
      .select(CONVERSATION_SELECT)
      .eq('product_id', product.id)
      .eq('buyer_id', buyer.id)
      .maybeSingle();

    if (fetchError) return { success: false, error: fetchError.message };
    const conversation = existing ? rowToConversation(existing) : null;
    return conversation
      ? { success: true, data: conversation }
      : { success: false, error: 'Não foi possível recuperar a conversa existente.' };
  }

  return { success: false, error: error?.message || 'Não foi possível iniciar a conversa.' };
}

export async function sendMarketplaceMessage(
  conversationId: string,
  actor: UserProfile,
  rawText: string
): Promise<ChatSyncResult<ChatMessage>> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: 'Supabase não está configurado.' };
  const body = rawText.trim();
  if (!body || body.length > 600) return { success: false, error: 'A mensagem deve ter entre 1 e 600 caracteres.' };

  const { data, error } = await supabase
    .from('marketplace_messages')
    .insert({
      conversation_id: conversationId,
      sender_id: actor.id,
      sender_name: actor.storeName || actor.name,
      body,
    })
    .select('id,conversation_id,sender_id,sender_name,body,created_at')
    .single();

  if (error) return { success: false, error: error.message };
  const message = rowToChatMessage(data);
  return message ? { success: true, data: message } : { success: false, error: 'A mensagem foi enviada, mas não pôde ser carregada.' };
}

export async function markMarketplaceConversationRead(
  conversationId: string,
  actor: UserProfile,
  conversation: ChatConversation
): Promise<ChatSyncResult> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: 'Supabase não está configurado.' };
  const isBuyer = conversation.buyerId === actor.id;
  const isSeller = conversation.sellerId === actor.id;
  if (!isBuyer && !isSeller) return { success: false, error: 'Não tens acesso a esta conversa.' };

  const update = isBuyer ? { unread_for_buyer: 0 } : { unread_for_seller: 0 };
  const { error } = await supabase
    .from('marketplace_conversations')
    .update(update)
    .eq('id', conversationId);

  return error ? { success: false, error: error.message } : { success: true };
}

export async function deleteMarketplaceConversation(conversationId: string): Promise<ChatSyncResult> {
  if (!isSupabaseConfigured || !supabase) return { success: false, error: 'Supabase não está configurado.' };
  const { error } = await supabase.from('marketplace_conversations').delete().eq('id', conversationId);
  return error ? { success: false, error: error.message } : { success: true };
}

export function subscribeToMarketplaceChat(onChange: () => void) {
  if (!isSupabaseConfigured || !supabase) return () => undefined;
  const channel = supabase
    .channel('marketplace-chat-' + Date.now().toString())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'marketplace_conversations' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'marketplace_messages' }, onChange)
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
