import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { PlacesView } from './components/PlacesView';
import { ProductDetailView } from './components/ProductDetailView';
import { AuctionsView } from './components/AuctionsView';
import { SellView } from './components/SellView';
import { CartCheckoutView } from './components/CartCheckoutView';
import { FavoritesView } from './components/FavoritesView';
import { AccountView } from './components/AccountView';
import { AdminView } from './components/AdminView';
import { AboutView } from './components/AboutView';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

const MainContent: React.FC = () => {
  const { currentView, toastMessage } = useApp();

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
          {currentView === 'about' && <AboutView />}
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
            <MainContent />
          </div>
          <Footer />
          <CartDrawer />
        </div>
      </AppProvider>
    </MotionConfig>
  );
}
