import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Order, OrderStatus, ThemePreference } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { isAndroidCapacitorApp } from '../utils/platform';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  User,
  Package,
  Shield,
  Store,
  LogOut,
  LogIn,
  UserPlus,
  Sparkles,
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Sun,
  Moon,
  Smartphone,
} from 'lucide-react';

type AccountSection = 'all' | 'profile' | 'orders';
type DisplayOrderStatus = 'Pendente' | 'Confirmada' | 'Enviada' | 'Entregue' | 'Cancelada';

function mapOrderStatusLabel(status: OrderStatus): DisplayOrderStatus {
  switch (status) {
    case 'pendente':
    case 'aguardando-pagamento':
      return 'Pendente';
    case 'pago':
    case 'em-preparacao':
      return 'Confirmada';
    case 'enviado':
      return 'Enviada';
    case 'entregue':
      return 'Entregue';
    case 'cancelado':
      return 'Cancelada';
  }
}

function getOverallOrderStatus(order: Order): DisplayOrderStatus {
  if (order.subOrders.length === 0) {
    return order.paymentStatus === 'confirmado'
      ? 'Confirmada'
      : order.paymentStatus === 'falhou'
      ? 'Cancelada'
      : 'Pendente';
  }

  const statuses = order.subOrders.map((sub) => mapOrderStatusLabel(sub.status));
  if (statuses.every((s) => s === 'Entregue')) return 'Entregue';
  if (statuses.every((s) => s === 'Cancelada')) return 'Cancelada';
  if (statuses.some((s) => s === 'Enviada')) return 'Enviada';
  if (statuses.some((s) => s === 'Confirmada') || order.paymentStatus === 'confirmado') {
    return 'Confirmada';
  }
  return 'Pendente';
}

function getStatusBadgeClasses(status: DisplayOrderStatus): string {
  switch (status) {
    case 'Entregue':
      return 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400';
    case 'Enviada':
      return 'bg-sky-500/15 border-sky-500/35 text-sky-400';
    case 'Confirmada':
      return 'bg-[#FF7900]/15 border-[#FF7900]/40 text-[#FF7900]';
    case 'Cancelada':
      return 'bg-red-500/15 border-red-500/35 text-red-400';
    case 'Pendente':
    default:
      return 'bg-amber-500/15 border-amber-500/35 text-amber-400';
  }
}

