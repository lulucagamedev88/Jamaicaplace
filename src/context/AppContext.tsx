import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Product,
  Seller,
  Auction,
  CartItem,
  Order,
  OrderItem,
  OrderStatus,
  UserProfile,
  UserReview,
  NotificationItem,
  PlaceSlug,
  ThemePreference,
  AuctionStatus,
  PlaceOfMarketInfo,
  AuthMode,
  RegisteredAccount,
  PendingAuthAction,
  ResumedAuthFeedback,
  ChatConversation,
  ChatMessage,
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_SELLERS,
  INITIAL_AUCTIONS,
  INITIAL_REVIEWS,
  PLACES_OF_MARKET,
} from '../data/seedData';
import {
  bindChatAudioUnlockOnce,
  playChatNotificationSound,
  unlockChatAudio,
} from '../utils/chatSound';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { createMarketplaceConversation, fetchMarketplaceConversations, markMarketplaceConversationRead, sendMarketplaceMessage, subscribeToMarketplaceChat } from '../lib/marketplaceChatRepository';
import { createAuctionInSupabase, fetchAuctionsFromSupabase, placeBidInSupabase, updateAuctionStatusInSupabase, confirmAuctionDemoPaymentInSupabase } from '../lib/auctionRepository';
import { createDemoOrderInSupabase, fetchOrdersFromSupabase } from '../lib/ordersRepository';
import {
  deduplicateProducts,
  deleteProductInSupabase,
  fetchPlacesFromSupabase,
  fetchProductsFromSupabase,
  sortProductsByNewest,
  subscribeToProductsRealtime,
  SyncResult,
  updateProductStockInSupabase,
  upsertPlaceInSupabase,
  upsertProductInList,
  upsertProductInSupabase,
} from '../lib/productsRepository';

interface AppContextType {
  currentView: string;
  setCurrentView: (view: string) => void;
  goToHome: () => void;
  selectedPlace: PlaceSlug | null;
  setSelectedPlace: (slug: PlaceSlug | null) => void;
  sellTargetPlace: PlaceSlug | null;
  setSellTargetPlace: (slug: PlaceSlug | null) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  selectedAuctionId: string | null;
  setSelectedAuctionId: (id: string | null) => void;

  places: PlaceOfMarketInfo[];
  products: Product[];
  sellers: Seller[];
  auctions: Auction[];
  cart: CartItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  favorites: string[];
  favoriteAuctions: string[];
  orders: Order[];
  reviews: UserReview[];
  notifications: NotificationItem[];
  currentUser: UserProfile;

  // Cart & Favorites
  addToCart: (product: Product, quantity?: number) => { success: boolean; message: string };
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  toggleFavoriteAuction: (auctionId: string) => void;

  // Products & Seller
  refreshProducts: () => Promise<void>;
  addProduct: (
    productOmitId: Omit<Product, 'id' | 'createdAt'>
  ) => Promise<SyncResult<Product>>;
  updateProduct: (product: Product) => Promise<SyncResult<Product>>;
  deleteProduct: (productId: string) => Promise<SyncResult>;
  activateSellerAccount: (storeName: string, storeLocation: string) => Promise<SyncResult<UserProfile>>;

  // Places Management (Admin)
  addPlace: (place: Omit<PlaceOfMarketInfo, 'order'>) => void;
  updatePlace: (place: PlaceOfMarketInfo) => void;
  togglePlaceActive: (slug: PlaceSlug) => void;

  // Auctions ("Quem Dá Mais?")
  createAuction: (auctionData: Omit<Auction, 'id' | 'currentBid' | 'bidsCount' | 'createdAt' | 'bids'>) => Promise<SyncResult<Auction>>;
  placeBid: (auctionId: string, amount: number) => Promise<{ success: boolean; message: string }>
  updateAuctionStatus: (auctionId: string, status: AuctionStatus) => Promise<SyncResult>;
  markAuctionPaid: (auctionId: string) => Promise<SyncResult>;

  // Orders & Reviews
  createOrder: (orderData: Omit<Order, 'id' | 'createdAt' | 'paymentStatus'>) => Promise<{ success: boolean; order?: Order; message?: string }>
  updateOrderStatus: (orderId: string, sellerId: string, status: OrderStatus) => Promise<SyncResult>;
  addReview: (review: Omit<UserReview, 'id' | 'date'>) => void;

  // Notifications & Auth/Profile
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  authModalOpen: boolean;
  authModalMode: AuthMode;
  setAuthModalMode: (mode: AuthMode) => void;
  pendingAction: PendingAuthAction | null;
  pendingContactProductId: string | null;
  setPendingContactProductId: (productId: string | null) => void;
  lastResumedFeedback: ResumedAuthFeedback | null;
  clearResumedFeedback: () => void;
  requireAuth: (action: PendingAuthAction) => boolean;
  openAuthModal: (mode?: AuthMode, action?: PendingAuthAction | null) => void;
  closeAuthModal: () => void;
  registerAccount: (input: { email: string }, password: string) => Promise<{ success: boolean; message: string }>
  loginWithEmail: (email: string, password: string) => Promise<{ success: boolean; message: string }>
  loginAsDemoUser: (name?: string, email?: string) => void;
  logoutUser: () => void;

  userRole: 'customer' | 'seller' | 'admin';
  setUserRole: (role: 'customer' | 'seller' | 'admin') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;

  // Text Chat (Comprador <-> Vendedor)
  conversations: ChatConversation[];
  totalUnreadMessages: number;
  activeChatId: string | null;
  chatPopupOpen: boolean;
  chatPopupMinimized: boolean;
  chatPopupHighlight: boolean;
  chatSoundEnabled: boolean;
  toggleChatSound: () => void;
  openChatWidget: () => void;
  openProductChat: (product: Product) => void;
  openConversationInPopup: (conversationId: string) => void;
  selectMessagesConversation: (conversationId: string | null) => void;
  closeChatPopup: () => void;
  toggleMinimizeChatPopup: () => void;
  markConversationAsRead: (conversationId: string) => void;
  sendChatMessage: (conversationId: string, text: string) => Promise<{ success: boolean; message?: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    return JSON.parse(saved) as T;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
    return fallback;
  }
}

function safeWriteStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

const GUEST_PROFILE: UserProfile = {
  id: 'guest',
  name: 'Visitante',
  email: '',
  phone: '',
  role: 'customer',
  isAuthenticated: false,
  isSellerActive: false,
  avatar: '',
  themePreference: 'system',
  addresses: [],
  favorites: [],
  favoriteAuctions: [],
};

const DEMO_ACCOUNTS_SEED: RegisteredAccount[] = [
  {
    id: 'user-1',
    name: 'Manuel Domingos',
    email: 'manuel.domingos@gmail.com',
    phone: '+244 923 456 789',
    role: 'customer',
    isSellerActive: true,
    storeName: 'KambaTech Store',
    storeLocation: 'Luanda, Viana',
  },
];

const SEED_CONVERSATIONS: ChatConversation[] = [
  {
    id: 'conv-seed-1',
    productId: 'prod-1',
    productTitle: 'Smartphone Pro Max 5G (256GB)',
    productPrice: 680000,
    productImage: '/src/assets/images/jam_tech_place_1796720484217.jpg',
    buyerId: 'user-1',
    buyerName: 'Manuel Domingos',
    sellerId: 'seller-official',
    sellerName: 'Jamaicaplace Oficial',
    lastMessageText: 'Sim, temos em stock imediato com entrega em Luanda hoje.',
    lastMessageAt: '2026-12-09T14:25:00.000Z',
    unreadForBuyer: 0,
    unreadForSeller: 0,
    messages: [
      {
        id: 'msg-seed-1',
        conversationId: 'conv-seed-1',
        senderId: 'user-1',
        senderName: 'Manuel Domingos',
        text: 'Boa tarde! Este modelo vem selado na caixa e com garantia?',
        createdAt: '2026-12-09T14:20:00.000Z',
      },
      {
        id: 'msg-seed-2',
        conversationId: 'conv-seed-1',
        senderId: 'seller-official',
        senderName: 'Jamaicaplace Oficial',
        text: 'Sim, temos em stock imediato com entrega em Luanda hoje.',
        createdAt: '2026-12-09T14:25:00.000Z',
      },
    ],
  },
  {
    id: 'conv-seed-2',
    productId: 'prod-2',
    productTitle: 'Portátil Ultra Slim 15.6" Core i7 16GB RAM 512GB SSD',
    productPrice: 920000,
    productImage: '/src/assets/images/jam_tech_place_1796720484217.jpg',
    buyerId: 'buyer-carlos',
    buyerName: 'Carlos Mendonça',
    sellerId: 'seller-1',
    sellerName: 'KambaTech Store',
    lastMessageText: 'Olá! O portátil ainda está disponível para levantamento em Viana?',
    lastMessageAt: '2026-12-10T09:10:00.000Z',
    unreadForBuyer: 0,
    unreadForSeller: 1,
    messages: [
      {
        id: 'msg-seed-3',
        conversationId: 'conv-seed-2',
        senderId: 'buyer-carlos',
        senderName: 'Carlos Mendonça',
        text: 'Olá! O portátil ainda está disponível para levantamento em Viana?',
        createdAt: '2026-12-10T09:10:00.000Z',
      },
    ],
  },
];

function isUserSellerOf(sellerId: string, sellerName: string, user: UserProfile): boolean {
  if (!user.isAuthenticated || user.role === 'admin') return false;
  return sellerId === user.id || Boolean(user.storeName && sellerName === user.storeName);
}

