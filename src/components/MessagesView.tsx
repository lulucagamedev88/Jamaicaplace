import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ChatConversation } from '../types';
import { OptimizedImage } from './OptimizedImage';
import {
  ArrowLeft,
  MessageSquare,
  Search,
  Send,
  Volume2,
  VolumeX,
  ExternalLink,
  ShoppingBag,
  Store,
  Minimize2,
} from 'lucide-react';

type FilterTab = 'all' | 'buying' | 'selling';

function formatConversationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (sameDay) {
    return date.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('pt-AO', { day: '2-digit', month: '2-digit' });
}

function getConversationUnread(
  conv: ChatConversation,
  userId: string,
  storeName?: string,
  role?: string
): number {
  const mySellerId = role === 'admin' ? 'seller-official' : userId;
  const isBuyer = conv.buyerId === userId;
  const isSeller =
    conv.sellerId === mySellerId || Boolean(storeName && conv.sellerName === storeName);
  return (isBuyer ? conv.unreadForBuyer : 0) + (isSeller ? conv.unreadForSeller : 0);
}

const SUGGESTED_QUESTIONS = [
  'Olá! Este artigo ainda está disponível?',
  'Qual é o prazo de entrega em Luanda?',
  'Podemos combinar o levantamento?',
];

export const MessagesView: React.FC = () => {
  const {
    currentUser,
    conversations,
    totalUnreadMessages,
    activeChatId,
    selectMessagesConversation,
    openConversationInPopup,
    sendChatMessage,
    chatSoundEnabled,
    toggleChatSound,
    products,
    setSelectedProduct,
    setCurrentView,
    openAuthModal,
  } = useApp();

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [draft, setDraft] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isSellerInConv = (conv: ChatConversation) => {
    const mySellerId = currentUser.role === 'admin' ? 'seller-official' : currentUser.id;
    return (
      conv.sellerId === mySellerId ||
      Boolean(currentUser.storeName && conv.sellerName === currentUser.storeName)
    );
  };

  const filteredConversations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return conversations.filter((conv) => {
      const isBuyer = conv.buyerId === currentUser.id;
      const isSeller = isSellerInConv(conv);

      if (filterTab === 'buying' && !isBuyer) return false;
      if (filterTab === 'selling' && !isSeller) return false;

      if (!query) return true;
      const otherName = isBuyer ? conv.sellerName : conv.buyerName;
      return (
        conv.productTitle.toLowerCase().includes(query) ||
        otherName.toLowerCase().includes(query) ||
        conv.lastMessageText.toLowerCase().includes(query)
      );
    });
  }, [conversations, currentUser.id, currentUser.role, currentUser.storeName, filterTab, searchTerm]);

  const selectedConversation = useMemo(() => {
    if (filteredConversations.length === 0) return null;
    if (activeChatId) {
      const exact = filteredConversations.find((c) => c.id === activeChatId);
      if (exact) return exact;
    }
    return filteredConversations[0];
  }, [activeChatId, filteredConversations]);

  useEffect(() => {
    if (currentUser.isAuthenticated && !activeChatId && filteredConversations[0]) {
      selectMessagesConversation(filteredConversations[0].id);
    }
  }, [activeChatId, currentUser.isAuthenticated, filteredConversations, selectMessagesConversation]);

  useEffect(() => {
    if (selectedConversation) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConversation?.id, selectedConversation?.messages.length, selectedConversation]);

  if (!currentUser.isAuthenticated) {
    return (
      <div className="bg-app text-primary py-14 px-4 text-center max-w-lg mx-auto space-y-4">
        <MessageSquare className="w-12 h-12 text-[#FF7900] mx-auto" />
        <h1 className="font-sans text-2xl font-extrabold text-primary">
          Crie uma conta para aceder às Mensagens
        </h1>
        <p className="font-sans text-sm text-secondary">
          Fale diretamente com vendedores e acompanhe perguntas de compradores sobre os seus anúncios.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              openAuthModal('register', {
                type: 'navigate',
                targetView: 'messages',
                label: 'Aceder às suas conversas em Mensagens',
              })
            }
            className="btn-accent px-5 py-2.5 rounded-xl text-sm"
          >
            Criar Conta / Entrar
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="px-5 py-2.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm font-bold text-primary"
          >
            Continuar como visitante
          </button>
        </div>
      </div>
    );
  }

  const handleSelectConversation = (convId: string) => {
    selectMessagesConversation(convId);
    setMobileShowThread(true);
  };

  const handleOpenProduct = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      setSelectedProduct(prod);
      setCurrentView('product-detail');
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConversation || !draft.trim()) return;
    const res = sendChatMessage(selectedConversation.id, draft);
    if (res.success) {
      setDraft('');
    }
  };

  const buyingCount = conversations.filter((c) => c.buyerId === currentUser.id).length;
  const sellingCount = conversations.filter((c) => isSellerInConv(c)).length;

  return (
    <div className="bg-app text-primary py-6 sm:py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-theme pb-5">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FF7900] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Início
            </button>
            <div className="flex items-center gap-3">
              <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary">
                Mensagens
              </h1>
              {totalUnreadMessages > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF7900] text-[#111111] font-sans text-xs font-extrabold tabular-nums">
                  {totalUnreadMessages} por ler
                </span>
              )}
            </div>
            <p className="font-sans text-xs sm:text-sm text-secondary">
              Conversas diretas por texto entre comprador e vendedor ligadas a cada anúncio.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleChatSound}
            className={`self-start sm:self-auto h-10 px-3.5 rounded-xl border font-sans text-xs font-bold inline-flex items-center gap-2 transition-colors ${
              chatSoundEnabled
                ? 'bg-surface-secondary border-[#FF7900]/50 text-primary hover:border-[#FF7900]'
                : 'bg-surface-secondary border-theme text-muted hover:text-primary'
            }`}
          >
            {chatSoundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#FF7900]" />
                <span>Som de notificação ativo</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Som silenciado</span>
              </>
            )}
          </button>
        </div>

        {/* Inbox Container */}
        <div className="rounded-3xl bg-surface border border-theme overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
          {/* Conversations Sidebar */}
          <div
            className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-theme flex flex-col ${
              mobileShowThread && selectedConversation ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Filter Tabs & Search */}
            <div className="p-3.5 border-b border-theme space-y-3 bg-surface-secondary/50">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-app border border-theme">
                {(
                  [
                    { id: 'all', label: `Todas (${conversations.length})` },
                    { id: 'buying', label: `A Comprar (${buyingCount})` },
                    { id: 'selling', label: `A Vender (${sellingCount})` },
                  ] as { id: FilterTab; label: string }[]
                ).map((tab) => {
                  const active = filterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterTab(tab.id)}
                      className={`py-2 px-2 rounded-lg font-sans text-[11px] font-bold transition-colors truncate ${
                        active
                          ? 'bg-[#FF7900] text-[#111111]'
                          : 'text-secondary hover:text-primary'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Pesquisar produto ou pessoa..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-app border border-theme font-sans text-xs text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-default)] max-h-[480px] lg:max-h-[560px]">
              {filteredConversations.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <MessageSquare className="w-9 h-9 text-muted mx-auto" />
                  <p className="font-sans text-sm font-bold text-primary">
                    Nenhuma conversa encontrada
                  </p>
                  <p className="font-sans text-xs text-secondary">
                    Explore um produto e clique em &ldquo;Contactar Vendedor&rdquo; para iniciar uma conversa.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentView('places')}
                    className="btn-accent px-4 py-2 rounded-xl font-sans text-xs"
                  >
                    Explorar Produtos
                  </button>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isBuyer = conv.buyerId === currentUser.id;
                  const counterparty = isBuyer ? conv.sellerName : conv.buyerName;
                  const unread = getConversationUnread(
                    conv,
                    currentUser.id,
                    currentUser.storeName,
                    currentUser.role
                  );
                  const isSelected = selectedConversation?.id === conv.id;

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => handleSelectConversation(conv.id)}
                      className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors ${
                        isSelected
                          ? 'bg-[#FF7900]/10 border-l-2 border-l-[#FF7900]'
                          : 'hover:bg-surface-secondary/70'
                      }`}
                    >
                      {conv.productImage ? (
                        <OptimizedImage
                          src={conv.productImage}
                          alt={conv.productTitle}
                          width={48}
                          height={48}
                          sizes="48px"
                          className="w-12 h-12 rounded-xl object-cover border border-theme shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-surface-secondary border border-theme flex items-center justify-center shrink-0">
                          <MessageSquare className="w-5 h-5 text-[#FF7900]" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-sans text-xs font-extrabold text-primary truncate">
                            {counterparty}
                          </span>
                          <span className="font-sans text-[10px] text-muted shrink-0">
                            {formatConversationDate(conv.lastMessageAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-secondary border border-theme font-sans text-[10px] font-semibold text-secondary shrink-0">
                            {isBuyer ? (
                              <>
                                <ShoppingBag className="w-2.5 h-2.5 text-[#FF7900]" />
                                Compra
                              </>
                            ) : (
                              <>
                                <Store className="w-2.5 h-2.5 text-[#FF7900]" />
                                Venda
                              </>
                            )}
                          </span>
                          <span className="font-sans text-[11px] font-semibold text-[#FF7900] truncate">
                            {conv.productTitle}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`font-sans text-xs truncate ${
                              unread > 0 ? 'font-bold text-primary' : 'text-secondary'
                            }`}
                          >
                            {conv.lastMessageText}
                          </p>
                          {unread > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF7900] text-[#111111] font-sans text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Thread Pane */}
          <div
            className={`lg:col-span-8 flex flex-col ${
              !mobileShowThread && filteredConversations.length > 0 ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {!selectedConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <MessageSquare className="w-11 h-11 text-[#FF7900]" />
                <h2 className="font-sans text-lg font-extrabold text-primary">
                  Selecione uma conversa
                </h2>
                <p className="font-sans text-sm text-secondary max-w-md">
                  Aqui aparecem todas as suas conversas com vendedores e compradores sobre produtos do JamaicaPlace.
                </p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="p-3.5 sm:p-4 border-b border-theme bg-surface-secondary/50 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      aria-label="Voltar à lista de conversas"
                      className="lg:hidden w-9 h-9 rounded-xl bg-app border border-theme text-primary flex items-center justify-center shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-sans text-sm sm:text-base font-extrabold text-primary truncate">
                          {selectedConversation.buyerId === currentUser.id
                            ? selectedConversation.sellerName
                            : selectedConversation.buyerName}
                        </h2>
                        <span className="px-2 py-0.5 rounded-md bg-[#FF7900]/15 text-[#FF7900] font-sans text-[10px] font-bold shrink-0">
                          {selectedConversation.buyerId === currentUser.id
                            ? 'Vendedor'
                            : 'Comprador'}
                        </span>
                      </div>
                      <p className="font-sans text-xs text-muted truncate">
                        Conversa de texto ligada ao anúncio
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      openConversationInPopup(selectedConversation.id);
                      setCurrentView('places');
                    }}
                    className="h-9 px-3 rounded-xl bg-app border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Minimize2 className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>Continuar no pop-up</span>
                  </button>
                </div>

                {/* Linked Product Banner */}
                <div className="px-4 py-2.5 bg-app/70 border-b border-theme flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {selectedConversation.productImage && (
                      <OptimizedImage
                        src={selectedConversation.productImage}
                        alt={selectedConversation.productTitle}
                        width={44}
                        height={44}
                        sizes="44px"
                        className="w-11 h-11 rounded-xl object-cover border border-theme shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-sans text-xs sm:text-sm font-bold text-primary truncate">
                        {selectedConversation.productTitle}
                      </p>
                      <p className="font-sans text-xs font-extrabold text-[#FF7900] tabular-nums">
                        {selectedConversation.productPrice.toLocaleString('pt-AO')} Kz
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenProduct(selectedConversation.productId)}
                    className="h-8 px-3 rounded-lg bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <span className="hidden sm:inline">Ver anúncio</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#FF7900]" />
                  </button>
                </div>

                {/* Messages Scroll Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[280px] max-h-[420px] bg-app/30">
                  {selectedConversation.messages.length === 0 ? (
                    <div className="py-10 text-center space-y-4">
                      <p className="font-sans text-sm text-secondary">
                        Ainda não há mensagens nesta conversa. Escreva a primeira mensagem de texto abaixo.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {SUGGESTED_QUESTIONS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => setDraft(q)}
                            className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-semibold text-primary transition-colors"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    selectedConversation.messages.map((msg) => {
                      const isMine = msg.senderId === currentUser.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[72%] px-3.5 py-2.5 rounded-2xl font-sans text-sm leading-relaxed break-words ${
                              isMine
                                ? 'bg-[#FF7900] text-[#111111] font-medium rounded-br-sm'
                                : 'bg-surface-secondary border border-theme text-primary rounded-bl-sm'
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="font-sans text-[11px] text-muted mt-1 px-1">
                            {isMine ? 'Eu' : msg.senderName} •{' '}
                            {formatConversationDate(msg.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Text-only Message Form */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3.5 sm:p-4 border-t border-theme bg-surface-secondary/50 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Escreva a sua mensagem de texto..."
                      maxLength={800}
                      className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-app border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      className="btn-accent h-11 px-4 sm:px-5 rounded-xl font-sans text-sm inline-flex items-center gap-2 shrink-0 disabled:opacity-40"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Enviar</span>
                    </button>
                  </div>
                  <p className="font-sans text-[11px] text-muted">
                    Chat simples apenas de texto para combinar detalhes de compra, stock e entrega.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
