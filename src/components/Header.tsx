import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { isAndroidCapacitorApp } from '../utils/platform';
import {
  Search,
  ShoppingCart,
  Heart,
  Bell,
  User,
  Sun,
  Moon,
  Menu,
  X,
  Shield,
  CheckCheck,
  MessageSquare,
} from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';

export const Header: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    goToHome,
    setSelectedPlace,
    setSellTargetPlace,
    cart,
    setCartDrawerOpen,
    favorites,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    currentUser,
    userRole,
    searchQuery,
    setSearchQuery,
    themePreference,
    setThemePreference,
    requireAuth,
    openAuthModal,
    lastResumedFeedback,
    clearResumedFeedback,
    totalUnreadMessages,
    chatPopupOpen,
    chatPopupHighlight,
    openChatWidget,
    closeChatPopup,
  } = useApp();

  const isAndroidApp = isAndroidCapacitorApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [osDark, setOsDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setOsDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!currentUser.isAuthenticated) {
      setNotifOpen(false);
      return;
    }
    if (lastResumedFeedback?.actionType === 'open-notifications') {
      setNotifOpen(true);
      clearResumedFeedback();
    }
  }, [currentUser.isAuthenticated, lastResumedFeedback, clearResumedFeedback]);

  const isNightActive = themePreference === 'night' || (themePreference === 'system' && osDark);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const unreadNotifs = currentUser.isAuthenticated
    ? notifications.filter((n) => !n.read).length
    : 0;

  const navigateTo = (view: string) => {
    setNotifOpen(false);
    if (view === 'home') {
      setMobileMenuOpen(false);
      goToHome();
      return;
    }
    if (view === 'sell') {
      setMobileMenuOpen(false);
      if (
        !requireAuth({
          type: 'navigate',
          targetView: 'sell',
          sellTargetPlace: null,
          label: 'Publicar ou gerir os seus anúncios em Vender',
        })
      ) {
        return;
      }
      setSellTargetPlace(null);
    }
    if (view === 'favorites') {
      setMobileMenuOpen(false);
      if (
        !requireAuth({
          type: 'navigate',
          targetView: 'favorites',
          label: 'Aceder aos seus artigos e licitações favoritas',
        })
      ) {
        return;
      }
    }
    if (view === 'places') setSelectedPlace(null);
    setCurrentView(view);
    setMobileMenuOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentView('explore');
    setMobileMenuOpen(false);
  };

  const navItems = [
    { id: 'home', label: 'Início' },
    { id: 'places', label: 'Comprar' },
    { id: 'sell', label: 'Vender' },
    { id: 'auctions', label: 'Quem Dá Mais?' },
    { id: 'about', label: 'Sobre' },
  ];

  const userInitials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="relative z-50 w-full bg-app/95 backdrop-blur-md border-b border-theme pt-[env(safe-area-inset-top)]">
        <div className="w-full max-w-7xl mx-auto px-2.5 sm:px-6">
          {/* Top Row: Brand, Nav (desktop), Actions */}
          <div className="h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
            {/* Logo */}
            <BrandLogo
              variant="horizontal"
              size="sm"
              iconOnly={isAndroidApp}
              className="min-w-0 shrink"
              onClick={() => navigateTo('home')}
            />

          {/* Desktop Navigation Tabs (Silkscreen Pixel Font) */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navegação principal">
            {navItems.map((item) => {
              const active =
                currentView === item.id ||
                (item.id === 'places' && (currentView === 'explore' || currentView === 'product-detail'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#FF7900] text-[#111111] font-bold'
                      : 'text-secondary hover:text-primary hover:bg-surface-secondary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {userRole === 'admin' && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className={`px-3 py-2 rounded-xl text-xs transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  currentView === 'admin'
                    ? 'bg-[#FF7900] text-[#111111] font-bold'
                    : 'text-[#FF7900] hover:bg-surface-secondary'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </button>
            )}
          </nav>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hidden lg:flex flex-1 max-w-xs relative">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar produtos ou Places..."
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-surface-secondary border border-theme text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar pesquisa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* Right Controls */}
          <div
            className={`flex items-center shrink-0 ${
              isAndroidApp ? 'gap-1 min-[380px]:gap-1.5 sm:gap-2' : 'gap-1 sm:gap-2'
            }`}
          >
            {/* Explicit Sun = Day / Moon = Night Switch (Web only; on Android moved to user settings) */}
            {!isAndroidApp && (
              <div
                className="flex items-center p-0.5 rounded-xl bg-surface-secondary border border-theme"
                role="group"
                aria-label="Alternar aparência Day e Night"
              >
                <button
                  type="button"
                  onClick={() => setThemePreference('day')}
                  aria-label="Ativar Day Mode"
                  title="Day Mode (Claro)"
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors ${
                    !isNightActive
                      ? 'bg-[#FF7900] text-[#111111] shadow-sm'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setThemePreference('night')}
                  aria-label="Ativar Night Mode"
                  title="Night Mode (Escuro)"
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors ${
                    isNightActive
                      ? 'bg-[#FF7900] text-[#111111] shadow-sm'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            )}

            {/* Favorites (desktop / sm+) */}
            <button
              type="button"
              onClick={() => navigateTo('favorites')}
              aria-label="Favoritos"
              className={`hidden sm:flex relative w-9 h-9 rounded-xl border border-theme items-center justify-center transition-colors ${
                currentView === 'favorites'
                  ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                  : 'bg-surface-secondary text-primary hover:border-[#FF7900]'
              }`}
            >
              <Heart className="w-4 h-4" />
              {currentUser.isAuthenticated && favorites.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7900] text-[#111111] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {favorites.length}
                </span>
              )}
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser.isAuthenticated) {
                    setNotifOpen(false);
                    setMobileMenuOpen(false);
                    requireAuth({
                      type: 'open-notifications',
                      label: 'Aceder às suas notificações e alertas',
                    });
                    return;
                  }
                  setMobileMenuOpen(false);
                  setNotifOpen((prev) => !prev);
                }}
                aria-label="Notificações"
                className={`relative rounded-xl border border-theme bg-surface-secondary text-primary hover:border-[#FF7900] flex items-center justify-center transition-colors ${
                  isAndroidApp ? 'w-8 h-8 min-[380px]:w-9 min-[380px]:h-9' : 'w-8 h-8 sm:w-9 sm:h-9'
                }`}
              >
                <Bell className="w-4 h-4" />
                {currentUser.isAuthenticated && unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7900] text-[#111111] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && currentUser.isAuthenticated && (
                  <m.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="fixed inset-x-3 top-20 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-surface border border-theme rounded-2xl shadow-2xl overflow-hidden z-50"
                  >
                    <div className="p-3.5 border-b border-theme flex items-center justify-between">
                      <span className="font-sans text-sm font-bold text-primary">
                        Notificações
                      </span>
                      {unreadNotifs > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsAsRead}
                          className="font-sans text-xs font-semibold text-[#FF7900] hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Marcar lidas
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-default)]">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-center font-sans text-xs text-muted">
                          Sem notificações de momento.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationAsRead(n.id)}
                            className={`w-full text-left p-3.5 transition-colors hover:bg-surface-secondary ${
                              !n.read ? 'bg-[#FF7900]/5' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-sans text-xs font-bold text-primary">
                                {n.title}
                              </p>
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-[#FF7900] shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="font-sans text-xs text-secondary mt-1 line-clamp-2">
                              {n.message}
                            </p>
                            <p className="font-sans text-[10px] text-muted mt-1.5">
                              {n.timestamp}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>

            {/* Cart Button -> Opens CartDrawer */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCartDrawerOpen(true);
              }}
              aria-label="Abrir carrinho"
              className={`relative rounded-xl border border-theme bg-surface-secondary text-primary hover:border-[#FF7900] flex items-center justify-center transition-colors ${
                isAndroidApp ? 'w-8 h-8 min-[380px]:w-9 min-[380px]:h-9' : 'w-8 h-8 sm:w-9 sm:h-9'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7900] text-[#111111] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Chat Button (Android App only, immediately next to User icon) */}
            {isAndroidApp && (
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMobileMenuOpen(false);
                  if (currentUser.isAuthenticated && chatPopupOpen) {
                    closeChatPopup();
                  } else {
                    openChatWidget();
                  }
                }}
                aria-label={
                  currentUser.isAuthenticated && totalUnreadMessages > 0
                    ? `Mensagens (${totalUnreadMessages} não lidas)`
                    : 'Abrir mensagens'
                }
                aria-expanded={currentUser.isAuthenticated && chatPopupOpen}
                className={`relative w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 rounded-xl border flex items-center justify-center transition-colors ${
                  (currentUser.isAuthenticated && chatPopupOpen) || currentView === 'messages'
                    ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                    : 'bg-surface-secondary border-theme text-primary hover:border-[#FF7900]'
                } ${chatPopupHighlight ? 'ring-2 ring-[#FF7900]/70' : ''}`}
              >
                <MessageSquare className="w-4 h-4" />
                {currentUser.isAuthenticated && totalUnreadMessages > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7900] text-[#111111] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
                  </span>
                )}
              </button>
            )}

            {/* Account / Auth Button */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (currentUser.isAuthenticated) {
                  navigateTo('account');
                } else {
                  openAuthModal('register');
                }
              }}
              aria-label={currentUser.isAuthenticated ? 'Minha Conta' : 'Entrar ou Criar Conta'}
              className={`rounded-xl border flex items-center justify-center font-sans text-xs font-bold transition-colors ${
                isAndroidApp ? 'h-8 min-[380px]:h-9' : 'h-8 sm:h-9'
              } ${
                currentUser.isAuthenticated
                  ? isAndroidApp
                    ? 'w-8 min-[380px]:w-9'
                    : 'w-8 sm:w-9'
                  : isAndroidApp
                  ? 'px-2 min-[380px]:px-2.5 sm:px-3 gap-1 sm:gap-1.5'
                  : 'px-2 sm:px-3 gap-1 sm:gap-1.5'
              } ${
                currentView === 'account'
                  ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                  : 'bg-surface-secondary border-theme text-primary hover:border-[#FF7900]'
              }`}
            >
              {currentUser.isAuthenticated && userInitials ? (
                <span>{userInitials}</span>
              ) : (
                <>
                  <User className="w-4 h-4 text-[#FF7900]" />
                  <span className="hidden sm:inline">Entrar</span>
                </>
              )}
            </button>

            {/* Mobile Hamburger Menu */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMobileMenuOpen((prev) => !prev);
              }}
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
              className={`lg:hidden rounded-xl border border-theme bg-surface-secondary text-primary flex items-center justify-center ${
                isAndroidApp ? 'w-8 h-8 min-[380px]:w-9 min-[380px]:h-9' : 'w-8 h-8 sm:w-9 sm:h-9'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Row 2 on Mobile/Tablet: Always-Visible Global Search Bar */}
        <div className="lg:hidden pb-3">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar produtos, marcas ou Places..."
                className="w-full h-10 pl-9 pr-8 rounded-xl bg-surface-secondary border border-theme text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar pesquisa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="btn-accent h-10 px-3.5 rounded-xl text-xs shrink-0"
            >
              Pesquisar
            </button>
          </form>
        </div>
        </div>
      </div>

      {/* Mobile Navigation Overlay Drawer (out-of-flow: never shifts or resizes content) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <m.div
              key="mobile-menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
              className="lg:hidden fixed inset-0 z-40 bg-black/50"
            />
            <m.div
              key="mobile-menu-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden absolute left-0 right-0 top-full z-50 w-full border-t border-b border-theme bg-surface shadow-2xl max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain"
            >
              <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-2.5">
                <nav className="grid grid-cols-1 gap-1.5" aria-label="Menu móvel">
                  {navItems.map((item) => {
                    const active = currentView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={`w-full text-left px-4 py-3 rounded-xl text-xs transition-colors ${
                          active
                            ? 'bg-[#FF7900] text-[#111111] font-bold'
                            : 'bg-surface-secondary text-primary hover:border-[#FF7900]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                  {userRole === 'admin' && (
                    <button
                      type="button"
                      onClick={() => navigateTo('admin')}
                      className={`w-full text-left px-4 py-3 rounded-xl text-xs flex items-center gap-2 ${
                        currentView === 'admin'
                          ? 'bg-[#FF7900] text-[#111111] font-bold'
                          : 'bg-surface-secondary text-[#FF7900]'
                      }`}
                    >
                      <Shield className="w-4 h-4 shrink-0" />
                      <span className="truncate">Painel Administrativo</span>
                    </button>
                  )}
                </nav>

                <div className="pt-2 border-t border-theme grid grid-cols-1 min-[340px]:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('favorites')}
                    className="min-w-0 px-3 py-2.5 rounded-xl bg-surface-secondary border border-theme text-xs font-sans font-semibold text-primary flex items-center justify-center gap-2 text-center"
                  >
                    <Heart className="w-4 h-4 text-[#FF7900] shrink-0" />
                    <span className="truncate">
                      {currentUser.isAuthenticated ? `Favoritos (${favorites.length})` : 'Favoritos'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (currentUser.isAuthenticated) {
                        navigateTo('account');
                      } else {
                        setMobileMenuOpen(false);
                        openAuthModal('register');
                      }
                    }}
                    className="min-w-0 px-3 py-2.5 rounded-xl bg-surface-secondary border border-theme text-xs font-sans font-semibold text-primary flex items-center justify-center gap-2 text-center"
                  >
                    <User className="w-4 h-4 text-[#FF7900] shrink-0" />
                    <span className="truncate">
                      {currentUser.isAuthenticated ? 'Minha Conta' : 'Criar Conta / Entrar'}
                    </span>
                  </button>
                </div>
              </div>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};
