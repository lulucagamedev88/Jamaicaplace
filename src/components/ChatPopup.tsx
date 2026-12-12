import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ChatConversation } from '../types';
import {
  MessageSquare,
  Send,
  X,
  Minus,
  Volume2,
  VolumeX,
  Maximize2,
  ExternalLink,
  ArrowLeft,
  Search,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' });
}

function getUnreadCountForUser(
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

const QUICK_TEXT_CHIPS = [
  'Olá! Este artigo ainda está disponível?',
  'Faz entrega em Luanda hoje?',
];

export const ChatPopup: React.FC = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    products,
    setSelectedProduct,
    conversations,
    totalUnreadMessages,
    activeChatId,
    chatPopupOpen,
    chatPopupHighlight,
    chatSoundEnabled,
    toggleChatSound,
    openChatWidget,
    selectMessagesConversation,
    closeChatPopup,
    markConversationAsRead,
    sendChatMessage,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [mobilePanelTab, setMobilePanelTab] = useState<'list' | 'thread'>('list');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevOpenRef = useRef(chatPopupOpen);
  const prevActiveChatRef = useRef(activeChatId);

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const isBuyer = conv.buyerId === currentUser.id;
      const otherName = isBuyer ? conv.sellerName : conv.buyerName;
      return (
        conv.productTitle.toLowerCase().includes(q) ||
        otherName.toLowerCase().includes(q) ||
        conv.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [conversations, currentUser.id, searchTerm]);

  const activeConversation = useMemo(() => {
    if (!conversations.length) return null;
    return conversations.find((c) => c.id === activeChatId) || conversations[0];
  }, [activeChatId, conversations]);

  // If opened from a specific product or conversation switch, jump to thread view on mobile
  useEffect(() => {
    if (chatPopupOpen && (!prevOpenRef.current || activeChatId !== prevActiveChatRef.current)) {
      if (activeChatId) {
        setMobilePanelTab('thread');
      } else {
        setMobilePanelTab('list');
      }
    }
    prevOpenRef.current = chatPopupOpen;
    prevActiveChatRef.current = activeChatId;
  }, [activeChatId, chatPopupOpen]);

  useEffect(() => {
    if (chatPopupOpen && activeConversation) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConversation?.messages.length, chatPopupOpen, activeConversation, mobilePanelTab]);

  if (currentView === 'messages') {
    return null;
  }

  // Keep mobile product detail sticky bottom bar clear
  const bottomOffsetClass =
    currentView === 'product-detail' ? 'bottom-20 md:bottom-4' : 'bottom-4';

  const isMaximized = Boolean(currentUser.isAuthenticated && chatPopupOpen);

  const handleOpenProduct = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      setSelectedProduct(prod);
      setCurrentView('product-detail');
      closeChatPopup();
    }
  };

  const handleSelectThread = (convId: string) => {
    selectMessagesConversation(convId);
    setMobilePanelTab('thread');
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    const res = sendChatMessage(activeConversation.id, draft);
    if (res.success) {
      setDraft('');
      markConversationAsRead(activeConversation.id);
    }
  };

  const getCounterpartyName = (conv: ChatConversation) =>
    conv.buyerId === currentUser.id ? conv.sellerName : conv.buyerName;

  const getCounterpartyRoleLabel = (conv: ChatConversation) =>
    conv.buyerId === currentUser.id ? 'Vendedor' : 'Comprador';

  return (
    <AnimatePresence mode="wait">
      {!isMaximized ? (
        <motion.div
          key="chat-launcher-button"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.18 }}
          className={`fixed ${bottomOffsetClass} right-4 z-40 flex items-center gap-2`}
        >
          {chatPopupHighlight && currentUser.isAuthenticated && (
            <motion.span
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-surface border border-[#FF7900] text-primary font-sans text-xs font-bold shadow-lg"
            >
              Nova mensagem recebida
            </motion.span>
          )}

          <button
            type="button"
            onClick={openChatWidget}
            aria-label={
              totalUnreadMessages > 0
                ? `Abrir mensagens (${totalUnreadMessages} não lidas)`
                : 'Abrir chat de mensagens'
            }
            className={`relative w-14 h-14 rounded-full bg-[#FF7900] text-[#111111] shadow-2xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 focus:outline-none ${
              chatPopupHighlight ? 'ring-4 ring-[#FF7900]/45' : ''
            }`}
          >
            {chatPopupHighlight && (
              <span className="absolute inset-0 rounded-full bg-[#FF7900] opacity-40 animate-ping pointer-events-none" />
            )}
            <MessageSquare className="w-6 h-6 relative z-10" strokeWidth={2.2} />
            {currentUser.isAuthenticated && totalUnreadMessages > 0 && (
              <span className="absolute -top-1 -right-1 z-20 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#111111] text-white border-2 border-[#FF7900] font-sans text-[11px] font-extrabold flex items-center justify-center tabular-nums shadow">
                {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
              </span>
            )}
          </button>
        </motion.div>
      ) : (
        <motion.aside
          key="chat-widget-panel"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          aria-label="Painel flutuante de mensagens"
          className={`fixed ${bottomOffsetClass} right-3 left-3 sm:left-auto sm:right-4 sm:w-[410px] md:w-[600px] max-w-[calc(100vw-1.5rem)] h-[min(74vh,500px)] z-40 rounded-2xl bg-surface border shadow-2xl flex flex-col overflow-hidden ${
            chatPopupHighlight
              ? 'border-[#FF7900] ring-2 ring-[#FF7900]/40'
              : 'border-theme'
          }`}
        >
          {/* Top Panel Header */}
          <div className="px-3.5 py-2.5 bg-surface-secondary border-b border-theme flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#FF7900] text-[#111111] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-sans text-xs sm:text-sm font-extrabold text-primary truncate">
                    Mensagens
                  </p>
                  {totalUnreadMessages > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#FF7900] text-[#111111] font-sans text-[10px] font-extrabold tabular-nums shrink-0">
                      {totalUnreadMessages}
                    </span>
                  )}
                </div>
                <p className="font-sans text-[11px] text-muted truncate">
                  Chat direto por texto
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleChatSound}
                aria-label={chatSoundEnabled ? 'Silenciar som do chat' : 'Ativar som do chat'}
                title={chatSoundEnabled ? 'Silenciar notificações' : 'Ativar som'}
                className="w-8 h-8 rounded-lg bg-surface border border-theme text-secondary hover:text-primary hover:border-[#FF7900] flex items-center justify-center transition-colors"
              >
                {chatSoundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#FF7900]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-muted" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeConversation) {
                    markConversationAsRead(activeConversation.id);
                  }
                  closeChatPopup();
                  setCurrentView('messages');
                }}
                aria-label="Abrir página completa de Mensagens"
                title="Ver em ecrã completo"
                className="w-8 h-8 rounded-lg bg-surface border border-theme text-secondary hover:text-primary hover:border-[#FF7900] flex items-center justify-center transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeChatPopup}
                aria-label="Minimizar chat"
                title="Minimizar para o canto"
                className="w-8 h-8 rounded-lg bg-surface border border-theme text-secondary hover:text-primary hover:border-[#FF7900] flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeChatPopup}
                aria-label="Fechar painel de chat"
                title="Minimizar para o ícone"
                className="w-8 h-8 rounded-lg bg-surface border border-theme text-secondary hover:text-primary hover:border-[#FF7900] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Tab Switcher (Conversas <-> Chat Ativo) */}
          <div className="md:hidden grid grid-cols-2 gap-1.5 p-2 bg-app/60 border-b border-theme shrink-0">
            <button
              type="button"
              onClick={() => setMobilePanelTab('list')}
              className={`py-1.5 px-2.5 rounded-lg font-sans text-xs font-bold transition-colors ${
                mobilePanelTab === 'list'
                  ? 'bg-[#FF7900] text-[#111111]'
                  : 'bg-surface-secondary text-secondary'
              }`}
            >
              Conversas ({conversations.length})
            </button>
            <button
              type="button"
              onClick={() => setMobilePanelTab('thread')}
              disabled={!activeConversation}
              className={`py-1.5 px-2.5 rounded-lg font-sans text-xs font-bold transition-colors truncate disabled:opacity-40 ${
                mobilePanelTab === 'thread'
                  ? 'bg-[#FF7900] text-[#111111]'
                  : 'bg-surface-secondary text-secondary'
              }`}
            >
              {activeConversation ? getCounterpartyName(activeConversation) : 'Conversa'}
            </button>
          </div>

          {/* Main Split Body */}
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* Conversations List */}
            <div
              className={`md:w-[225px] md:border-r border-theme flex-col min-h-0 bg-surface-secondary/35 ${
                mobilePanelTab === 'list' ? 'flex flex-1 md:flex-none' : 'hidden md:flex'
              }`}
            >
              <div className="p-2 border-b border-theme shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filtrar conversas..."
                    className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-app border border-theme font-sans text-xs text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-default)]">
                {filteredConversations.length === 0 ? (
                  <div className="p-5 text-center space-y-2.5">
                    <p className="font-sans text-xs font-bold text-primary">
                      Sem conversas ainda
                    </p>
                    <p className="font-sans text-[11px] text-secondary">
                      Abra um produto e clique em &ldquo;Contactar Vendedor&rdquo;.
                    </p>
                  </div>
                ) : (
                  filteredConversations.map((conv) => {
                    const isBuyer = conv.buyerId === currentUser.id;
                    const unread = getUnreadCountForUser(
                      conv,
                      currentUser.id,
                      currentUser.storeName,
                      currentUser.role
                    );
                    const selected = activeConversation?.id === conv.id;

                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => handleSelectThread(conv.id)}
                        className={`w-full text-left p-2.5 flex items-start gap-2.5 transition-colors ${
                          selected
                            ? 'bg-[#FF7900]/12 border-l-2 border-l-[#FF7900]'
                            : 'hover:bg-surface-secondary/70'
                        }`}
                      >
                        {conv.productImage ? (
                          <img
                            src={conv.productImage}
                            alt={conv.productTitle}
                            className="w-9 h-9 rounded-lg object-cover border border-theme shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-surface border border-theme flex items-center justify-center shrink-0">
                            <MessageSquare className="w-4 h-4 text-[#FF7900]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-sans text-xs font-extrabold text-primary truncate">
                              {getCounterpartyName(conv)}
                            </span>
                            {unread > 0 && (
                              <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FF7900] text-[#111111] font-sans text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                                {unread}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] font-sans text-[#FF7900] font-semibold">
                            {isBuyer ? (
                              <ShoppingBag className="w-2.5 h-2.5 shrink-0" />
                            ) : (
                              <Store className="w-2.5 h-2.5 shrink-0" />
                            )}
                            <span className="truncate">{conv.productTitle}</span>
                          </div>
                          <p
                            className={`font-sans text-[11px] truncate ${
                              unread > 0 ? 'font-bold text-primary' : 'text-secondary'
                            }`}
                          >
                            {conv.lastMessageText}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active Conversation Pane */}
            <div
              className={`flex-1 min-w-0 min-h-0 flex-col ${
                mobilePanelTab === 'thread' ? 'flex' : 'hidden md:flex'
              }`}
            >
              {!activeConversation ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <MessageSquare className="w-9 h-9 text-[#FF7900]" />
                  <p className="font-sans text-xs sm:text-sm font-bold text-primary">
                    Nenhuma conversa selecionada
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeChatPopup();
                      setCurrentView('places');
                    }}
                    className="btn-accent px-4 py-2 rounded-xl font-sans text-xs"
                  >
                    Explorar Produtos
                  </button>
                </div>
              ) : (
                <>
                  {/* Active Thread Sub-header + Product Context */}
                  <div className="px-3 py-2 bg-app/70 border-b border-theme flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobilePanelTab('list')}
                        aria-label="Voltar às conversas"
                        className="md:hidden w-7 h-7 rounded-lg bg-surface-secondary border border-theme text-primary flex items-center justify-center shrink-0"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      {activeConversation.productImage && (
                        <img
                          src={activeConversation.productImage}
                          alt={activeConversation.productTitle}
                          className="w-8 h-8 rounded-lg object-cover border border-theme shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-sans text-xs font-extrabold text-primary truncate">
                            {getCounterpartyName(activeConversation)}
                          </p>
                          <span className="px-1.5 py-0.5 rounded bg-[#FF7900]/15 text-[#FF7900] font-sans text-[9px] font-bold shrink-0">
                            {getCounterpartyRoleLabel(activeConversation)}
                          </span>
                        </div>
                        <p className="font-sans text-[11px] text-secondary truncate">
                          {activeConversation.productTitle} •{' '}
                          <span className="font-bold text-[#FF7900] tabular-nums">
                            {activeConversation.productPrice.toLocaleString('pt-AO')} Kz
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenProduct(activeConversation.productId)}
                      aria-label="Ver anúncio do produto"
                      title="Ver anúncio"
                      className="w-7 h-7 rounded-lg bg-surface-secondary border border-theme hover:border-[#FF7900] text-muted hover:text-[#FF7900] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-app/35">
                    {activeConversation.messages.length === 0 ? (
                      <div className="py-5 px-2 text-center space-y-3">
                        <p className="font-sans text-xs text-secondary">
                          Escreva a sua primeira mensagem de texto sobre este artigo.
                        </p>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {QUICK_TEXT_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setDraft(chip)}
                              className="px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-[11px] font-semibold text-primary transition-colors"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      activeConversation.messages.map((msg) => {
                        const isMine = msg.senderId === currentUser.id;
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[85%] px-3 py-2 rounded-2xl font-sans text-xs leading-relaxed break-words ${
                                isMine
                                  ? 'bg-[#FF7900] text-[#111111] font-medium rounded-br-sm'
                                  : 'bg-surface-secondary border border-theme text-primary rounded-bl-sm'
                              }`}
                            >
                              {msg.text}
                            </div>
                            <span className="font-sans text-[10px] text-muted mt-0.5 px-1">
                              {formatMessageTime(msg.createdAt)}
                            </span>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Text-only Composer */}
                  <form
                    onSubmit={handleSend}
                    className="p-2.5 bg-surface-secondary border-t border-theme flex items-center gap-2 shrink-0"
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Escreva uma mensagem..."
                      maxLength={600}
                      className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-surface border border-theme font-sans text-xs text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      aria-label="Enviar mensagem"
                      className="btn-accent w-9 h-9 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-40"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
