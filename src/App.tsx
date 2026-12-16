import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ChatPopup } from './components/ChatPopup';
import { useNetworkProfile } from './utils/network';
import { LazyMotion, domAnimation, m, AnimatePresence, MotionConfig } from 'motion/react';
import { CheckCircle2, WifiOff } from 'lucide-react';

const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((mod) => ({ default: mod.CartDrawer }))
);
const AuthGateModal = lazy(() =>
  import('./components/AuthGateModal').then((mod) => ({ default: mod.AuthGateModal }))
);

const ExploreView = lazy(() =>
  import('./components/ExploreView').then((mod) => ({ default: mod.ExploreView }))
);
const PlacesView = lazy(() =>
  import('./components/PlacesView').then((mod) => ({ default: mod.PlacesView }))
);
const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView').then((mod) => ({ default: mod.ProductDetailView }))
);
const AuctionsView = lazy(() =>
  import('./components/AuctionsView').then((mod) => ({ default: mod.AuctionsView }))
);
const SellView = lazy(() =>
  import('./components/SellView').then((mod) => ({ default: mod.SellView }))
);
const CartCheckoutView = lazy(() =>
  import('./components/CartCheckoutView').then((mod) => ({ default: mod.CartCheckoutView }))
);
const FavoritesView = lazy(() =>
  import('./components/FavoritesView').then((mod) => ({ default: mod.FavoritesView }))
);
const AccountView = lazy(() =>
  import('./components/AccountView').then((mod) => ({ default: mod.AccountView }))
);
const AdminView = lazy(() =>
  import('./components/AdminView').then((mod) => ({ default: mod.AdminView }))
);
const AboutView = lazy(() =>
  import('./components/AboutView').then((mod) => ({ default: mod.AboutView }))
);
const MessagesView = lazy(() =>
  import('./components/MessagesView').then((mod) => ({ default: mod.MessagesView }))
);

const ViewLoadingFallback: React.FC = () => (
  <div
    className="min-h-[55vh] flex flex-col items-center justify-center gap-3 px-4 py-12"
    role="status"
    aria-live="polite"
  >
    <div className="w-8 h-8 rounded-full border-2 border-theme border-t-[#FF7900] animate-spin" />
    <span className="font-sans text-xs font-semibold text-secondary">
      A carregar secção...
    </span>
  </div>
);

const DeferredOverlays: React.FC = () => {
  const { cartDrawerOpen, authModalOpen } = useApp();
  const [mountCart, setMountCart] = useState(cartDrawerOpen);
  const [mountAuth, setMountAuth] = useState(authModalOpen);

  useEffect(() => {
    if (cartDrawerOpen && !mountCart) setMountCart(true);
  }, [cartDrawerOpen, mountCart]);

  useEffect(() => {
    if (authModalOpen && !mountAuth) setMountAuth(true);
  }, [authModalOpen, mountAuth]);

  return (
    <>
      {mountCart && (
        <Suspense fallback={null}>
          <CartDrawer />
        </Suspense>
      )}
      <ChatPopup />
      {mountAuth && (
        <Suspense fallback={null}>
          <AuthGateModal />
        </Suspense>
      )}
    </>
  );
};