export const AccountView: React.FC = () => {
  const {
    currentUser,
    updateUserProfile,
    registerAccount,
    loginWithEmail,
    loginAsDemoUser,
    logoutUser,
    userRole,
    setUserRole,
    orders,
    setCurrentView,
    pendingAction,
    themePreference,
    setThemePreference,
  } = useApp();

  const isAndroidApp = isAndroidCapacitorApp();

  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone);
  const [email, setEmail] = useState(currentUser.email);
  const [activeSection, setActiveSection] = useState<AccountSection>('all');

  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  useEffect(() => {
    setName(currentUser.name);
    setPhone(currentUser.phone);
    setEmail(currentUser.email);
    if (!currentUser.isAuthenticated) {
      setActiveSection('all');
    }
  }, [currentUser.name, currentUser.phone, currentUser.email, currentUser.isAuthenticated]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
  };

  const handleAccountAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (regPassword.length < 8) {
      setAuthError('A palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }

    if (authTab === 'register') {
      const res = await registerAccount({
        name: regName,
        email: regEmail,
        phone: regPhone,
      }, regPassword);
      if (!res.success) {
        setAuthError(res.message);
        return;
      }
      setAuthSuccess(res.message);
      setRegName('');
      setRegPhone('');
      setRegEmail('');
      setRegPassword('');
    } else {
      const res = await loginWithEmail(regEmail, regPassword);
      if (!res.success) {
        setAuthError(res.message);
        return;
      }
      setRegEmail('');
      setRegPassword('');
    }
  };

  const userOrders = currentUser.isAuthenticated
    ? orders.filter((ord) => ord.userId === currentUser.id)
    : [];

  const userInitials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const appearanceOptions: { id: ThemePreference; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'day', label: 'Dia', icon: Sun },
    { id: 'night', label: 'Noite', icon: Moon },
    { id: 'system', label: 'Sistema', icon: Smartphone },
  ];

  const renderAppearanceSettings = () => (
    <section
      aria-label="Definições de aparência"
      className="p-5 sm:p-6 rounded-2xl bg-surface border border-theme space-y-3.5"
    >
      <div>
        <h2 className="font-sans text-base sm:text-lg font-bold text-primary">
          Aparência
        </h2>
        <p className="font-sans text-xs text-secondary mt-0.5">
          Escolhe entre o modo Dia, Noite ou o tema do sistema Android.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {appearanceOptions.map((opt) => {
          const Icon = opt.icon;
          const active = themePreference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setThemePreference(opt.id)}
              aria-pressed={active}
              className={`p-3 rounded-xl border font-sans text-xs font-bold flex flex-col items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                  : 'bg-surface-secondary text-primary border-theme hover:border-[#FF7900]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="bg-app text-primary py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Card */}
        <section className="p-5 sm:p-6 rounded-3xl bg-surface border border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FF7900] text-[#111111] flex items-center justify-center font-sans text-xl font-extrabold shrink-0">
              {currentUser.isAuthenticated && userInitials ? userInitials : <User className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="font-sans text-xl sm:text-2xl font-extrabold text-primary">
                {currentUser.isAuthenticated ? currentUser.name : 'Modo Visitante'}
              </h1>
              <p className="font-sans text-sm text-secondary">
                {currentUser.isAuthenticated
                  ? `${currentUser.email} • Perfil ativo: ${
                      userRole === 'admin'
                        ? 'Administrador'
                        : userRole === 'seller'
                        ? 'Vendedor'
                        : 'Cliente'
                    }`
                  : 'Navegue livremente ou crie uma conta para guardar favoritos, publicar anúncios e licitar.'}
              </p>
            </div>
          </div>

          {currentUser.isAuthenticated && (
            <button
              type="button"
              onClick={logoutUser}
              className="h-10 px-4 rounded-xl bg-surface-secondary border border-theme hover:border-red-500 font-sans text-xs font-bold text-primary inline-flex items-center justify-center gap-2 self-start sm:self-center"
            >
              <LogOut className="w-4 h-4 text-red-400" />
              Terminar Sessão
            </button>
          )}
        </section>

        {!currentUser.isAuthenticated ? (
          <div className="max-w-xl mx-auto p-5 sm:p-7 rounded-3xl bg-surface border border-[#FF7900]/45 space-y-5">
            {pendingAction && (
              <div className="p-3.5 rounded-2xl bg-[#FF7900]/10 border border-[#FF7900]/40 space-y-1">
                <p className="font-sans text-[11px] font-bold uppercase tracking-wider text-[#FF7900]">
                  Ação Pendente
                </p>
                <p className="font-sans text-sm font-semibold text-primary">
                  {pendingAction.label}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-secondary border border-theme">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                  setAuthSuccess(null);
                }}
                className={`py-2.5 px-3 rounded-lg font-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  authTab === 'register'
                    ? 'bg-[#FF7900] text-[#111111]'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Criar Conta
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
                className={`py-2.5 px-3 rounded-lg font-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  authTab === 'login'
                    ? 'bg-[#FF7900] text-[#111111]'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <LogIn className="w-4 h-4" />
                Iniciar Sessão
              </button>
            </div>

            {authSuccess && authTab === 'register' && (
              <div className="p-4 rounded-xl bg-[#FF7900]/10 border border-[#FF7900]/35 space-y-1.5" role="status" aria-live="polite">
                <p className="font-sans text-sm font-bold text-primary">Conta criada — falta confirmar o email</p>
                <p className="font-sans text-xs leading-relaxed text-secondary">{authSuccess}</p>
              </div>
            )}

            <form onSubmit={handleAccountAuthSubmit} className="space-y-3.5">
              {authTab === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ex: Ana Paula Costa"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1">
                      Telemóvel *
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+244 923 000 000"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-sans text-xs font-bold text-secondary mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="seu.email@exemplo.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                />
              </div>

              <div>
                <label className="block font-sans text-xs font-bold text-secondary mb-1">
                  Palavra-passe *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 flex items-start gap-2 font-sans text-xs font-semibold text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-accent w-full min-h-[46px] px-6 py-2.5 rounded-xl font-sans text-sm inline-flex items-center justify-center gap-2"
              >
                <span>{authTab === 'register' ? 'Criar Conta Gratuita' : 'Entrar na Conta'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {!isSupabaseConfigured && <div className="pt-3 border-t border-theme space-y-2.5">
              <button
                type="button"
                onClick={() => loginAsDemoUser()}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#FF7900]" />
                Entrar com Conta Demo (Manuel Domingos)
              </button>
            </div>}

            {isAndroidApp && renderAppearanceSettings()}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Personal Area Navigation: A minha conta -> As minhas encomendas */}
            <nav
              aria-label="Secções da minha conta"
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  { id: 'all', label: 'A minha conta' },
                  { id: 'profile', label: 'Dados pessoais' },
                  {
                    id: 'orders',
                    label:
                      userOrders.length > 0
                        ? `As minhas encomendas (${userOrders.length})`
                        : 'As minhas encomendas',
                  },
                ] as { id: AccountSection; label: string }[]
              ).map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`px-3.5 py-2 rounded-xl border font-sans text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                        : 'bg-surface-secondary text-secondary border-theme hover:text-primary hover:border-[#FF7900]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Role Switcher + Profile */}
              {(activeSection === 'all' || activeSection === 'profile') && (
                <div
                  className={`${
                    activeSection === 'profile' ? 'lg:col-span-8' : 'lg:col-span-5'
                  } space-y-6`}
                >
                  {/* Role Switcher for Testing Customer / Seller / Admin Workflows */}
                  <section className="p-5 sm:p-6 rounded-2xl bg-surface border border-theme space-y-4">
                    <div>
                      <h2 className="font-sans text-lg font-bold text-primary">
                        Modo de Acesso (Demonstração)
                      </h2>
                      <p className="font-sans text-xs text-secondary mt-0.5">
                        Alterna entre Cliente, Vendedor e Administrador para testar todas as funcionalidades.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'customer', label: 'Cliente', icon: User },
                        { id: 'seller', label: 'Vendedor', icon: Store },
                        { id: 'admin', label: 'Admin', icon: Shield },
                      ].map((r) => {
                        const Icon = r.icon;
                        const active = userRole === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setUserRole(r.id as 'customer' | 'seller' | 'admin')}
                            className={`p-3 rounded-xl border font-sans text-xs font-bold flex flex-col items-center gap-1.5 transition-colors ${
                              active
                                ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                                : 'bg-surface-secondary text-primary border-theme hover:border-[#FF7900]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span>{r.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {userRole === 'admin' && (
                      <button
                        type="button"
                        onClick={() => setCurrentView('admin')}
                        className="btn-accent w-full min-h-[42px] rounded-xl font-sans text-xs flex items-center justify-center gap-2"
                      >
                        <Shield className="w-4 h-4" />
                        Abrir Painel Administrativo
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </section>

                  {/* Profile Info Form */}
                  <form
                    onSubmit={handleSaveProfile}
                    className="p-5 sm:p-6 rounded-2xl bg-surface border border-theme space-y-4"
                  >
                    <h2 className="font-sans text-lg font-bold text-primary">
                      Dados Pessoais
                    </h2>
                    <div className="space-y-3">
                      <div>
                        <label className="block font-sans text-xs font-bold text-secondary mb-1">
                          Nome
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                        />
                      </div>
                      <div>
                        <label className="block font-sans text-xs font-bold text-secondary mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                        />
                      </div>
                      <div>
                        <label className="block font-sans text-xs font-bold text-secondary mb-1">
                          Telemóvel
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="btn-accent px-5 py-2.5 rounded-xl font-sans text-xs"
                    >
                      Guardar Dados
                    </button>
                  </form>

                  {isAndroidApp && renderAppearanceSettings()}
                </div>
              )}

              {/* Right Column: A minha conta -> As minhas encomendas */}
              {(activeSection === 'all' || activeSection === 'orders') && (
                <section
                  aria-labelledby="my-orders-heading"
                  className={`${
                    activeSection === 'orders' ? 'lg:col-span-12' : 'lg:col-span-7'
                  } p-5 sm:p-6 rounded-2xl bg-surface border border-theme space-y-4`}
                >
                  <div className="space-y-1 border-b border-theme pb-3.5">
                    <div className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-muted">
                      <span>A minha conta</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#FF7900]" />
                      <span className="text-[#FF7900]">As minhas encomendas</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2
                        id="my-orders-heading"
                        className="font-sans text-lg font-bold text-primary flex items-center gap-2"
                      >
                        <Package className="w-5 h-5 text-[#FF7900]" />
                        As minhas encomendas ({userOrders.length})
                      </h2>
                    </div>
                  </div>

                  {userOrders.length === 0 ? (
                    <div className="py-8 px-4 text-center space-y-3 rounded-xl bg-surface-secondary/50 border border-theme">
                      <Package className="w-9 h-9 text-muted mx-auto" />
                      <p className="font-sans text-sm text-secondary max-w-md mx-auto leading-relaxed">
                        Ainda não tens encomendas. Quando realizares a tua primeira compra, poderás acompanhar tudo aqui.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {userOrders.map((ord) => {
                        const overallStatus = getOverallOrderStatus(ord);
                        return (
                          <div
                            key={ord.id}
                            className="p-4 rounded-xl bg-surface-secondary border border-theme space-y-3.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-sans text-sm font-bold text-primary tabular-nums">
                                    {ord.id}
                                  </p>
                                  <span
                                    className={`px-2 py-0.5 rounded-md border font-sans text-[11px] font-bold ${getStatusBadgeClasses(
                                      overallStatus
                                    )}`}
                                  >
                                    {overallStatus}
                                  </span>
                                </div>
                                <p className="font-sans text-xs text-muted">
                                  Data: {new Date(ord.createdAt).toLocaleDateString('pt-AO')}
                                </p>
                              </div>
                              <span className="font-sans text-sm font-extrabold text-[#FF7900] tabular-nums">
                                {ord.totalAmount.toLocaleString('pt-AO')} Kz
                              </span>
                            </div>

                            <div className="space-y-3 pt-2.5 border-t border-theme">
                              {ord.subOrders.map((sub) => {
                                const subStatus = mapOrderStatusLabel(sub.status);
                                return (
                                  <div
                                    key={sub.sellerId}
                                    className="p-3 rounded-xl bg-surface border border-theme space-y-2.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                                      <span className="text-secondary">
                                        Vendedor: <strong className="text-primary">{sub.sellerName}</strong>
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-md border font-bold text-[10px] ${getStatusBadgeClasses(
                                          subStatus
                                        )}`}
                                      >
                                        {subStatus}
                                      </span>
                                    </div>

                                    <ul className="divide-y divide-[var(--border-default)]">
                                      {sub.items.map((item) => (
                                        <li
                                          key={`${sub.sellerId}-${item.productId}`}
                                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 font-sans text-xs"
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            {item.image && (
                                              <OptimizedImage
                                                src={item.image}
                                                alt={item.title}
                                                width={36}
                                                height={36}
                                                sizes="36px"
                                                className="w-9 h-9 rounded-lg object-cover border border-theme shrink-0"
                                              />
                                            )}
                                            <div className="min-w-0">
                                              <p className="font-semibold text-primary truncate">
                                                {item.title}
                                              </p>
                                              <p className="text-[11px] text-muted tabular-nums">
                                                Qtd: {item.quantity} ×{' '}
                                                {item.price.toLocaleString('pt-AO')} Kz
                                              </p>
                                            </div>
                                          </div>
                                          <span className="font-bold text-primary shrink-0 tabular-nums">
                                            {(item.price * item.quantity).toLocaleString('pt-AO')} Kz
                                          </span>
                                        </li>
                                      ))}
                                    </ul>

                                    <div className="pt-2 border-t border-theme flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans text-muted tabular-nums">
                                      <span>
                                        Entrega: {sub.deliveryFee.toLocaleString('pt-AO')} Kz
                                      </span>
                                      <span className="font-semibold text-secondary">
                                        Subtotal loja:{' '}
                                        {(sub.subtotal + sub.deliveryFee).toLocaleString('pt-AO')} Kz
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