const DEMO_AUTO_REPLIES = [
  'Obrigado pela sua mensagem! Sim, o artigo está disponível e podemos combinar a entrega.',
  'Olá! Confirmado, respondemos rapidamente por aqui para acertar os detalhes.',
  'Boa escolha! Se desejar, podemos avançar com a reserva ou entrega ainda hoje.',
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentViewState] = useState<string>('home');
  const [selectedPlace, setSelectedPlace] = useState<PlaceSlug | null>(null);
  const [sellTargetPlace, setSellTargetPlace] = useState<PlaceSlug | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedAuctionId, setSelectedAuctionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('register');
  const [pendingAction, setPendingAction] = useState<PendingAuthAction | null>(null);
  const [pendingContactProductId, setPendingContactProductId] = useState<string | null>(null);
  const [lastResumedFeedback, setLastResumedFeedback] = useState<ResumedAuthFeedback | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoReplyTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const popupHighlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    const unbindAudio = bindChatAudioUnlockOnce();
    return () => {
      unbindAudio();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (popupHighlightTimerRef.current) {
        clearTimeout(popupHighlightTimerRef.current);
      }
      demoReplyTimersRef.current.forEach((timerId) => clearTimeout(timerId));
      demoReplyTimersRef.current = [];
    };
  }, []);

  const scrollToPageTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch {
      window.scrollTo(0, 0);
    }
    if (
      document.scrollingElement &&
      typeof document.scrollingElement.scrollTo === 'function'
    ) {
      try {
        document.scrollingElement.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      } catch {
        document.scrollingElement.scrollTop = 0;
      }
    }
  }, []);

  const setCurrentView = useCallback(
    (view: string) => {
      setCurrentViewState(view);
      scrollToPageTop();
    },
    [scrollToPageTop]
  );

  const goToHome = useCallback(() => {
    setCartDrawerOpen(false);
    setSelectedPlace(null);
    setSellTargetPlace(null);
    setCurrentViewState('home');
    scrollToPageTop();
  }, [scrollToPageTop]);

  const [places, setPlaces] = useState<PlaceOfMarketInfo[]>(() =>
    safeReadStorage<PlaceOfMarketInfo[]>(
      isSupabaseConfigured ? 'jam_places_supabase_cache_v1' : 'jam_places_v2',
      PLACES_OF_MARKET
    )
  );

  const [products, setProducts] = useState<Product[]>(() =>
    deduplicateProducts(
      safeReadStorage<Product[]>(
        isSupabaseConfigured ? 'jam_products_supabase_cache_v1' : 'jam_products_v2',
        INITIAL_PRODUCTS
      )
    )
  );

  const [sellers, setSellers] = useState<Seller[]>(() =>
    safeReadStorage<Seller[]>('jam_sellers_v2', INITIAL_SELLERS)
  );

  const [auctions, setAuctions] = useState<Auction[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<Auction[]>('jam_auctions_v2', INITIAL_AUCTIONS)
  );

  const [cart, setCart] = useState<CartItem[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<CartItem[]>('jam_cart_v2', [])
  );

  const [favoritesState, setFavoritesState] = useState<string[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<string[]>('jam_favorites_v2', [])
  );

  const [favoriteAuctionsState, setFavoriteAuctionsState] = useState<string[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<string[]>('jam_favorite_auctions_v2', [])
  );

  const [orders, setOrders] = useState<Order[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<Order[]>('jam_orders_v2', [
          {
            id: 'JAM-2026-9841',
            userId: 'user-1',
            customerName: 'Manuel Domingos',
            email: 'manuel.domingos@gmail.com',
            phone: '+244 923 456 789',
            address: {
              street: 'Rua Major Kanhangulo 142',
              city: 'Luanda',
              province: 'Luanda',
            },
            subOrders: [
              {
                sellerId: 'seller-official',
                sellerName: 'Jamaicaplace Oficial',
                items: [
                  {
                    productId: 'prod-1',
                    title: 'Smartphone Pro Max 5G (256GB)',
                    price: 680000,
                    quantity: 1,
                    image: '/src/assets/images/jam_tech_place_1796720484217.jpg',
                    sellerId: 'seller-official',
                    sellerName: 'Jamaicaplace Oficial',
                  },
                ],
                subtotal: 680000,
                deliveryFee: 2500,
                status: 'enviado',
              },
            ],
            totalAmount: 682500,
            paymentMethod: 'multicaixa-express',
            paymentStatus: 'sandbox-teste',
            createdAt: '2026-12-05T10:30:00Z',
          },
        ])
  );

  const [reviews, setReviews] = useState<UserReview[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<UserReview[]>('jam_reviews_v2', INITIAL_REVIEWS)
  );

  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<NotificationItem[]>('jam_notifications_v2', [
      {
        id: 'notif-1',
        title: 'Licitação Vencida em "Quem Dá Mais?"',
        message: 'Parabéns! Venceu a licitação "Obra de Arte Contemporânea Angolana". Avance para o pagamento dentro do prazo.',
        timestamp: '06/12/2026 09:00',
        read: false,
        type: 'auction',
      },
    ])
  );

  const [accounts, setAccounts] = useState<RegisteredAccount[]>(() =>
    safeReadStorage<RegisteredAccount[]>('jam_accounts_v1', DEMO_ACCOUNTS_SEED)
  );

  const [currentUser, setCurrentUser] = useState<UserProfile>(() =>
    isSupabaseConfigured ? GUEST_PROFILE : safeReadStorage<UserProfile>('jam_auth_session_v3', GUEST_PROFILE)
  );

  const [conversationsState, setConversationsState] = useState<ChatConversation[]>(() =>
    isSupabaseConfigured ? [] : safeReadStorage<ChatConversation[]>('jam_chat_conversations_v1', SEED_CONVERSATIONS)
  );
  const [chatSoundEnabled, setChatSoundEnabled] = useState<boolean>(() =>
    safeReadStorage<boolean>('jam_chat_sound_v1', true)
  );
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatPopupOpen, setChatPopupOpen] = useState<boolean>(false);
  const [chatPopupMinimized, setChatPopupMinimized] = useState<boolean>(false);
  const [chatPopupHighlight, setChatPopupHighlight] = useState<boolean>(false);

  const currentViewRef = useRef(currentView);
  const activeChatIdRef = useRef(activeChatId);
  const chatPopupOpenRef = useRef(chatPopupOpen);
  const chatPopupMinimizedRef = useRef(chatPopupMinimized);
  const chatSoundEnabledRef = useRef(chatSoundEnabled);
  const currentUserRef = useRef(currentUser);
  const conversationsStateRef = useRef(conversationsState);

  currentViewRef.current = currentView;
  activeChatIdRef.current = activeChatId;
  chatPopupOpenRef.current = chatPopupOpen;
  chatPopupMinimizedRef.current = chatPopupMinimized;
  chatSoundEnabledRef.current = chatSoundEnabled;
  currentUserRef.current = currentUser;
  conversationsStateRef.current = conversationsState;

  const favorites = currentUser.isAuthenticated ? favoritesState : [];
  const favoriteAuctions = currentUser.isAuthenticated ? favoriteAuctionsState : [];

  const [userRole, setUserRoleState] = useState<'customer' | 'seller' | 'admin'>(
    currentUser.isAuthenticated ? currentUser.role || 'customer' : 'customer'
  );
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    let savedGuestTheme: ThemePreference | null = null;
    try {
      const raw = localStorage.getItem('jam_theme_pref');
      if (raw === 'day' || raw === 'night' || raw === 'system') {
        savedGuestTheme = raw;
      }
    } catch {
      savedGuestTheme = null;
    }
    return currentUser.isAuthenticated ? currentUser.themePreference : savedGuestTheme || 'system';
  });

  const setUserRole = (role: 'customer' | 'seller' | 'admin') => {
    if (currentUser.role === 'admin' || role === 'admin') return;
    if (isSupabaseConfigured && role !== currentUser.role) return;
    setUserRoleState(role);
    setCurrentUser((prev) => ({ ...prev, role }));
  };

  // Theme Sync (with OS media listener when 'system')
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (isDark: boolean) => {
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const update = () => {
      if (themePreference === 'night') applyTheme(true);
      else if (themePreference === 'day') applyTheme(false);
      else applyTheme(mediaQuery.matches);
    };

    update();
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, [themePreference]);

  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
    try {
      localStorage.setItem('jam_theme_pref', pref);
    } catch {
      // Ignore storage access errors
    }
    if (currentUser.isAuthenticated) {
      setCurrentUser((prev) => ({ ...prev, themePreference: pref }));
    }
  };

  // Sync LocalStorage safely (separate cache keys in Supabase mode vs DEMO MODE)
  useEffect(() => {
    safeWriteStorage(
      isSupabaseConfigured ? 'jam_places_supabase_cache_v1' : 'jam_places_v2',
      places
    );
  }, [places]);
  useEffect(() => {
    safeWriteStorage(
      isSupabaseConfigured ? 'jam_products_supabase_cache_v1' : 'jam_products_v2',
      products
    );
  }, [products]);
  useEffect(() => { safeWriteStorage('jam_sellers_v2', sellers); }, [sellers]);
  useEffect(() => { safeWriteStorage('jam_auctions_v2', auctions); }, [auctions]);
  useEffect(() => { safeWriteStorage('jam_cart_v2', cart); }, [cart]);
  useEffect(() => { safeWriteStorage('jam_favorites_v2', favoritesState); }, [favoritesState]);
  useEffect(() => { safeWriteStorage('jam_favorite_auctions_v2', favoriteAuctionsState); }, [favoriteAuctionsState]);
  useEffect(() => { safeWriteStorage('jam_orders_v2', orders); }, [orders]);
  useEffect(() => { safeWriteStorage('jam_reviews_v2', reviews); }, [reviews]);
  useEffect(() => { safeWriteStorage('jam_notifications_v2', notifications); }, [notifications]);
  useEffect(() => { safeWriteStorage('jam_accounts_v1', accounts); }, [accounts]);
  useEffect(() => { safeWriteStorage('jam_auth_session_v3', currentUser); }, [currentUser]);
  useEffect(() => { if (!isSupabaseConfigured) safeWriteStorage('jam_chat_conversations_v1', conversationsState); }, [conversationsState]);
  useEffect(() => { safeWriteStorage('jam_chat_sound_v1', chatSoundEnabled); }, [chatSoundEnabled]);

  const refreshProducts = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    const res = await fetchProductsFromSupabase();
    if (res.success && res.data) {
      setProducts(res.data);
    } else if (res.error) {
      console.error('[Jamaicaplace] Falha ao sincronizar produtos com Supabase:', res.error);
    }
  }, []);

  // Sync shared catalog (Supabase Realtime + focus/visibility/view refresh)
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    void refreshProducts();
    void fetchPlacesFromSupabase().then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        setPlaces(res.data);
      }
    });

    const unsubscribeRealtime = subscribeToProductsRealtime({
      onUpsert: (incomingProduct) => {
        setProducts((prev) => sortProductsByNewest(upsertProductInList(prev, incomingProduct)));
      },
      onDelete: (deletedId) => {
        setProducts((prev) => prev.filter((p) => p.id !== deletedId));
      },
    });

    const handleFocusOrVisibility = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void refreshProducts();
      }
    };

    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);

    return () => {
      unsubscribeRealtime();
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
    };
  }, [refreshProducts]);

  // Refresh catalog whenever entering marketplace or admin views
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    if (['admin', 'places', 'explore', 'sell', 'home'].includes(currentView)) {
      void refreshProducts();
    }
  }, [currentView, refreshProducts]);

  // Auction lifecycle checker (scheduled -> active, active -> ended, payment deadline -> payment_expired)
  useEffect(() => {
    const checkAuctions = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const now = new Date();
      setAuctions((prevAuctions) => {
        let changed = false;
        const next = prevAuctions.map((auc) => {
          if (auc.status === 'SCHEDULED' && new Date(auc.startTime) <= now && new Date(auc.endTime) > now) {
            changed = true;
            return { ...auc, status: 'ACTIVE' as AuctionStatus };
          }
          if (auc.status === 'ACTIVE' && new Date(auc.endTime) <= now) {
            changed = true;
            if (auc.bids && auc.bids.length > 0) {
              const sortedBids = [...auc.bids].sort((a, b) => {
                if (b.amount !== a.amount) return b.amount - a.amount;
                return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
              });
              const winningBid = sortedBids[0];
              const deadline = new Date(now.getTime() + auc.paymentDeadlineHours * 3600000).toISOString();

              setNotifications((nPrev) => [
                {
                  id: `notif-${Date.now()}-${Math.random()}`,
                  title: 'Licitação Encerrada ("Quem Dá Mais?")',
                  message: `A licitação "${auc.title}" terminou. Vencedor: ${winningBid.userName} (${winningBid.amount.toLocaleString()} Kz).`,
                  timestamp: new Date().toLocaleString(),
                  read: false,
                  type: 'auction',
                },
                ...nPrev,
              ]);

              return {
                ...auc,
                status: 'ENDED' as AuctionStatus,
                winnerId: winningBid.userId,
                winnerName: winningBid.userName,
                paymentDeadlineTimestamp: deadline,
              };
            }
            return { ...auc, status: 'ENDED_NO_WINNER' as AuctionStatus };
          }
          if (auc.status === 'ENDED' && auc.paymentDeadlineTimestamp && new Date(auc.paymentDeadlineTimestamp) <= now) {
            changed = true;
            return { ...auc, status: 'PAYMENT_EXPIRED' as AuctionStatus };
          }
          return auc;
        });
        return changed ? next : prevAuctions;
      });
    };

    const intervalMs = currentView === 'auctions' ? 1000 : 5000;
    const timer = setInterval(checkAuctions, intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAuctions();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentView]);

  const addToCart = (product: Product, quantity: number = 1) => {
    if (currentUser.role === 'admin') return { success: false, message: 'Contas administrativas não podem realizar compras.' };
    if (product.stock <= 0) {
      showToast('Este artigo está esgotado.');
      return { success: false, message: 'Artigo sem stock disponível.' };
    }

    const existing = cart.find((item) => item.product.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty + quantity > product.stock) {
      showToast(`Stock máximo disponível: ${product.stock} unidades.`);
      return { success: false, message: `Stock máximo disponível: ${product.stock}` };
    }

    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) {
      void supabase.from('cart_items').upsert({ user_id: currentUser.id, product_id: product.id, quantity: currentQty + quantity }, { onConflict: 'user_id,product_id' });
    }
    setCart((prev) => {
      const found = prev.find((item) => item.product.id === product.id);
      if (found) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { product, quantity }];
    });
    showToast(`${product.title} adicionado ao carrinho`);
    return { success: true, message: 'Adicionado ao carrinho' };
  };

  const removeFromCart = (productId: string) => {
    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) void supabase.from('cart_items').delete().eq('user_id', currentUser.id).eq('product_id', productId);
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) { removeFromCart(productId); return; }
    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) {
      const product = products.find((item) => item.id === productId);
      if (product) void supabase.from('cart_items').upsert({ user_id: currentUser.id, product_id: productId, quantity: Math.min(quantity, product.stock) }, { onConflict: 'user_id,product_id' });
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          const capped = Math.min(quantity, item.product.stock);
          return { ...item, quantity: capped };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) void supabase.from('cart_items').delete().eq('user_id', currentUser.id);
    setCart([]);
  };

  const openAuthModal = useCallback(
    (mode: AuthMode = 'register', action: PendingAuthAction | null = null) => {
      if (action !== undefined) {
        setPendingAction(action);
      }
      setAuthModalMode(mode);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setPendingAction(null);
  }, []);

  const requireAuth = useCallback(
    (action: PendingAuthAction): boolean => {
      if (currentUser.isAuthenticated) {
        return true;
      }
      setPendingAction(action);
      setAuthModalMode('register');
      setAuthModalOpen(true);
      return false;
    },
    [currentUser.isAuthenticated]
  );

  const clearResumedFeedback = useCallback(() => {
    setLastResumedFeedback(null);
  }, []);

  const toggleFavorite = (productId: string) => {
    if (currentUser.role === 'admin') { showToast('Contas administrativas não utilizam favoritos de cliente.'); return; }
    if (
      !requireAuth({
        type: 'toggle-favorite-product',
        productId,
        label: 'Guardar produto nos favoritos',
      })
    ) {
      return;
    }
    const isFav = favoritesState.includes(productId);
    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) {
      if (isFav) void supabase.from('favorites').delete().eq('user_id', currentUser.id).eq('product_id', productId);
      else void supabase.from('favorites').insert({ user_id: currentUser.id, product_id: productId });
    }
    setFavoritesState((prev) =>
      isFav ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(isFav ? 'Removido dos favoritos' : 'Guardado nos favoritos');
  };

  const toggleFavoriteAuction = (auctionId: string) => {
    if (currentUser.role === 'admin') { showToast('Contas administrativas não utilizam favoritos de cliente.'); return; }
    if (
      !requireAuth({
        type: 'toggle-favorite-auction',
        auctionId,
        label: 'Acompanhar licitação nos favoritos',
      })
    ) {
      return;
    }
    const isFav = favoriteAuctionsState.includes(auctionId);
    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) {
      if (isFav) void supabase.from('auction_favorites').delete().eq('user_id', currentUser.id).eq('auction_id', auctionId);
      else void supabase.from('auction_favorites').insert({ user_id: currentUser.id, auction_id: auctionId });
    }
    setFavoriteAuctionsState((prev) =>
      isFav ? prev.filter((id) => id !== auctionId) : [...prev, auctionId]
    );
    showToast(isFav ? 'Licitação removida dos favoritos' : 'Licitação guardada nos favoritos');
  };

  const addProduct = useCallback(
    async (
      productData: Omit<Product, 'id' | 'createdAt'>
    ): Promise<SyncResult<Product>> => {
      const uniqueSuffix = Math.random().toString(36).slice(2, 7);
      const newProduct: Product = {
        ...productData,
        id: `prod-${Date.now()}-${uniqueSuffix}`,
        createdAt: new Date().toISOString(),
        status: productData.status ?? 'published',
        active: productData.active ?? true,
      };

      if (isSupabaseConfigured) {
        const res = await upsertProductInSupabase(newProduct);
        if (!res.success || !res.data) {
          console.error('[Jamaicaplace] Erro ao guardar artigo no Supabase:', res.error);
          showToast(
            'Não foi possível sincronizar o artigo com o servidor. Verifique a ligação e tente novamente.'
          );
          return { success: false, error: res.error || 'Falha ao guardar no Supabase.' };
        }
        const savedProduct = res.data;
        setProducts((prev) => sortProductsByNewest(upsertProductInList(prev, savedProduct)));
        showToast('Artigo publicado com sucesso!');
        return { success: true, data: savedProduct };
      }

      setProducts((prev) => sortProductsByNewest(upsertProductInList(prev, newProduct)));
      showToast('Artigo publicado com sucesso!');
      return { success: true, data: newProduct };
    },
    [showToast]
  );

  const updateProduct = useCallback(
    async (updated: Product): Promise<SyncResult<Product>> => {
      const normalized: Product = {
        ...updated,
        status: updated.status ?? 'published',
        active: updated.active ?? true,
      };

      if (isSupabaseConfigured) {
        const res = await upsertProductInSupabase(normalized);
        if (!res.success || !res.data) {
          console.error('[Jamaicaplace] Erro ao atualizar artigo no Supabase:', res.error);
          showToast('Erro ao atualizar o artigo no servidor.');
          return { success: false, error: res.error || 'Falha ao atualizar no Supabase.' };
        }
        const savedProduct = res.data;
        setProducts((prev) => sortProductsByNewest(upsertProductInList(prev, savedProduct)));
        showToast('Artigo atualizado.');
        return { success: true, data: savedProduct };
      }

      setProducts((prev) => sortProductsByNewest(upsertProductInList(prev, normalized)));
      showToast('Artigo atualizado.');
      return { success: true, data: normalized };
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<SyncResult> => {
      if (isSupabaseConfigured) {
        const res = await deleteProductInSupabase(productId);
        if (!res.success) {
          console.error('[Jamaicaplace] Erro ao remover artigo no Supabase:', res.error);
          showToast('Erro ao remover o artigo do servidor.');
          return { success: false, error: res.error || 'Falha ao remover no Supabase.' };
        }
      }

      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast('Artigo removido.');
      return { success: true };
    },
    [showToast]
  );

  const activateSellerAccount = async (storeName: string, storeLocation: string): Promise<SyncResult<UserProfile>> => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('activate_seller_account', { p_store_name: storeName.trim(), p_location: storeLocation.trim() || 'Luanda' });
      if (error) { showToast(error.message); return { success: false, error: error.message }; }
      const { data } = await supabase.auth.getUser();
      if (!data.user) return { success: false, error: 'Sessão não encontrada.' };
      const user = await buildSupabaseProfile(data.user);
      setCurrentUser(user); setUserRoleState(user.role); showToast('Conta de vendedor ativada e sincronizada!');
      return { success: true, data: user };
    }
    setCurrentUser((prev) => ({ ...prev, isSellerActive: true, storeName, storeLocation, role: prev.role === 'admin' ? 'admin' : 'seller' }));
    if (userRole === 'customer') setUserRoleState('seller');
    setSellers((prev) => prev.some((item) => item.id === currentUser.id) ? prev : [...prev, {
      id: currentUser.id, name: currentUser.name, storeName, avatar: '', rating: 5, reviewsCount: 0,
      location: storeLocation, isOfficial: false, joinedDate: 'Dez 2026', phone: currentUser.phone, email: currentUser.email,
    }]);
    showToast('Conta de vendedor ativada!'); return { success: true };
  };

  const addPlace = (place: Omit<PlaceOfMarketInfo, 'order'>) => {
    setPlaces((prev) => {
      const nextPlace: PlaceOfMarketInfo = { ...place, order: prev.length + 1 };
      if (isSupabaseConfigured) {
        void upsertPlaceInSupabase(nextPlace);
      }
      return [...prev, nextPlace];
    });
    showToast(`Place "${place.name}" criado.`);
  };

  const updatePlace = (updated: PlaceOfMarketInfo) => {
    setPlaces((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
    if (isSupabaseConfigured) {
      void upsertPlaceInSupabase(updated);
    }
    showToast(`Place "${updated.name}" atualizado.`);
  };

  const togglePlaceActive = (slug: PlaceSlug) => {
    setPlaces((prev) =>
      prev.map((p) => {
        if (p.slug !== slug) return p;
        const toggled = { ...p, active: !p.active };
        if (isSupabaseConfigured) {
          void upsertPlaceInSupabase(toggled);
        }
        return toggled;
      })
    );
  };

  const createAuction = async (data: Omit<Auction, 'id' | 'currentBid' | 'bidsCount' | 'createdAt' | 'bids'>): Promise<SyncResult<Auction>> => {
    if (isSupabaseConfigured) {
      const result = await createAuctionInSupabase(data);
      if (!result.success || !result.data) { showToast(result.error || 'Não foi possível criar a licitação.'); return result; }
      setAuctions((prev) => [result.data!, ...prev.filter((item) => item.id !== result.data!.id)]);
      showToast('Licitação publicada em "Quem Dá Mais?"'); return result;
    }
    const auction: Auction = { ...data, id: `auc-${Date.now()}`, currentBid: data.startingPrice, bidsCount: 0, createdAt: new Date().toISOString(), bids: [] };
    setAuctions((prev) => [auction, ...prev]); showToast('Licitação publicada em "Quem Dá Mais?"'); return { success: true, data: auction };
  };

  const executeBidForUser = useCallback(
    (auctionId: string, amount: number, actor: Pick<UserProfile, 'id' | 'name'>) => {
      const auction = auctions.find((a) => a.id === auctionId);
      if (!auction) return { success: false, message: 'Licitação não encontrada.' };
      if (auction.status !== 'ACTIVE') return { success: false, message: 'Esta licitação não está ativa.' };
      if (new Date(auction.endTime).getTime() <= Date.now()) {
        return { success: false, message: 'O prazo desta licitação já terminou.' };
      }

      const minRequired = auction.bidsCount === 0 ? auction.startingPrice : auction.currentBid + auction.minIncrement;
      if (amount < minRequired) {
        return { success: false, message: `A oferta mínima exigida é de ${minRequired.toLocaleString()} Kz.` };
      }

      const previousLeaderId = auction.winnerId;

      const newBid = {
        id: `b-${Date.now()}`,
        auctionId,
        userId: actor.id,
        userName: actor.name,
        amount,
        timestamp: new Date().toISOString(),
      };

      setAuctions((prev) =>
        prev.map((a) =>
          a.id === auctionId
            ? {
                ...a,
                currentBid: amount,
                bidsCount: a.bidsCount + 1,
                winnerName: actor.name,
                winnerId: actor.id,
                bids: [newBid, ...a.bids],
              }
            : a
        )
      );

      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: previousLeaderId && previousLeaderId !== actor.id
            ? 'Nova Oferta Registada em "Quem Dá Mais?"'
            : 'Oferta Aceite em "Quem Dá Mais?"',
          message: `A sua oferta de ${amount.toLocaleString()} Kz em "${auction.title}" é agora a maior oferta.`,
          timestamp: new Date().toLocaleString(),
          read: false,
          type: 'auction',
        },
        ...prev,
      ]);

      showToast(`Oferta de ${amount.toLocaleString()} Kz registada!`);
      return { success: true, message: 'Oferta colocada com sucesso!' };
    },
    [auctions, showToast]
  );

  const placeBid = async (auctionId: string, amount: number): Promise<{ success: boolean; message: string }> => {
    if (!requireAuth({ type: 'place-bid', auctionId, amount, label: `Confirmar oferta de ${amount.toLocaleString('pt-AO')} Kz em "Quem Dá Mais?"` })) {
      return { success: false, message: 'Cria uma conta ou inicia sessão para licitar.' };
    }
    if (isSupabaseConfigured) {
      const result = await placeBidInSupabase(auctionId, amount);
      if (!result.success) return { success: false, message: result.error || 'A oferta foi recusada.' };
      const fresh = await fetchAuctionsFromSupabase(); if (fresh.success && fresh.data) setAuctions(fresh.data);
      showToast(`Oferta de ${amount.toLocaleString()} Kz registada!`);
      return { success: true, message: 'Oferta colocada com sucesso!' };
    }
    return executeBidForUser(auctionId, amount, currentUser);
  };

  const updateAuctionStatus = async (auctionId: string, status: AuctionStatus): Promise<SyncResult> => {
    if (isSupabaseConfigured) {
      const result = await updateAuctionStatusInSupabase(auctionId, status);
      if (!result.success) { showToast(result.error || 'Não foi possível alterar a licitação.'); return result; }
      const fresh = await fetchAuctionsFromSupabase(); if (fresh.success && fresh.data) setAuctions(fresh.data);
    } else setAuctions((prev) => prev.map((item) => item.id === auctionId ? { ...item, status } : item));
    showToast(`Estado da licitação alterado para ${status}.`); return { success: true };
  };

  const markAuctionPaid = async (auctionId: string): Promise<SyncResult> => {
    if (isSupabaseConfigured) {
      const result = await confirmAuctionDemoPaymentInSupabase(auctionId);
      if (!result.success) { showToast(result.error || 'A liquidação não foi aceite.'); return result; }
      const fresh = await fetchAuctionsFromSupabase(); if (fresh.success && fresh.data) setAuctions(fresh.data);
    } else setAuctions((prev) => prev.map((item) => item.id === auctionId ? { ...item, status: 'COMPLETED' } : item));
    setNotifications((prev) => [{ id: `notif-${Date.now()}`, title: 'Pagamento de Licitação Registado (Sandbox)',
      message: 'A liquidação da licitação foi registada em modo de teste.', timestamp: new Date().toLocaleString(),
      read: false, type: 'auction' }, ...prev]);
    return { success: true };
  };

  const createOrder = async (orderData: Omit<Order, 'id' | 'createdAt' | 'paymentStatus'>): Promise<{ success: boolean; order?: Order; message?: string }> => {
    if (currentUser.role === 'admin') return { success: false, message: 'Contas administrativas não podem efetuar compras.' };
    if (isSupabaseConfigured) {
      if (!currentUser.isAuthenticated) return { success: false, message: 'Inicia sessão para concluir a encomenda.' };
      const delivery = [orderData.address.street, orderData.address.city, orderData.address.province].filter(Boolean).join(', ');
      const result = await createDemoOrderInSupabase(cart, delivery, orderData.address.notes || '');
      if (!result.success || !result.data) return { success: false, message: result.error || 'Não foi possível concluir a encomenda.' };
      const order = { ...result.data, customerName: orderData.customerName, email: orderData.email, phone: orderData.phone, address: orderData.address, paymentMethod: orderData.paymentMethod };
      setCart([]);
      const [freshProducts, freshOrders] = await Promise.all([fetchProductsFromSupabase(), fetchOrdersFromSupabase()]);
      if (freshProducts.success && freshProducts.data) setProducts(freshProducts.data);
      if (freshOrders.success && freshOrders.data) setOrders(freshOrders.data);
      setNotifications((prev) => [{ id: `notif-${Date.now()}`, title: 'Pedido Registado (Ambiente Sandbox)',
        message: `O pedido ${order.id} foi registado em modo de teste.`, timestamp: new Date().toLocaleString(), read: false, type: 'order' }, ...prev]);
      return { success: true, order };
    }
    for (const item of cart) {
      const live = products.find((p) => p.id === item.product.id);
      if (live && item.quantity > live.stock) return { success: false, message: `Stock insuficiente para "${item.product.title}". Disponível: ${live.stock}.` };
    }
    const groups = new Map<string, { sellerName: string; items: OrderItem[]; subtotal: number }>();
    cart.forEach((item) => {
      const sid = item.product.sellerId, name = item.product.sellerName;
      if (!groups.has(sid)) groups.set(sid, { sellerName: name, items: [], subtotal: 0 });
      const group = groups.get(sid)!;
      group.items.push({ productId: item.product.id, title: item.product.title, price: item.product.price, quantity: item.quantity,
        image: item.product.images[0] || '', sellerId: sid, sellerName: name });
      group.subtotal += item.product.price * item.quantity;
    });
    const subOrders = Array.from(groups.entries()).map(([sellerId, group]) => ({ sellerId, sellerName: group.sellerName,
      items: group.items, subtotal: group.subtotal, deliveryFee: 2500, status: 'aguardando-pagamento' as OrderStatus }));
    const order: Order = { ...orderData, id: `JAM-2026-${Math.floor(1000 + Math.random()*9000)}`, subOrders, paymentStatus: 'sandbox-teste', createdAt: new Date().toISOString() };
    setOrders((prev) => [order, ...prev]); setCart([]);
    return { success: true, order };
  };

  const updateOrderStatus = async (orderId: string, sellerId: string, status: OrderStatus): Promise<SyncResult> => {
    if (isSupabaseConfigured && supabase) {
      const statusMap: Record<string, string> = {
        'aguardando-pagamento': 'pending_confirmation',
        pago: 'confirmed',
        'em-preparacao': 'processing',
        enviado: 'shipped',
        entregue: 'delivered',
        cancelado: 'cancelled',
      };
      const { error } = await supabase.rpc('update_seller_order_status', {
        p_order_id: orderId, p_seller_id: sellerId, p_status: statusMap[status] || 'processing',
      });
      if (error) { showToast(error.message); return { success: false, error: error.message }; }
      const refreshed = await fetchOrdersFromSupabase();
      if (refreshed.success && refreshed.data) setOrders(refreshed.data);
      showToast(`Estado do envio atualizado para "${status}".`);
      return { success: true };
    }
    setOrders((prev) => prev.map((order) => order.id === orderId ? {
      ...order, subOrders: order.subOrders.map((sub) => sub.sellerId === sellerId ? { ...sub, status } : sub),
    } : order));
    showToast(`Estado do envio atualizado para "${status}".`);
    return { success: true };
  };

  const addReview = (reviewData: Omit<UserReview, 'id' | 'date'>) => {
    const newReview: UserReview = { ...reviewData, id: `rev-${Date.now()}`, date: new Date().toISOString().split('T')[0] };
    const client = supabase;
    if (isSupabaseConfigured && client && currentUser.isAuthenticated) {
      void client.from('product_reviews').upsert({
        product_id: reviewData.productId, user_id: currentUser.id, user_name: reviewData.userName,
        rating: reviewData.rating, comment: reviewData.comment || '',
      }, { onConflict: 'product_id,user_id' }).then(({ error }) => {
        if (error) showToast('Não foi possível guardar a avaliação no servidor: ' + error.message);
        else void client.from('product_reviews').select('*').eq('product_id', reviewData.productId).order('created_at', { ascending: false }).then(({ data }) => {
          if (data) setReviews((prev) => [
            ...prev.filter((item) => item.productId !== reviewData.productId),
            ...data.map((item) => ({ id: String(item.id), productId: String(item.product_id), userId: String(item.user_id),
              userName: String(item.user_name), rating: Number(item.rating), comment: String(item.comment || ''),
              date: new Date(String(item.created_at)).toISOString().split('T')[0] })),
          ]);
        });
      });
    } else setReviews((prev) => [newReview, ...prev]);
    showToast('Avaliação publicada!');
  };

  const markNotificationAsRead = (id: string) => {
    if (!currentUser.isAuthenticated) return;
    if (isSupabaseConfigured && supabase) void supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id).eq('user_id', currentUser.id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    if (!currentUser.isAuthenticated) return;
    if (isSupabaseConfigured && supabase) void supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', currentUser.id).is('read_at', null);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    if (isSupabaseConfigured && supabase && currentUser.isAuthenticated) {
      const profileUpdates: Record<string, string | null> = {};
      if (updates.name !== undefined) profileUpdates.display_name = updates.name.trim();
      if (updates.phone !== undefined) profileUpdates.phone = updates.phone.trim() || null;
      if (updates.avatar !== undefined) profileUpdates.avatar_url = updates.avatar || null;
      if (Object.keys(profileUpdates).length) {
        void supabase.from('profiles').update(profileUpdates).eq('id', currentUser.id).then(({ error }) => {
          if (error) showToast('Não foi possível atualizar o perfil no servidor: ' + error.message);
        });
      }
      if (updates.email && updates.email !== currentUser.email) {
        void supabase.auth.updateUser({ email: updates.email.trim() }).then(({ error }) => {
          if (error) showToast('Não foi possível atualizar o email: ' + error.message);
          else showToast('Enviámos uma confirmação para o novo email.');
        });
      }
    }
    setCurrentUser((prev) => ({ ...prev, ...updates }));
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              name: updates.name ?? acc.name,
              email: updates.email ?? acc.email,
              phone: updates.phone ?? acc.phone,
            }
          : acc
      )
    );
    showToast('Perfil atualizado!');
  };

  const pulseChatPopupHighlight = useCallback(() => {
    setChatPopupHighlight(true);
    if (popupHighlightTimerRef.current) {
      clearTimeout(popupHighlightTimerRef.current);
    }
    popupHighlightTimerRef.current = setTimeout(() => {
      setChatPopupHighlight(false);
      popupHighlightTimerRef.current = null;
    }, 3200);
  }, []);

  const markConversationAsRead = useCallback((conversationId: string) => {
    const actor = currentUserRef.current;
    if (!actor.isAuthenticated || actor.role === 'admin') return;
    const conversation = conversationsStateRef.current.find((item) => item.id === conversationId);
    if (!conversation) return;

    if (isSupabaseConfigured) {
      void markMarketplaceConversationRead(conversationId, actor, conversation);
    }

    setConversationsState((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const isBuyer = conv.buyerId === actor.id;
        const isSeller = isUserSellerOf(conv.sellerId, conv.sellerName, actor);
        const nextBuyerUnread = isBuyer ? 0 : conv.unreadForBuyer;
        const nextSellerUnread = isSeller ? 0 : conv.unreadForSeller;
        if (nextBuyerUnread === conv.unreadForBuyer && nextSellerUnread === conv.unreadForSeller) {
          return conv;
        }
        return { ...conv, unreadForBuyer: nextBuyerUnread, unreadForSeller: nextSellerUnread };
      })
    );
  }, []);

  const notifyIncomingChatMessage = useCallback(
    (conversationId: string) => {
      const actor = currentUserRef.current;
      if (!actor.isAuthenticated) return;

      const isFocusedInMessagesThread =
        typeof document !== 'undefined' &&
        !document.hidden &&
        currentViewRef.current === 'messages' &&
        activeChatIdRef.current === conversationId;

      const isFocusedInExpandedWidget =
        typeof document !== 'undefined' &&
        !document.hidden &&
        chatPopupOpenRef.current &&
        !chatPopupMinimizedRef.current &&
        activeChatIdRef.current === conversationId;

      if (!isFocusedInMessagesThread && !isFocusedInExpandedWidget) {
        playChatNotificationSound(chatSoundEnabledRef.current);
      }

      if (currentViewRef.current !== 'messages') {
        if (!chatPopupOpenRef.current) {
          setActiveChatId(conversationId);
        }
        pulseChatPopupHighlight();
      }
    },
    [pulseChatPopupHighlight]
  );

  // Sync chat conversations & mute preference across browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!isSupabaseConfigured && event.key === 'jam_products_v2' && event.newValue) {
        try {
          const parsedProducts = JSON.parse(event.newValue) as Product[];
          if (Array.isArray(parsedProducts)) {
            setProducts(sortProductsByNewest(deduplicateProducts(parsedProducts)));
          }
        } catch {
          // Ignore malformed value
        }
      }
      if (!isSupabaseConfigured && event.key === 'jam_places_v2' && event.newValue) {
        try {
          const parsedPlaces = JSON.parse(event.newValue) as PlaceOfMarketInfo[];
          if (Array.isArray(parsedPlaces)) {
            setPlaces(parsedPlaces);
          }
        } catch {
          // Ignore malformed value
        }
      }
      if (event.key === 'jam_chat_sound_v1' && event.newValue) {
        try {
          setChatSoundEnabled(Boolean(JSON.parse(event.newValue)));
        } catch {
          // Ignore malformed value
        }
      }
      if (!isSupabaseConfigured && event.key === 'jam_chat_conversations_v1' && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as ChatConversation[];
          if (!Array.isArray(parsed)) return;
          const actor = currentUserRef.current;
          setConversationsState((prev) => {
            if (actor.isAuthenticated) {
              const incomingConv = parsed.find((nextConv) => {
                const prevConv = prev.find((c) => c.id === nextConv.id);
                const nextUnread =
                  (nextConv.buyerId === actor.id ? nextConv.unreadForBuyer : 0) +
                  (isUserSellerOf(nextConv.sellerId, nextConv.sellerName, actor)
                    ? nextConv.unreadForSeller
                    : 0);
                const prevUnread = prevConv
                  ? (prevConv.buyerId === actor.id ? prevConv.unreadForBuyer : 0) +
                    (isUserSellerOf(prevConv.sellerId, prevConv.sellerName, actor)
                      ? prevConv.unreadForSeller
                      : 0)
                  : 0;
                return nextUnread > prevUnread;
              });
              if (incomingConv) {
                setTimeout(() => notifyIncomingChatMessage(incomingConv.id), 0);
              }
            }
            return parsed;
          });
        } catch {
          // Ignore malformed storage payload
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [notifyIncomingChatMessage]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    if (!currentUser.isAuthenticated || currentUser.role === 'admin') {
      setConversationsState([]);
      return;
    }

    let disposed = false;
    const refreshChats = async () => {
      const result = await fetchMarketplaceConversations();
      if (disposed || !result.success || !result.data) {
        if (!disposed && result.error) console.error('[Jamaicaplace] Falha ao carregar conversas:', result.error);
        return;
      }

      const previous = conversationsStateRef.current;
      const incoming = result.data.find((next) => {
        const old = previous.find((item) => item.id === next.id);
        const unread = next.buyerId === currentUser.id
          ? next.unreadForBuyer
          : next.sellerId === currentUser.id ? next.unreadForSeller : 0;
        const wasUnread = old
          ? (old.buyerId === currentUser.id ? old.unreadForBuyer : old.sellerId === currentUser.id ? old.unreadForSeller : 0)
          : 0;
        return unread > wasUnread;
      });

      setConversationsState(result.data);
      if (incoming) {
        setTimeout(() => {
          if (!disposed) notifyIncomingChatMessage(incoming.id);
        }, 0);
      }
    };

    void refreshChats();
    const unsubscribe = subscribeToMarketplaceChat(() => { void refreshChats(); });
    const onFocus = () => {
      if (document.visibilityState === 'visible') void refreshChats();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      disposed = true;
      unsubscribe();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [currentUser.id, currentUser.isAuthenticated, currentUser.role, notifyIncomingChatMessage]);

  const toggleChatSound = useCallback(() => {
    unlockChatAudio();
    setChatSoundEnabled((prev) => {
      const next = !prev;
      showToast(next ? 'Som de notificações de chat ativado.' : 'Som de notificações de chat silenciado.');
      return next;
    });
  }, [showToast]);

  const openProductChatForUser = useCallback(
    async (product: Product, actor: UserProfile) => {
      unlockChatAudio();

      if (actor.role === 'admin') {
        showToast('As conversas do mercado são utilizadas apenas por compradores e vendedores.');
        return;
      }

      if (isUserSellerOf(product.sellerId, product.sellerName, actor)) {
        const ownConv = conversationsState.find((c) => c.productId === product.id);
        if (ownConv) {
          setActiveChatId(ownConv.id);
          setChatPopupOpen(true);
          setChatPopupMinimized(false);
          markConversationAsRead(ownConv.id);
        } else {
          showToast('Este anúncio pertence à sua loja. A abrir Mensagens...');
          setCurrentView('messages');
        }
        return;
      }

      if (isSupabaseConfigured) {
        const result = await createMarketplaceConversation(product, actor);
        if (!result.success || !result.data) {
          showToast(result.error || 'Não foi possível iniciar a conversa.');
          return;
        }
        setConversationsState((prev) => [
          result.data!,
          ...prev.filter((item) => item.id !== result.data!.id),
        ]);
        setActiveChatId(result.data.id);
        setChatPopupOpen(true);
        setChatPopupMinimized(false);
        return;
      }

      const existing = conversationsState.find(
        (c) => c.productId === product.id && c.buyerId === actor.id
      );
      if (existing) {
        setActiveChatId(existing.id);
        setChatPopupOpen(true);
        setChatPopupMinimized(false);
        markConversationAsRead(existing.id);
        return;
      }

      const newConvId = 'conv-' + Date.now();
      const newConversation: ChatConversation = {
        id: newConvId,
        productId: product.id,
        productTitle: product.title,
        productPrice: product.price,
        productImage: product.images[0] || '',
        buyerId: actor.id,
        buyerName: actor.name,
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        lastMessageText: 'Conversa iniciada sobre ' + product.title,
        lastMessageAt: new Date().toISOString(),
        unreadForBuyer: 0,
        unreadForSeller: 0,
        messages: [],
      };

      setConversationsState((prev) => [newConversation, ...prev]);
      setActiveChatId(newConvId);
      setChatPopupOpen(true);
      setChatPopupMinimized(false);
    },
    [conversationsState, markConversationAsRead, setCurrentView, showToast]
  );

  const openProductChat = useCallback(
    (product: Product) => {
      if (
        !requireAuth({
          type: 'open-contact-seller',
          productId: product.id,
          label: `Enviar mensagem para ${product.sellerName}`,
        })
      ) {
        return;
      }
      openProductChatForUser(product, currentUser);
    },
    [currentUser, openProductChatForUser, requireAuth]
  );

  const openConversationInPopup = useCallback(
    (conversationId: string) => {
      unlockChatAudio();
      setActiveChatId(conversationId);
      setChatPopupOpen(true);
      setChatPopupMinimized(false);
      markConversationAsRead(conversationId);
    },
    [markConversationAsRead]
  );

  const selectMessagesConversation = useCallback(
    (conversationId: string | null) => {
      unlockChatAudio();
      setActiveChatId(conversationId);
      if (conversationId) {
        markConversationAsRead(conversationId);
      }
    },
    [markConversationAsRead]
  );

  const closeChatPopup = useCallback(() => {
    setChatPopupOpen(false);
    setChatPopupMinimized(true);
    setChatPopupHighlight(false);
  }, []);

  const openChatWidget = useCallback(() => {
    unlockChatAudio();
    if (
      !requireAuth({
        type: 'open-chat-widget',
        label: 'Abrir as suas mensagens e conversas',
      })
    ) {
      return;
    }
    setChatPopupOpen(true);
    setChatPopupMinimized(false);
    setChatPopupHighlight(false);
    if (activeChatIdRef.current) {
      markConversationAsRead(activeChatIdRef.current);
    }
  }, [markConversationAsRead, requireAuth]);

  const toggleMinimizeChatPopup = useCallback(() => {
    unlockChatAudio();
    setChatPopupOpen((prev) => {
      const next = !prev;
      setChatPopupMinimized(!next);
      if (next && activeChatIdRef.current) {
        markConversationAsRead(activeChatIdRef.current);
      }
      return next;
    });
  }, [markConversationAsRead]);

  const sendChatMessage = useCallback(
    async (conversationId: string, rawText: string) => {
      const actor = currentUserRef.current;
      if (!actor.isAuthenticated) {
        return { success: false, message: 'Inicie sessão para enviar mensagens.' };
      }
      if (actor.role === 'admin') {
        return { success: false, message: 'A administração acompanha conversas no painel ADM; não participa no chat de comprador e vendedor.' };
      }
      const cleanText = rawText.trim();
      if (!cleanText || cleanText.length > 600) {
        return { success: false, message: 'Escreva uma mensagem com até 600 caracteres.' };
      }

      unlockChatAudio();
      const targetConv = conversationsStateRef.current.find((item) => item.id === conversationId);
      if (!targetConv) return { success: false, message: 'Conversa não encontrada.' };

      const senderIsBuyer = targetConv.buyerId === actor.id;
      const senderIsSeller = targetConv.sellerId === actor.id;
      if (!senderIsBuyer && !senderIsSeller) {
        return { success: false, message: 'Só o comprador e o vendedor envolvidos podem enviar mensagens nesta conversa.' };
      }

      if (isSupabaseConfigured) {
        const result = await sendMarketplaceMessage(conversationId, actor, cleanText);
        if (!result.success || !result.data) {
          return { success: false, message: result.error || 'Não foi possível enviar a mensagem.' };
        }
        const sentMessage = result.data;
        setConversationsState((prev) => prev.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                lastMessageText: sentMessage.text,
                lastMessageAt: sentMessage.createdAt,
                unreadForBuyer: senderIsBuyer ? 0 : conv.unreadForBuyer + 1,
                unreadForSeller: senderIsSeller ? 0 : conv.unreadForSeller + 1,
                messages: [...conv.messages.filter((item) => item.id !== sentMessage.id), sentMessage],
              }
            : conv
        ));
        return { success: true };
      }

      const nowIso = new Date().toISOString();
      const newMsg: ChatMessage = {
        id: 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        conversationId,
        senderId: actor.id,
        senderName: senderIsBuyer ? actor.name : actor.storeName || actor.name,
        text: cleanText,
        createdAt: nowIso,
      };

      setConversationsState((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            lastMessageText: cleanText,
            lastMessageAt: nowIso,
            unreadForBuyer: senderIsBuyer ? 0 : conv.unreadForBuyer + 1,
            unreadForSeller: senderIsSeller ? 0 : conv.unreadForSeller + 1,
            messages: [...conv.messages, newMsg],
          };
        })
      );

      return { success: true };
    },
    []
  );

  const conversations = React.useMemo(() => {
    if (!currentUser.isAuthenticated) return [];
    return conversationsState
      .filter(
        (conv) =>
          conv.buyerId === currentUser.id ||
          isUserSellerOf(conv.sellerId, conv.sellerName, currentUser)
      )
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
      );
  }, [conversationsState, currentUser]);

  const totalUnreadMessages = React.useMemo(() => {
    if (!currentUser.isAuthenticated) return 0;
    return conversations.reduce((sum, conv) => {
      let count = 0;
      if (conv.buyerId === currentUser.id) count += conv.unreadForBuyer;
      if (isUserSellerOf(conv.sellerId, conv.sellerName, currentUser)) {
        count += conv.unreadForSeller;
      }
      return sum + count;
    }, 0);
  }, [conversations, currentUser]);

  const executePendingAction = useCallback(
    (action: PendingAuthAction | null, authedUser: UserProfile) => {
      if (!action) return;

      switch (action.type) {
        case 'navigate': {
          if (action.sellTargetPlace !== undefined) {
            setSellTargetPlace(action.sellTargetPlace);
          }
          setCurrentView(action.targetView);
          break;
        }
        case 'toggle-favorite-product': {
          setFavoritesState((prev) =>
            prev.includes(action.productId) ? prev : [...prev, action.productId]
          );
          showToast('Produto guardado nos seus favoritos!');
          break;
        }
        case 'toggle-favorite-auction': {
          setFavoriteAuctionsState((prev) =>
            prev.includes(action.auctionId) ? prev : [...prev, action.auctionId]
          );
          showToast('Licitação guardada nos seus favoritos!');
          break;
        }
        case 'open-contact-seller': {
          const prod = products.find((p) => p.id === action.productId);
          if (prod) {
            setSelectedProduct(prod);
            setCurrentView('product-detail');
            openProductChatForUser(prod, authedUser);
          } else {
            setPendingContactProductId(action.productId);
            setCurrentView('product-detail');
          }
          break;
        }
        case 'submit-review': {
          const newRev: UserReview = {
            productId: action.productId,
            userId: authedUser.id,
            userName: authedUser.name,
            rating: action.rating,
            comment: action.comment,
            id: `rev-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
          };
          setReviews((prev) => [newRev, ...prev]);
          const prod = products.find((p) => p.id === action.productId);
          if (prod) {
            setSelectedProduct(prod);
          }
          setCurrentView('product-detail');
          setLastResumedFeedback({
            actionType: 'submit-review',
            targetId: action.productId,
            success: true,
            message: 'Avaliação publicada!',
            timestamp: Date.now(),
          });
          showToast('Avaliação publicada com sucesso!');
          break;
        }
        case 'place-bid': {
          setSelectedAuctionId(action.auctionId);
          setCurrentView('auctions');
          if (isSupabaseConfigured) {
            void placeBidInSupabase(action.auctionId, action.amount).then(async (result) => {
              const fresh = await fetchAuctionsFromSupabase(); if (fresh.success && fresh.data) setAuctions(fresh.data);
              setLastResumedFeedback({ actionType: 'place-bid', targetId: action.auctionId, success: result.success, message: result.error || 'Oferta colocada com sucesso!', timestamp: Date.now() });
            });
            break;
          }
          const res = executeBidForUser(action.auctionId, action.amount, authedUser);
          setLastResumedFeedback({
            actionType: 'place-bid',
            targetId: action.auctionId,
            success: res.success,
            message: res.message,
            timestamp: Date.now(),
          });
          break;
        }
        case 'open-chat-widget': {
          setChatPopupOpen(true);
          setChatPopupMinimized(false);
          setChatPopupHighlight(false);
          break;
        }
        case 'open-notifications': {
          setLastResumedFeedback({
            actionType: 'open-notifications',
            success: true,
            message: 'Notificações ativadas!',
            timestamp: Date.now(),
          });
          break;
        }
        case 'checkout': {
          setCartDrawerOpen(false);
          setCurrentView('cart');
          break;
        }
      }
    },
    [executeBidForUser, openProductChatForUser, products, setCurrentView, showToast]
  );

  const completeAuthentication = useCallback(
    (nextUser: UserProfile, toastText: string) => {
      const actionToResume = pendingAction;
      setCurrentUser(nextUser);
      setUserRoleState(nextUser.role || 'customer');
      setPendingAction(null);
      setAuthModalOpen(false);
      showToast(toastText);
      executePendingAction(actionToResume, nextUser);
    },
    [executePendingAction, pendingAction, showToast]
  );

  const buildSupabaseProfile = useCallback(async (authUser: {
    id: string; email?: string; user_metadata?: Record<string, unknown>;
  }): Promise<UserProfile> => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const [{ data: profile, error: profileError }, { data: seller }, { data: teamMember, error: teamError }] = await Promise.all([
      supabase.from('profiles').select('id,display_name,phone,avatar_url').eq('id', authUser.id).maybeSingle(),
      supabase.from('seller_profiles').select('store_name,location,is_active').eq('user_id', authUser.id).maybeSingle(),
      supabase.from('admin_team_members').select('job_title,permissions,status,is_owner').eq('user_id', authUser.id).maybeSingle(),
    ]);
    if (profileError) throw profileError;
    if (teamError) throw teamError;
    const activeAdmin = teamMember?.status === 'active';
    const role = activeAdmin ? 'admin' : seller?.is_active ? 'seller' : 'customer';
    return {
      id: authUser.id, name: profile?.display_name || authUser.email?.split('@')[0] || 'Utilizador',
      email: authUser.email || '', phone: profile?.phone || '',
      role, isAuthenticated: true, isSellerActive: Boolean(seller?.is_active),
      isPlatformOwner: Boolean(activeAdmin && teamMember?.is_owner),
      mustSetAdminPassword: Boolean(activeAdmin && authUser.user_metadata?.admin_invite_setup),
      adminJobTitle: activeAdmin ? String(teamMember?.job_title || '') : undefined,
      adminPermissions: activeAdmin && Array.isArray(teamMember?.permissions) ? teamMember.permissions : [],
      storeName: seller?.store_name || undefined, storeLocation: seller?.location || undefined,
      avatar: profile?.avatar_url || '', themePreference,
      addresses: safeReadStorage(`jam_addresses_${authUser.id}`, []),
      favorites: safeReadStorage(`jam_favorites_${authUser.id}`, []),
      favoriteAuctions: safeReadStorage(`jam_favorite_auctions_${authUser.id}`, []),
    };
  }, [themePreference]);

  const loadRemoteAccountData = useCallback(async (userId: string) => {
    if (!supabase) return;
    const [remoteCart, remoteFavorites, remoteAuctionFavorites, remoteNotifications, remoteReviews, remoteProducts, remoteOrders, remoteAuctions] = await Promise.all([
      supabase.from('cart_items').select('product_id,quantity').eq('user_id', userId),
      supabase.from('favorites').select('product_id').eq('user_id', userId),
      supabase.from('auction_favorites').select('auction_id').eq('user_id', userId),
      supabase.from('notifications').select('id,title,message,kind,read_at,created_at').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('product_reviews').select('*').order('created_at', { ascending: false }),
      fetchProductsFromSupabase(), fetchOrdersFromSupabase(), fetchAuctionsFromSupabase(),
    ]);
    if (remoteProducts.success && remoteProducts.data) {
      setProducts(remoteProducts.data);
      const byId = new Map(remoteProducts.data.map((product) => [product.id, product]));
      setCart((remoteCart.data || []).map((row) => {
        const product = byId.get(String(row.product_id));
        return product ? { product, quantity: Number(row.quantity) || 1 } : null;
      }).filter((item): item is CartItem => Boolean(item)));
    }
    if (remoteFavorites.data) setFavoritesState(remoteFavorites.data.map((item) => String(item.product_id)));
    if (remoteAuctionFavorites.data) setFavoriteAuctionsState(remoteAuctionFavorites.data.map((item) => String(item.auction_id)));
    if (remoteReviews.data) setReviews(remoteReviews.data.map((item) => ({
      id: String(item.id), productId: String(item.product_id), userId: String(item.user_id),
      userName: String(item.user_name || 'Utilizador'), rating: Number(item.rating),
      comment: String(item.comment || ''), date: new Date(String(item.created_at)).toISOString().split('T')[0],
    })));
    if (remoteNotifications.data) setNotifications(remoteNotifications.data.map((item) => ({
      id: String(item.id), title: String(item.title), message: String(item.message || ''),
      timestamp: new Date(String(item.created_at)).toLocaleString(),
      read: Boolean(item.read_at), type: (['order','auction','seller','system'].includes(String(item.kind)) ? String(item.kind) : 'system') as NotificationItem['type'],
    })));
    if (remoteOrders.success && remoteOrders.data) setOrders(remoteOrders.data);
    if (remoteAuctions.success && remoteAuctions.data) setAuctions(remoteAuctions.data);
  }, []);

  const handleSupabaseSession = useCallback(async (authUser: {
    id: string; email?: string; user_metadata?: Record<string, unknown>;
  }, toastText?: string) => {
    const nextUser = await buildSupabaseProfile(authUser);
    if (toastText) completeAuthentication(nextUser, toastText);
    else { setCurrentUser(nextUser); setUserRoleState(nextUser.role); }
    await loadRemoteAccountData(nextUser.id);
    return nextUser;
  }, [buildSupabaseProfile, completeAuthentication, loadRemoteAccountData]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void handleSupabaseSession(session.user).catch((error) => console.error('[Jamaicaplace] Falha ao restaurar sessão:', error));
      } else {
        setCurrentUser({ ...GUEST_PROFILE, themePreference }); setUserRoleState('customer'); setCart([]); setOrders([]);
      }
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (active && !error && data.session?.user) void handleSupabaseSession(data.session.user).catch((error) => console.error('[Jamaicaplace] Falha ao carregar conta:', error));
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [handleSupabaseSession, themePreference]);

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;
    const refresh = () => { void fetchAuctionsFromSupabase().then((result) => { if (result.success && result.data) setAuctions(result.data); }); };
    refresh();
    const channel = client.channel('jamaicaplace-auctions-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auctions' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bids' }, refresh)
      .subscribe();
    return () => { void client.removeChannel(channel); };
  }, []);

  const registerAccount = useCallback(
    async (input: { email: string }, password: string) => {
      const email = input.email.trim().toLowerCase();
      const name = email.split('@')[0] || 'Utilizador';
      if (!email || password.length < 8) return { success: false, message: 'Indica um email válido e uma palavra-passe com pelo menos 8 caracteres.' };
      if (isSupabaseConfigured && supabase) {
        const { data: activeSession, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          return { success: false, message: 'Não foi possível validar a sessão atual. Tenta novamente.' };
        }
        if (activeSession.session?.user) {
          return {
            success: false,
            message: 'Já existe uma sessão iniciada neste navegador. Termina a sessão atual antes de registares outra conta. Para testar um cliente, também podes usar uma janela anónima.',
          };
        }

        // Always send confirmation links back to the public production website.
        // Do not use window.location.origin here: registrations from localhost,
        // preview deployments, or embedded app webviews must not generate dead links.
        const emailRedirectTo = 'https://jamaicaplace.rg-vando.workers.dev';
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo },
        });
        if (error) return { success: false, message: error.message };
        if (data.session?.user) {
          try {
            await handleSupabaseSession(data.session.user, `Conta criada! Bem-vindo(a), ${name}`);
          } catch (e) {
            return { success: false, message: e instanceof Error ? e.message : 'Não foi possível carregar o perfil.' };
          }
          return { success: true, message: 'Conta criada e sessão iniciada com sucesso.' };
        }
        showToast('Conta criada. Enviámos um email de confirmação. Confirma o endereço para poderes iniciar sessão.');
        return {
          success: true,
          message: 'A tua conta foi criada. Enviámos um email de confirmação. Abre a tua caixa de entrada (e verifica Spam/Lixo Eletrónico) e confirma o endereço antes de iniciares sessão.',
        };
      }
      const exists = accounts.some((item) => item.email.toLowerCase() === email);
      if (exists) return { success: false, message: 'Já existe uma conta com este email. Usa "Iniciar Sessão".' };
      const newAccount: RegisteredAccount = { id: `user-${Date.now()}`, name, email, phone: '', role: 'customer', isSellerActive: false };
      setAccounts((prev) => [...prev, newAccount]);
      completeAuthentication({ id: newAccount.id, name, email, phone: '', role: 'customer', isAuthenticated: true, isSellerActive: false,
        avatar: '', themePreference, addresses: [], favorites: [], favoriteAuctions: [] }, `Conta criada! Bem-vindo(a), ${name}`);
      return { success: true, message: 'Conta criada com sucesso.' };
    },
    [accounts, completeAuthentication, handleSupabaseSession, showToast, themePreference]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) return { success: false, message: 'Indica o email e a palavra-passe.' };
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error || !data.user) return { success: false, message: 'Não foi possível iniciar sessão. Verifica os dados e tenta novamente.' };
        try { await handleSupabaseSession(data.user, `Sessão iniciada como ${data.user.email || 'utilizador'}`); return { success: true, message: 'Sessão iniciada com sucesso.' }; }
        catch (e) { return { success: false, message: e instanceof Error ? e.message : 'Não foi possível carregar o perfil.' }; }
      }
      const found = accounts.find((item) => item.email.toLowerCase() === cleanEmail);
      if (!found) return { success: false, message: 'Email não encontrado. Cria uma conta nova.' };
      const user: UserProfile = { id: found.id, name: found.name, email: found.email, phone: found.phone, role: found.role,
        isAuthenticated: true, isSellerActive: found.isSellerActive, storeName: found.storeName, storeLocation: found.storeLocation,
        avatar: '', themePreference, addresses: [], favorites: favoritesState, favoriteAuctions: favoriteAuctionsState };
      completeAuthentication(user, `Sessão iniciada como ${found.name}`);
      return { success: true, message: 'Sessão iniciada com sucesso.' };
    },
    [accounts, completeAuthentication, favoritesState, favoriteAuctionsState, handleSupabaseSession, themePreference]
  );

  const loginAsDemoUser = useCallback(
    (name: string = 'Manuel Domingos', email: string = 'manuel.domingos@gmail.com') => {
      if (isSupabaseConfigured) { showToast('A conta de demonstração local está desativada. Cria uma conta real para continuar.'); return; }
      const cleanEmail = email.trim().toLowerCase();
      const matched = accounts.find((acc) => acc.email.toLowerCase() === cleanEmail);
      const isDefaultDemo = cleanEmail === 'manuel.domingos@gmail.com';

      const nextUser: UserProfile = {
        id: matched?.id || 'user-1',
        name: matched?.name || name.trim() || 'Manuel Domingos',
        email: matched?.email || cleanEmail || 'manuel.domingos@gmail.com',
        phone: matched?.phone || '+244 923 456 789',
        role: matched?.role || 'customer',
        isAuthenticated: true,
        isSellerActive: matched?.isSellerActive ?? true,
        storeName: matched?.storeName || 'KambaTech Store',
        storeLocation: matched?.storeLocation || 'Luanda, Viana',
        avatar: '',
        themePreference,
        addresses: [
          {
            id: 'addr-1',
            street: 'Rua Major Kanhangulo 142',
            city: 'Luanda',
            province: 'Luanda',
            isDefault: true,
          },
        ],
        favorites: isDefaultDemo ? ['prod-1', 'prod-3'] : favoritesState,
        favoriteAuctions: isDefaultDemo ? ['auc-1'] : favoriteAuctionsState,
      };

      if (isDefaultDemo && favoritesState.length === 0) {
        setFavoritesState(['prod-1', 'prod-3']);
      }
      if (isDefaultDemo && favoriteAuctionsState.length === 0) {
        setFavoriteAuctionsState(['auc-1']);
      }

      completeAuthentication(nextUser, `Sessão iniciada como ${nextUser.name}`);
    },
    [accounts, completeAuthentication, favoriteAuctionsState, favoritesState, showToast, themePreference]
  );

  const logoutUser = useCallback(() => {
    if (isSupabaseConfigured && supabase) void supabase.auth.signOut();
    demoReplyTimersRef.current.forEach((timerId) => clearTimeout(timerId));
    demoReplyTimersRef.current = [];
    setCurrentUser({ ...GUEST_PROFILE, themePreference });
    setUserRoleState('customer');
    setPendingAction(null);
    setAuthModalOpen(false);
    setChatPopupOpen(false);
    setChatPopupMinimized(false);
    setChatPopupHighlight(false);
    setActiveChatId(null);
    if (['sell', 'favorites', 'messages'].includes(currentView)) {
      setCurrentView('home');
    }
    showToast('Sessão terminada. A navegar como visitante.');
  }, [currentView, setCurrentView, showToast, themePreference]);

  return (
    <AppContext.Provider
      value={{
        currentView,
        setCurrentView,
        goToHome,
        selectedPlace,
        setSelectedPlace,
        sellTargetPlace,
        setSellTargetPlace,
        selectedProduct,
        setSelectedProduct,
        selectedAuctionId,
        setSelectedAuctionId,
        places,
        products,
        sellers,
        auctions,
        cart,
        cartDrawerOpen,
        setCartDrawerOpen,
        toastMessage,
        showToast,
        favorites,
        favoriteAuctions,
        orders,
        reviews,
        notifications: currentUser.isAuthenticated ? notifications : [],
        currentUser,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        toggleFavorite,
        toggleFavoriteAuction,
        refreshProducts,
        addProduct,
        updateProduct,
        deleteProduct,
        activateSellerAccount,
        addPlace,
        updatePlace,
        togglePlaceActive,
        createAuction,
        placeBid,
        updateAuctionStatus,
        markAuctionPaid,
        createOrder,
        updateOrderStatus,
        addReview,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        updateUserProfile,
        authModalOpen,
        authModalMode,
        setAuthModalMode,
        pendingAction,
        pendingContactProductId,
        setPendingContactProductId,
        lastResumedFeedback,
        clearResumedFeedback,
        requireAuth,
        openAuthModal,
        closeAuthModal,
        registerAccount,
        loginWithEmail,
        loginAsDemoUser,
        logoutUser,
        userRole,
        setUserRole,
        searchQuery,
        setSearchQuery,
        themePreference,
        setThemePreference,
        conversations,
        totalUnreadMessages,
        activeChatId,
        chatPopupOpen,
        chatPopupMinimized,
        chatPopupHighlight,
        chatSoundEnabled,
        toggleChatSound,
        openChatWidget,
        openProductChat,
        openConversationInPopup,
        selectMessagesConversation,
        closeChatPopup,
        toggleMinimizeChatPopup,
        markConversationAsRead,
        sendChatMessage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