const MainContent: React.FC = () => {
  const { currentView, toastMessage, setCurrentView, currentUser } = useApp();
  const routeInitialized = useRef(false);
  const initialAdminPath = useRef(typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin');

  useEffect(() => {
    const isAdminPath = window.location.pathname.replace(/\/+$/, '') === '/admin';
    if (!routeInitialized.current) {
      routeInitialized.current = true;
      if (initialAdminPath.current && currentView !== 'admin') setCurrentView('admin');
      return;
    }
    if (currentUser.role === 'admin' && currentView !== 'admin') {
      setCurrentView('admin');
      window.history.replaceState({}, '', '/admin');
    } else if (currentView === 'admin' && !isAdminPath) window.history.pushState({}, '', '/admin');
    else if (currentView !== 'admin' && isAdminPath) window.history.replaceState({}, '', '/');
  }, [currentView, currentUser.role, setCurrentView]);

  useEffect(() => {
    const onPopState = () => setCurrentView(currentUser.role === 'admin' || window.location.pathname.replace(/\/+$/, '') === '/admin' ? 'admin' : 'home');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser.role, setCurrentView]);
  const { online } = useNetworkProfile();

  useEffect(() => {
    if (currentView !== 'home') return;
    const timer = window.setTimeout(() => {
      if (window.scrollY > 0) {
        try {
          window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        } catch {
          window.scrollTo(0, 0);
        }
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [currentView]);

  return (
    <>
      {!online && (
        <div
          role="status"
          aria-live="polite"
          className="bg-surface-secondary border-b border-theme px-4 py-2 text-center font-sans text-xs text-secondary flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#FF7900] shrink-0" />
          <span>Ligação instável ou sem internet — a navegar nos dados guardados localmente.</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        <m.main
          key={currentView}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="min-h-[calc(100vh-4rem)] bg-app text-primary"
        >
          <Suspense fallback={<ViewLoadingFallback />}>
            {currentView === 'home' && <HomeView />}
            {currentView === 'explore' && <ExploreView />}
            {currentView === 'places' && <PlacesView />}
            {currentView === 'product-detail' && <ProductDetailView />}
            {currentView === 'auctions' && <AuctionsView />}
            {currentView === 'sell' && <SellView />}
            {currentView === 'cart' && <CartCheckoutView />}
            {currentView === 'favorites' && <FavoritesView />}
            {currentView === 'account' && <AccountView />}
            {currentView === 'admin' && <AdminView />}
            {currentView === 'messages' && <MessagesView />}
            {currentView === 'about' && <AboutView />}
          </Suspense>
        </m.main>
      </AnimatePresence>

      {/* Global Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <m.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-3 rounded-2xl bg-surface-elevated border border-[#FF7900]/70 shadow-2xl flex items-center gap-2.5 pointer-events-none"
            role="status"
            aria-live="polite"
          >
            <CheckCircle2 className="w-4 h-4 text-[#FF7900] shrink-0" />
            <span className="font-sans text-xs sm:text-sm font-semibold text-primary truncate">
              {toastMessage}
            </span>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
};

const AppFrame: React.FC = () => {
  const { currentView } = useApp();
  const isAdminApp = currentView === 'admin';
  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-app text-primary font-sans antialiased selection:bg-[#FF7900] selection:text-[#111111]">
      {!isAdminApp && <Header />}
      <div className="flex-1 w-full">
        <ErrorBoundary>
          <MainContent />
        </ErrorBoundary>
      </div>
      {!isAdminApp && <Footer />}
      {!isAdminApp && <DeferredOverlays />}
    </div>
  );
};

export default function App() {
  const { isSaveDataOrSlow, prefersReducedMotion } = useNetworkProfile();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    StatusBar.setBackgroundColor({ color: '#000000' }).catch(() => undefined);
    SplashScreen.hide().catch(() => undefined);
  }, []);

  useEffect(() => {
    const isInsideZoomViewer = (target: EventTarget | null): boolean =>
      target instanceof Element && Boolean(target.closest('[data-allow-pinch-zoom="true"]'));

    const handleGesture = (e: Event) => {
      if (!isInsideZoomViewer(e.target)) {
        e.preventDefault();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 && !isInsideZoomViewer(e.target)) {
        e.preventDefault();
      }
    };

    document.addEventListener('gesturestart', handleGesture, { passive: false });
    document.addEventListener('gesturechange', handleGesture, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      document.removeEventListener('gesturestart', handleGesture);
      document.removeEventListener('gesturechange', handleGesture);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion={isSaveDataOrSlow || prefersReducedMotion ? 'always' : 'user'}>
        <AppProvider>
          <AppFrame />
        </AppProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
