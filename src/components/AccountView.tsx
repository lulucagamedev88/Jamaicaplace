import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  User,
  Package,
  LogOut,
  LogIn,
  ArrowRight,
} from 'lucide-react';

export const AccountView: React.FC = () => {
  const {
    currentUser,
    updateUserProfile,
    signUp,
    signIn,
    logoutUser,
    authLoading,
    userRole,
    orders,
    setCurrentView,
  } = useApp();

  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone);
  const [email, setEmail] = useState(currentUser.email);

  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    setName(currentUser.name);
    setPhone(currentUser.phone);
    setEmail(currentUser.email);
  }, [currentUser.name, currentUser.phone, currentUser.email]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMessage('');
    try {
      const result = authMode === 'signup'
        ? await signUp(loginName, loginEmail, password)
        : await signIn(loginEmail, password);
      setAuthMessage(result.message);
      if (result.success && authMode === 'signin') {
        setName(loginEmail.trim());
        setEmail(loginEmail.trim());
      }
    } catch {
      setAuthMessage('Não foi possível concluir a operação. Tenta novamente.');
    } finally {
      setAuthBusy(false);
    }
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
          <form onSubmit={handleAuthSubmit} className="p-6 rounded-2xl bg-surface border border-[#FF7900]/50 space-y-4 max-w-xl">
            <h2 className="font-sans text-lg font-bold text-primary flex items-center gap-2">
              <LogIn className="w-5 h-5 text-[#FF7900]" />
              {authMode === 'signup' ? 'Criar conta Jamaicaplace' : 'Iniciar sessão'}
            </h2>
            {authMode === 'signup' && <input type="text" required minLength={2} maxLength={120} autoComplete="name" value={loginName} onChange={(e) => setLoginName(e.target.value)} placeholder="Nome completo" className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />}
            <input type="email" required autoComplete="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="Email" className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
            <input type="password" required minLength={6} autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Palavra-passe (mínimo 6 caracteres)" className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
            {authMessage && <p role="status" aria-live="polite" className="text-sm text-secondary">{authMessage}</p>}
            <button type="submit" disabled={authBusy || authLoading} className="btn-accent px-6 py-2.5 rounded-xl text-sm disabled:opacity-50">{authBusy ? 'A processar...' : authMode === 'signup' ? 'Criar conta' : 'Entrar'}</button>
            <button type="button" onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setAuthMessage(''); }} className="block text-sm text-[#FF7900] font-semibold">{authMode === 'signup' ? 'Já tens conta? Inicia sessão' : 'Ainda não tens conta? Regista-te'}</button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Role Switcher + Profile */}
          <div className="lg:col-span-6 space-y-6">

            {currentUser.isAuthenticated && (
              <section className="p-5 rounded-2xl bg-surface border border-theme">
                <p className="font-sans text-sm text-secondary">
                  Tipo de conta: <strong className="text-primary">{userRole === 'admin' ? 'Administrador' : userRole === 'seller' ? 'Vendedor' : 'Cliente'}</strong>
                </p>
              </section>
            )}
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
