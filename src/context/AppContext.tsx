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
import { isSupabaseConfigured } from '../lib/supabase';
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
  activateSellerAccount: (storeName: string, storeLocation: string) => void;

  // Places Management (Admin)
  addPlace: (place: Omit<PlaceOfMarketInfo, 'order'>) => void;
  updatePlace: (place: PlaceOfMarketInfo) => void;
  togglePlaceActive: (slug: PlaceSlug) => void;

  // Auctions ("Quem Dá Mais?")
  createAuction: (auctionData: Omit<Auction, 'id' | 'currentBid' | 'bidsCount' | 'createdAt' | 'bids'>) => void;
  placeBid: (auctionId: string, amount: number) => { success: boolean; message: string };
  updateAuctionStatus: (auctionId: string, status: AuctionStatus) => void;
  markAuctionPaid: (auctionId: string) => void;

  // Orders & Reviews
  createOrder: (orderData: Omit<Order, 'id' | 'createdAt' | 'paymentStatus'>) => { success: boolean; order?: Order; message?: string };
  updateOrderStatus: (orderId: string, sellerId: string, status: OrderStatus) => void;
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
  registerAccount: (input: { name: string; email: string; phone: string }) => { success: boolean; message: string };
  loginWithEmail: (email: string) => { success: boolean; message: string };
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
  sendChatMessage: (conversationId: string, text: string) => { success: boolean; message?: string };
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
  if (!user.isAuthenticated) return false;
  const mySellerId = user.role === 'admin' ? 'seller-official' : user.id;
  return sellerId === mySellerId || Boolean(user.storeName && sellerName === user.storeName);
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
    safeReadStorage<Auction[]>('jam_auctions_v2', INITIAL_AUCTIONS)
  );

  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadStorage<CartItem[]>('jam_cart_v2', [])
  );

  const [favoritesState, setFavoritesState] = useState<string[]>(() =>
    safeReadStorage<string[]>('jam_favorites_v2', [])
  );

  const [favoriteAuctionsState, setFavoriteAuctionsState] = useState<string[]>(() =>
    safeReadStorage<string[]>('jam_favorite_auctions_v2', [])
  );

  const [orders, setOrders] = useState<Order[]>(() =>
    safeReadStorage<Order[]>('jam_orders_v2', [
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
    safeReadStorage<UserReview[]>('jam_reviews_v2', INITIAL_REVIEWS)
  );

  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    safeReadStorage<NotificationItem[]>('jam_notifications_v2', [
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
    safeReadStorage<UserProfile>('jam_auth_session_v3', GUEST_PROFILE)
  );

  const [conversationsState, setConversationsState] = useState<ChatConversation[]>(() =>
    safeReadStorage<ChatConversation[]>('jam_chat_conversations_v1', SEED_CONVERSATIONS)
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

  currentViewRef.current = currentView;
  activeChatIdRef.current = activeChatId;
  chatPopupOpenRef.current = chatPopupOpen;
  chatPopupMinimizedRef.current = chatPopupMinimized;
  chatSoundEnabledRef.current = chatSoundEnabled;
  currentUserRef.current = currentUser;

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
  useEffect(() => { safeWriteStorage('jam_chat_conversations_v1', conversationsState); }, [conversationsState]);
  useEffect(() => { safeWriteStorage('jam_chat_sound_v1', chatSoundEnabled); }, [chatSoundEnabled]);

  const refreshProducts = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    let alreadySeeded = false;
    try {
      alreadySeeded = localStorage.getItem('jam_supabase_products_seeded_v1') === '1';
    } catch {
      alreadySeeded = false;
    }

    const res = await fetchProductsFromSupabase({ seedIfEmpty: !alreadySeeded });
    if (res.success && res.data) {
      if (res.data.length > 0) {
        try {
          localStorage.setItem('jam_supabase_products_seeded_v1', '1');
        } catch {
          // Ignore storage access errors
        }
      }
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
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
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

  const clearCart = () => setCart([]);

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
    setFavoritesState((prev) =>
      isFav ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(isFav ? 'Removido dos favoritos' : 'Guardado nos favoritos');
  };

  const toggleFavoriteAuction = (auctionId: string) => {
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

  const activateSellerAccount = (storeName: string, storeLocation: string) => {
    setCurrentUser((prev) => ({
      ...prev,
      isSellerActive: true,
      storeName,
      storeLocation,
      role: prev.role === 'admin' ? 'admin' : 'seller',
    }));
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              isSellerActive: true,
              storeName,
              storeLocation,
              role: acc.role === 'admin' ? 'admin' : 'seller',
            }
          : acc
      )
    );
    if (userRole === 'customer') setUserRoleState('seller');
    setSellers((prev) => {
      if (prev.some((s) => s.id === currentUser.id)) return prev;
      return [
        ...prev,
        {
          id: currentUser.id,
          name: currentUser.name,
          storeName,
          avatar: '',
          rating: 5.0,
          reviewsCount: 0,
          location: storeLocation,
          isOfficial: false,
          joinedDate: 'Dez 2026',
          phone: currentUser.phone,
          email: currentUser.email,
        },
      ];
    });
    showToast('Conta de vendedor ativada!');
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

  const createAuction = (auctionData: Omit<Auction, 'id' | 'currentBid' | 'bidsCount' | 'createdAt' | 'bids'>) => {
    const newAuction: Auction = {
      ...auctionData,
      id: `auc-${Date.now()}`,
      currentBid: auctionData.startingPrice,
      bidsCount: 0,
      createdAt: new Date().toISOString(),
      bids: [],
    };
    setAuctions((prev) => [newAuction, ...prev]);
    showToast('Licitação publicada em "Quem Dá Mais?"');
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

  const placeBid = (auctionId: string, amount: number) => {
    if (
      !requireAuth({
        type: 'place-bid',
        auctionId,
        amount,
        label: `Confirmar oferta de ${amount.toLocaleString('pt-AO')} Kz em "Quem Dá Mais?"`,
      })
    ) {
      return {
        success: false,
        message: 'Crie uma conta ou inicie sessão para confirmar a sua oferta.',
      };
    }
    return executeBidForUser(auctionId, amount, currentUser);
  };

  const updateAuctionStatus = (auctionId: string, status: AuctionStatus) => {
    setAuctions((prev) => prev.map((a) => (a.id === auctionId ? { ...a, status } : a)));
    showToast(`Estado da licitação alterado para ${status}.`);
  };

  const markAuctionPaid = (auctionId: string) => {
    setAuctions((prev) => prev.map((a) => (a.id === auctionId ? { ...a, status: 'COMPLETED' } : a)));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: 'Pagamento de Licitação Registado (Sandbox)',
        message: 'A liquidação da licitação foi registada em modo de teste.',
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'auction',
      },
      ...prev,
    ]);
  };

  const createOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'paymentStatus'>) => {
    // Validate stock before placing order
    for (const item of cart) {
      const liveProd = products.find((p) => p.id === item.product.id);
      if (liveProd && item.quantity > liveProd.stock) {
        return {
          success: false,
          message: `Stock insuficiente para "${item.product.title}". Disponível: ${liveProd.stock}.`,
        };
      }
    }

    const sellerMap = new Map<string, { sellerName: string; items: OrderItem[]; subtotal: number }>();

    cart.forEach((cartItem) => {
      const sellerId = cartItem.product.sellerId;
      const sellerName = cartItem.product.sellerName;
      if (!sellerMap.has(sellerId)) {
        sellerMap.set(sellerId, { sellerName, items: [], subtotal: 0 });
      }
      const entry = sellerMap.get(sellerId)!;
      entry.items.push({
        productId: cartItem.product.id,
        title: cartItem.product.title,
        price: cartItem.product.price,
        quantity: cartItem.quantity,
        image: cartItem.product.images[0] || '',
        sellerId,
        sellerName,
      });
      entry.subtotal += cartItem.product.price * cartItem.quantity;
    });

    const subOrders = Array.from(sellerMap.entries()).map(([sellerId, data]) => ({
      sellerId,
      sellerName: data.sellerName,
      items: data.items,
      subtotal: data.subtotal,
      deliveryFee: 2500,
      status: 'aguardando-pagamento' as OrderStatus,
    }));

    const newOrder: Order = {
      ...orderData,
      id: `JAM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      subOrders,
      paymentStatus: 'sandbox-teste',
      createdAt: new Date().toISOString(),
    };

    // Decrement stock for marketplace products
    setProducts((prev) =>
      prev.map((prod) => {
        const bought = cart.find((c) => c.product.id === prod.id);
        if (bought) {
          const nextStock = Math.max(0, prod.stock - bought.quantity);
          if (isSupabaseConfigured) {
            void updateProductStockInSupabase(prod.id, nextStock);
          }
          return { ...prod, stock: nextStock };
        }
        return prod;
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: 'Pedido Registado (Ambiente Sandbox)',
        message: `O seu pedido ${newOrder.id} foi registado com sucesso em modo de teste.`,
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'order',
      },
      ...prev,
    ]);

    return { success: true, order: newOrder };
  };

  const updateOrderStatus = (orderId: string, sellerId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          const updatedSubOrders = order.subOrders.map((sub) =>
            sub.sellerId === sellerId ? { ...sub, status } : sub
          );
          return { ...order, subOrders: updatedSubOrders };
        }
        return order;
      })
    );
    showToast(`Estado do envio atualizado para "${status}".`);
  };

  const addReview = (reviewData: Omit<UserReview, 'id' | 'date'>) => {
    const newRev: UserReview = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
    };
    setReviews((prev) => [newRev, ...prev]);
    showToast('Avaliação publicada!');
  };

  const markNotificationAsRead = (id: string) => {
    if (!currentUser.isAuthenticated) return;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    if (!currentUser.isAuthenticated) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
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
    if (!actor.isAuthenticated) return;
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
        return {
          ...conv,
          unreadForBuyer: nextBuyerUnread,
          unreadForSeller: nextSellerUnread,
        };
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
      if (event.key === 'jam_chat_conversations_v1' && event.newValue) {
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

  const toggleChatSound = useCallback(() => {
    unlockChatAudio();
    setChatSoundEnabled((prev) => {
      const next = !prev;
      showToast(next ? 'Som de notificações de chat ativado.' : 'Som de notificações de chat silenciado.');
      return next;
    });
  }, [showToast]);

  const openProductChatForUser = useCallback(
    (product: Product, actor: UserProfile) => {
      unlockChatAudio();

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

      const newConvId = `conv-${Date.now()}`;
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
        lastMessageText: `Conversa iniciada sobre ${product.title}`,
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
    (conversationId: string, rawText: string) => {
      const actor = currentUserRef.current;
      if (!actor.isAuthenticated) {
        return { success: false, message: 'Inicie sessão para enviar mensagens.' };
      }
      const cleanText = rawText.trim();
      if (!cleanText) {
        return { success: false, message: 'Escreva uma mensagem de texto.' };
      }

      unlockChatAudio();
      const targetConv = conversationsState.find((c) => c.id === conversationId);
      if (!targetConv) {
        return { success: false, message: 'Conversa não encontrada.' };
      }

      const senderIsBuyer = targetConv.buyerId === actor.id;
      const nowIso = new Date().toISOString();
      const newMsg: ChatMessage = {
        id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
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
            unreadForSeller: senderIsBuyer ? conv.unreadForSeller + 1 : 0,
            messages: [...conv.messages, newMsg],
          };
        })
      );

      // Simulate realistic counterparty reply in DEMO MODE when messaging another user
      const counterpartyId = senderIsBuyer ? targetConv.sellerId : targetConv.buyerId;
      const counterpartyName = senderIsBuyer ? targetConv.sellerName : targetConv.buyerName;
      if (counterpartyId !== actor.id) {
        const replyIndex = targetConv.messages.length % DEMO_AUTO_REPLIES.length;
        const replyTimer = setTimeout(() => {
          const latestActor = currentUserRef.current;
          if (!latestActor.isAuthenticated || latestActor.id !== actor.id) return;

          const replyIso = new Date().toISOString();
          const replyText = DEMO_AUTO_REPLIES[replyIndex];
          const replyMsg: ChatMessage = {
            id: `msg-${Date.now()}-reply`,
            conversationId,
            senderId: counterpartyId,
            senderName: counterpartyName,
            text: replyText,
            createdAt: replyIso,
          };

          const isViewingExpandedPopup =
            chatPopupOpenRef.current &&
            !chatPopupMinimizedRef.current &&
            activeChatIdRef.current === conversationId &&
            currentViewRef.current !== 'messages';

          const isFocusedInMessages =
            typeof document !== 'undefined' &&
            !document.hidden &&
            currentViewRef.current === 'messages' &&
            activeChatIdRef.current === conversationId;

          const shouldMarkUnread = !isViewingExpandedPopup && !isFocusedInMessages;

          setConversationsState((prev) =>
            prev.map((conv) => {
              if (conv.id !== conversationId) return conv;
              return {
                ...conv,
                lastMessageText: replyText,
                lastMessageAt: replyIso,
                unreadForBuyer:
                  senderIsBuyer && shouldMarkUnread ? conv.unreadForBuyer + 1 : conv.unreadForBuyer,
                unreadForSeller:
                  !senderIsBuyer && shouldMarkUnread ? conv.unreadForSeller + 1 : conv.unreadForSeller,
                messages: [...conv.messages, replyMsg],
              };
            })
          );

          notifyIncomingChatMessage(conversationId);
        }, 2200);

        demoReplyTimersRef.current.push(replyTimer);
      }

      return { success: true };
    },
    [conversationsState, notifyIncomingChatMessage]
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

  const registerAccount = useCallback(
    (input: { name: string; email: string; phone: string }) => {
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanPhone = input.phone.trim();

      if (!cleanName || !cleanEmail || !cleanPhone) {
        return { success: false, message: 'Preencha nome, email e telemóvel.' };
      }

      const existing = accounts.find((acc) => acc.email.toLowerCase() === cleanEmail);
      if (existing) {
        return {
          success: false,
          message: 'Já existe uma conta com este email. Use "Iniciar Sessão".',
        };
      }

      const newAccount: RegisteredAccount = {
        id: `user-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'customer',
        isSellerActive: false,
      };

      setAccounts((prev) => [...prev, newAccount]);

      const nextUser: UserProfile = {
        id: newAccount.id,
        name: newAccount.name,
        email: newAccount.email,
        phone: newAccount.phone,
        role: newAccount.role,
        isAuthenticated: true,
        isSellerActive: false,
        avatar: '',
        themePreference,
        addresses: [],
        favorites: [],
        favoriteAuctions: [],
      };

      completeAuthentication(nextUser, `Conta criada! Bem-vindo(a), ${cleanName}`);
      return { success: true, message: 'Conta criada com sucesso!' };
    },
    [accounts, completeAuthentication, themePreference]
  );

  const loginWithEmail = useCallback(
    (email: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { success: false, message: 'Indique o email da sua conta.' };
      }

      const found = accounts.find((acc) => acc.email.toLowerCase() === cleanEmail);
      if (!found) {
        return {
          success: false,
          message: 'Email não encontrado. Crie uma conta nova ou use a Conta Demo.',
        };
      }

      const nextUser: UserProfile = {
        id: found.id,
        name: found.name,
        email: found.email,
        phone: found.phone,
        role: found.role,
        isAuthenticated: true,
        isSellerActive: found.isSellerActive,
        storeName: found.storeName,
        storeLocation: found.storeLocation,
        avatar: '',
        themePreference,
        addresses:
          found.id === 'user-1'
            ? [
                {
                  id: 'addr-1',
                  street: 'Rua Major Kanhangulo 142',
                  city: 'Luanda',
                  province: 'Luanda',
                  isDefault: true,
                },
              ]
            : [],
        favorites: favoritesState,
        favoriteAuctions: favoriteAuctionsState,
      };

      completeAuthentication(nextUser, `Sessão iniciada como ${found.name}`);
      return { success: true, message: 'Sessão iniciada com sucesso!' };
    },
    [accounts, completeAuthentication, favoriteAuctionsState, favoritesState, themePreference]
  );

  const loginAsDemoUser = useCallback(
    (name: string = 'Manuel Domingos', email: string = 'manuel.domingos@gmail.com') => {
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
    [accounts, completeAuthentication, favoriteAuctionsState, favoritesState, themePreference]
  );

  const logoutUser = useCallback(() => {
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
    if (['admin', 'sell', 'favorites', 'messages'].includes(currentView)) {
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
