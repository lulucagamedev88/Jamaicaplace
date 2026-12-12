import React, { Suspense, lazy, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { HomeView } from './components/HomeView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGateModal } from './components/AuthGateModal';
import { ChatPopup } from './components/ChatPopup';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

const ExploreView = lazy(() =>
  import('./components/ExploreView').then((m) => ({ default: m.ExploreView }))
);
const PlacesView = lazy(() =>
  import('./components/PlacesView').then((m) => ({ default: m.PlacesView }))
);
const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView').then((m) => ({ default: m.ProductDetailView }))
);
const AuctionsView = lazy(() =>
  import('./components/AuctionsView').then((m) => ({ default: m.AuctionsView }))
);
const SellView = lazy(() =>
  import('./components/SellView').then((m) => ({ default: m.SellView }))
);
const CartCheckoutView = lazy(() =>
  import('./components/CartCheckoutView').then((m) => ({ default: m.CartCheckoutView }))
);
const FavoritesView = lazy(() =>
  import('./components/FavoritesView').then((m) => ({ default: m.FavoritesView }))
);
const AccountView = lazy(() =>
  import('./components/AccountView').then((m) => ({ default: m.AccountView }))
);
const AdminView = lazy(() =>
  import('./components/AdminView').then((m) => ({ default: m.AdminView }))
);
const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView }))
);
const MessagesView = lazy(() =>
  import('./components/MessagesView').then((m) => ({ default: m.MessagesView }))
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

const MainContent: React.FC = () => {
  const { currentView, toastMessage } = useApp();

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
      <AnimatePresence mode="wait">
        <motion.main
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
        </motion.main>
      </AnimatePresence>

      {/* Global Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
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
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default function App() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    StatusBar.setBackgroundColor({ color: '#000000' }).catch(() => undefined);
    SplashScreen.hide().catch(() => undefined);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <div className="min-h-screen flex flex-col bg-app text-primary font-sans antialiased selection:bg-[#FF7900] selection:text-[#111111]">
          <Header />
          <div className="flex-1">
            <ErrorBoundary>
              <MainContent />
            </ErrorBoundary>
          </div>
          <Footer />
          <CartDrawer />
          <ChatPopup />
          <AuthGateModal />
        </div>
      </AppProvider>
    </MotionConfig>
  );
}
