import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  AlertTriangle,
  LoaderCircle,
  MessageSquare,
  RefreshCw,
  Store,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  deleteMarketplaceConversation,
  fetchMarketplaceConversations,
  subscribeToMarketplaceChat,
} from '../lib/marketplaceChatRepository';
import { ChatConversation } from '../types';

interface SellerRow {
  user_id: string;
  store_name: string;
  location: string;
  is_active: boolean;
  created_at: string;
  display_name?: string;
  phone?: string;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('pt-AO', { dateStyle: 'short', timeStyle: 'short' });
}

export const AdminMarketplaceModerationView: React.FC = () => {
  const { currentUser, showToast } = useApp();
  const isOwner = Boolean(currentUser.isPlatformOwner);
  const canViewMarketplace = isOwner || Boolean(currentUser.adminPermissions?.includes('marketplace.view') || currentUser.adminPermissions?.includes('marketplace.manage'));
  const canManageMarketplace = isOwner || Boolean(currentUser.adminPermissions?.includes('marketplace.manage'));
  const canViewSellers = isOwner || Boolean(currentUser.adminPermissions?.includes('sellers.view') || currentUser.adminPermissions?.includes('sellers.manage'));
  const canManageSellers = isOwner || Boolean(currentUser.adminPermissions?.includes('sellers.manage'));

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [sellers, setSellers] = useState<SellerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  const load = useCallback(async (showSpinner = false) => {
    if (!supabase || !canViewMarketplace) {
      setLoading(false);
      return;
    }
    if (showSpinner) setRefreshing(true);
    const result = await fetchMarketplaceConversations();
    if (result.success && result.data) {
      setConversations(result.data);
    } else if (result.error) {
      showToast('Não foi possível carregar as conversas: ' + result.error);
    }

    if (canViewSellers) {
      const { data: sellerRows, error: sellerError } = await supabase
        .from('seller_profiles')
        .select('user_id,store_name,location,is_active,created_at')
        .order('created_at', { ascending: false });
      if (sellerError) {
        showToast('Não foi possível carregar os vendedores: ' + sellerError.message);
      } else {
        const rows = (sellerRows || []) as SellerRow[];
        const ids = rows.map((row) => row.user_id);
        let profilesById: Record<string, { display_name: string; phone: string | null }> = {};
        if (ids.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id,display_name,phone')
            .in('id', ids);
          profilesById = Object.fromEntries((profiles || []).map((profile) => [
            profile.id,
            { display_name: profile.display_name, phone: profile.phone },
          ]));
        }
        setSellers(rows.map((row) => ({
          ...row,
          display_name: profilesById[row.user_id]?.display_name || 'Vendedor',
          phone: profilesById[row.user_id]?.phone || undefined,
        })));
      }
    }
    setLoading(false);
    setRefreshing(false);
  }, [canViewMarketplace, canViewSellers, showToast]);

  useEffect(() => {
    void load();
    const unsubscribe = subscribeToMarketplaceChat(() => { void load(); });
    return unsubscribe;
  }, [load]);

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) =>
      [
        conversation.productTitle,
        conversation.buyerName,
        conversation.sellerName,
        conversation.lastMessageText,
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [conversations, search]);

  const selectedConversation = conversations.find((item) => item.id === selectedConversationId) || null;

  const handleDeleteConversation = async (conversation: ChatConversation) => {
    if (!canManageMarketplace || deletingId) return;
    const confirmed = window.confirm(
      'Eliminar a conversa entre ' + conversation.buyerName + ' e ' + conversation.sellerName +
      '? Todas as mensagens desta conversa também serão eliminadas.'
    );
    if (!confirmed) return;

    setDeletingId(conversation.id);
    const result = await deleteMarketplaceConversation(conversation.id);
    setDeletingId(null);
    if (!result.success) {
      showToast('Não foi possível eliminar a conversa: ' + (result.error || 'erro desconhecido'));
      return;
    }
    setConversations((previous) => previous.filter((item) => item.id !== conversation.id));
    setSelectedConversationId((previous) => previous === conversation.id ? null : previous);
    showToast('Conversa removida da plataforma.');
  };

  const handleToggleSeller = async (seller: SellerRow) => {
    if (!supabase || !canManageSellers) return;
    const nextActive = !seller.is_active;
    const { error } = await supabase
      .from('seller_profiles')
      .update({ is_active: nextActive, updated_at: new Date().toISOString() })
      .eq('user_id', seller.user_id);
    if (error) {
      showToast('Não foi possível atualizar o vendedor: ' + error.message);
      return;
    }
    setSellers((previous) => previous.map((item) =>
      item.user_id === seller.user_id ? { ...item, is_active: nextActive } : item
    ));
    showToast(nextActive ? 'Loja reactivada.' : 'Loja suspensa.');
  };

  if (!canViewMarketplace) {
    return (
      <div className="rounded-2xl border border-theme bg-surface p-6 text-sm text-secondary">
        Não tens autorização para consultar a moderação de Compra e Venda.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-sans text-xl font-extrabold text-primary">Moderação de Compra e Venda</h2>
          <p className="text-xs text-secondary mt-1">Monitorização central das conversas e das contas de vendedor. Compradores e vendedores só consultam as suas próprias conversas.</p>
        </div>
        <button type="button" onClick={() => void load(true)} disabled={refreshing} className="h-10 px-3 rounded-xl border border-theme bg-surface-secondary text-xs font-bold inline-flex items-center gap-2">
          {refreshing ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-theme bg-surface p-4">
          <p className="text-xs text-secondary">Conversas monitorizadas</p>
          <p className="mt-1 text-2xl font-extrabold text-primary tabular-nums">{conversations.length}</p>
        </div>
        <div className="rounded-2xl border border-theme bg-surface p-4">
          <p className="text-xs text-secondary">Vendedores registados</p>
          <p className="mt-1 text-2xl font-extrabold text-primary tabular-nums">{sellers.length}</p>
        </div>
        <div className="rounded-2xl border border-theme bg-surface p-4">
          <p className="text-xs text-secondary">Lojas suspensas</p>
          <p className="mt-1 text-2xl font-extrabold text-primary tabular-nums">{sellers.filter((seller) => !seller.is_active).length}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-theme bg-surface overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-theme flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div>
            <h3 className="font-bold text-primary inline-flex items-center gap-2"><MessageSquare className="w-4 h-4 text-[#FF7900]" />Conversas entre clientes e vendedores</h3>
            <p className="text-xs text-secondary mt-1">O ADM acompanha as mensagens, mas não participa nas conversas.</p>
          </div>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar anúncio, cliente ou vendedor" className="h-10 w-full sm:max-w-xs px-3 rounded-xl border border-theme bg-surface-secondary text-sm text-primary" />
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-secondary inline-flex items-center justify-center gap-2 w-full"><LoaderCircle className="w-4 h-4 animate-spin" />A carregar conversas...</div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-sm text-secondary">Ainda não existem conversas registadas.</div>
        ) : (
          <div className="divide-y divide-theme">
            {filteredConversations.map((conversation) => (
              <div key={conversation.id} className="p-4 sm:p-5 flex flex-col gap-3">
                <button type="button" onClick={() => setSelectedConversationId((previous) => previous === conversation.id ? null : conversation.id)} className="text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-primary truncate">{conversation.productTitle}</p>
                    <p className="text-xs text-secondary mt-1">{conversation.buyerName} <span className="text-muted">↔</span> {conversation.sellerName}</p>
                    <p className="text-xs text-muted mt-1">{formatDate(conversation.lastMessageAt)} · {conversation.messages.length} mensagens</p>
                  </div>
                  <div className="sm:max-w-[45%] text-xs text-secondary truncate">{conversation.lastMessageText || 'Conversa iniciada — aguarda a primeira mensagem.'}</div>
                </button>

                {selectedConversationId === conversation.id && (
                  <div className="rounded-xl bg-surface-secondary border border-theme p-3 space-y-2">
                    {conversation.messages.length === 0 ? (
                      <p className="text-xs text-secondary">Sem mensagens nesta conversa.</p>
                    ) : conversation.messages.map((message) => (
                      <div key={message.id} className="rounded-lg bg-surface border border-theme p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-primary">{message.senderName}</span>
                          <span className="text-[10px] text-muted">{formatDate(message.createdAt)}</span>
                        </div>
                        <p className="text-sm text-secondary mt-1 whitespace-pre-wrap break-words">{message.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {canManageMarketplace && (
                  <div className="flex justify-end">
                    <button type="button" onClick={() => void handleDeleteConversation(conversation)} disabled={deletingId === conversation.id} className="h-9 px-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50">
                      {deletingId === conversation.id ? <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      Eliminar conversa
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {canViewSellers && (
        <section className="rounded-2xl border border-theme bg-surface overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-theme">
            <h3 className="font-bold text-primary inline-flex items-center gap-2"><Store className="w-4 h-4 text-[#FF7900]" />Gestão de vendedores</h3>
            <p className="text-xs text-secondary mt-1">O ADM pode monitorizar e, com a permissão adequada, suspender ou reactivar lojas.</p>
          </div>
          {sellers.length === 0 ? (
            <p className="p-6 text-sm text-secondary">Ainda não existem vendedores registados.</p>
          ) : (
            <div className="divide-y divide-theme">
              {sellers.map((seller) => (
                <div key={seller.user_id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-primary">{seller.store_name}</p>
                    <p className="text-xs text-secondary mt-0.5">{seller.display_name} · {seller.location}</p>
                    {seller.phone && <p className="text-[11px] text-muted mt-0.5">{seller.phone}</p>}
                    <p className="text-[10px] text-muted mt-1">Conta: {seller.user_id.slice(0, 8)}…</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={'px-2.5 py-1 rounded-full text-[10px] font-bold ' + (seller.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400')}>
                      {seller.is_active ? 'Loja activa' : 'Loja suspensa'}
                    </span>
                    {canManageSellers && (
                      <button type="button" onClick={() => void handleToggleSeller(seller)} className="h-9 px-3 rounded-lg border border-theme bg-surface-secondary text-xs font-bold text-primary">
                        {seller.is_active ? 'Suspender' : 'Reactivar'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <p className="text-[11px] text-muted flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />A eliminação de uma conversa apaga também todas as mensagens associadas. Esta acção não pode ser desfeita.</p>
    </div>
  );
};
