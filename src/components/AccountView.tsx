import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  User,
  Package,
  Shield,
  Store,
  LogOut,
  LogIn,
  ArrowRight,
} from 'lucide-react';

export const AccountView: React.FC = () => {
  const {
    currentUser,
    updateUserProfile,
    loginAsDemoUser,
    logoutUser,
    userRole,
    setUserRole,
    orders,
    setCurrentView,
  } = useApp();

  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone);
  const [email, setEmail] = useState(currentUser.email);

  const [loginName, setLoginName] = useState('Manuel Domingos');
  const [loginEmail, setLoginEmail] = useState('manuel.domingos@gmail.com');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
  };

  const handleDemoLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginName.trim() || !loginEmail.trim()) return;
    loginAsDemoUser(loginName.trim(), loginEmail.trim());
    setName(loginName.trim());
    setEmail(loginEmail.trim());
  };


  const userInitials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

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
                {currentUser.isAuthenticated ? currentUser.name : 'Visitante (Sessão Terminada)'}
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
                  : 'Inicia sessão para licitar no Quem Dá Mais? e guardar preferências na conta.'}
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

        {!currentUser.isAuthenticated && (
          <form
            onSubmit={handleDemoLogin}
            className="p-6 rounded-2xl bg-surface border border-[#FF7900]/50 space-y-4 max-w-xl"
          >
            <h2 className="font-sans text-lg font-bold text-primary flex items-center gap-2">
              <LogIn className="w-5 h-5 text-[#FF7900]" />
              Iniciar Sessão (Ambiente de Demonstração)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="Nome"
                className="h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
              />
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Email"
                className="h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
              />
            </div>
            <button type="submit" className="btn-accent px-6 py-2.5 rounded-xl text-sm">
              Entrar na Conta
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Role Switcher + Profile */}
          <div className="lg:col-span-6 space-y-6">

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
            {currentUser.isAuthenticated && (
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
            )}
          </div>

          {/* Right Column: Orders History */}
          <section className="lg:col-span-6 p-5 sm:p-6 rounded-2xl bg-surface border border-theme space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-lg font-bold text-primary flex items-center gap-2">
                <Package className="w-5 h-5 text-[#FF7900]" />
                Histórico de Encomendas ({orders.length})
              </h2>
            </div>

            {orders.length === 0 ? (
              <p className="font-sans text-sm text-secondary py-6 text-center">
                Ainda não efetuaste nenhuma encomenda.
              </p>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl bg-surface-secondary border border-theme space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-sans text-sm font-bold text-primary tabular-nums">
                          {ord.id}
                        </p>
                        <p className="font-sans text-xs text-muted">
                          {new Date(ord.createdAt).toLocaleDateString('pt-AO')} •{' '}
                          {ord.paymentStatus === 'sandbox-teste'
                            ? 'Pagamento Sandbox'
                            : ord.paymentStatus}
                        </p>
                      </div>
                      <span className="font-sans text-sm font-extrabold text-[#FF7900] tabular-nums">
                        {ord.totalAmount.toLocaleString('pt-AO')} Kz
                      </span>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-theme">
                      {ord.subOrders.map((sub) => (
                        <div
                          key={sub.sellerId}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans"
                        >
                          <span className="text-secondary">
                            Loja: <strong className="text-primary">{sub.sellerName}</strong> (
                            {sub.items.length} {sub.items.length === 1 ? 'item' : 'itens'})
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-surface border border-theme font-bold text-[#FF7900] uppercase text-[10px]">
                            {sub.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
