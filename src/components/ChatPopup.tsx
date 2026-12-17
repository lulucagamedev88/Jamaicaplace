import React, { Suspense, lazy } from 'react';
import { useApp } from '../context/AppContext';
import { isAndroidCapacitorApp } from '../utils/platform';
import { MessageSquare } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';

const ChatPopupPanel = lazy(() =>
  import('./ChatPopupPanel').then((mod) => ({ default: mod.ChatPopupPanel }))
);

export const ChatPopup: React.FC = () => {
  const {
    currentUser,
    currentView,
    totalUnreadMessages,
    chatPopupOpen,
    chatPopupHighlight,
    openChatWidget,
  } = useApp();

  if (currentUser.role === 'admin' || currentView === 'messages') {
    return null;
  }

  const isAndroidApp = isAndroidCapacitorApp();
  const bottomOffsetClass =
    currentView === 'product-detail' ? 'bottom-20 md:bottom-4' : 'bottom-4';

  const isMaximized = Boolean(currentUser.isAuthenticated && chatPopupOpen);

  if (isAndroidApp && !isMaximized) {
    return null;
  }

  return (
    <AnimatePresence mode="wait">
      {!isMaximized ? (
        <m.div
          key="chat-launcher-button"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.18 }}
          className={`fixed ${bottomOffsetClass} right-4 z-40 flex items-center gap-2`}
        >
          {chatPopupHighlight && currentUser.isAuthenticated && (
            <m.span
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-surface border border-[#FF7900] text-primary font-sans text-xs font-bold shadow-lg"
            >
              Nova mensagem recebida
            </m.span>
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
        </m.div>
      ) : (
        <Suspense fallback={null}>
          <ChatPopupPanel bottomOffsetClass={bottomOffsetClass} />
        </Suspense>
      )}
    </AnimatePresence>
  );
};
