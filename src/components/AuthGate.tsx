import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogIn,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  logOut,
  registerWithEmail,
  resendVerificationEmail,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';
import { createUserProfile } from '../lib/firestoreService';
import { authenticateDemoCredentials, DEMO_CREDENTIALS } from '../lib/demoStore';
import { PAYMENT_LABELS, type PaymentMethod, type UserProfile } from '../types';

interface AuthGateProps {
  firebaseUser: User | null;
  profile: UserProfile | null;
  selectedPlan?: string | null;
  onBackToLanding?: () => void;
  onProfileCreated: (profile: UserProfile) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_wash_bay_1797447280772.jpg';

export function AuthGate({
  firebaseUser,
  profile,
  selectedPlan,
  onBackToLanding,
  onProfileCreated,
}: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    selectedPlan ? 'register' : 'login',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState<PaymentMethod>('mbway');
  const [referredByCode, setReferredByCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);

  // Onboarding state when authenticated via Google without a Firestore profile yet
  const isOnboarding = Boolean(firebaseUser && firebaseUser.emailVerified && !profile);
  const needsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  const [onbFirstName, setOnbFirstName] = useState(() => {
    const parts = (firebaseUser?.displayName ?? '').trim().split(/\s+/);
    return parts[0] || '';
  });
  const [onbLastName, setOnbLastName] = useState(() => {
    const parts = (firebaseUser?.displayName ?? '').trim().split(/\s+/);
    return parts.slice(1).join(' ') || '';
  });
  const [onbPhone, setOnbPhone] = useState('');
  const [onbPayment, setOnbPayment] = useState<PaymentMethod>('mbway');
  const [onbReferral, setOnbReferral] = useState('');

  const handleGoogleLogin = async () => {
    setError(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao iniciar sessão com Google.';
      if (msg.includes('popup-closed-by-user')) {
        setError('A janela de autenticação Google foi fechada antes da conclusão.');
      } else {
        setError('Não foi possível iniciar sessão com Google. Tente novamente.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (!email.trim() || !password) {
      setError('Preencha o email e a palavra-passe.');
      return;
    }
    const demoUser = authenticateDemoCredentials(email.trim(), password);
    if (demoUser) {
      onProfileCreated(demoUser);
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'O início de sessão por Email/Palavra-passe não está ativado na Consola Firebase (Authentication → Sign-in method). Utilize "Continuar com Google" ou aceda às Contas de Demonstração abaixo.',
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Credenciais inválidas. Verifique o email e a palavra-passe.');
      } else {
        setError('Não foi possível autenticar. Verifique os dados ou utilize o acesso Google.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDemoQuickAccess = (target: 'admin' | 'client') => {
    setError(null);
    setInfoMessage(null);
    const cred = DEMO_CREDENTIALS[target];
    setEmail(cred.email);
    setPassword(cred.password);
    const demoUser = authenticateDemoCredentials(cred.email, cred.password);
    if (demoUser) {
      onProfileCreated(demoUser);
    }
  };

  const handleEmailRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      setError('Preencha Nome, Sobrenome, Email e Telemóvel.');
      return;
    }
    if (phone.trim().length < 6) {
      setError('Introduza um número de telemóvel válido.');
      return;
    }
    if (password.length < 8) {
      setError('A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As palavras-passe introduzidas não coincidem.');
      return;
    }

    setBusy(true);
    try {
      // Persist pending registration details so once verified, onboarding auto-populates
      sessionStorage.setItem(
        'aquafrota_pending_profile',
        JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          preferredPaymentMethod,
          referredByCode: referredByCode.trim(),
        }),
      );
      await registerWithEmail(email.trim(), password, `${firstName.trim()} ${lastName.trim()}`);
      setInfoMessage(
        'Conta criada! Enviámos um email de verificação para ativar o seu acesso seguro.',
      );
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'O registo direto por Email/Password requer ativação em Firebase Console → Authentication → Sign-in method. Pode concluir o registo imediatamente usando "Continuar com Google".',
        );
      } else if (code === 'auth/email-already-in-use') {
        setError('Já existe uma conta registada com este endereço de email.');
      } else {
        setError('Não foi possível criar a conta. Verifique os dados ou utilize o acesso Google.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOnboarding = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setError(null);

    const fName = onbFirstName.trim() || 'Utilizador';
    const lName = onbLastName.trim() || 'AquaFrota';
    if (onbPhone.trim().length < 6) {
      setError('Indique um número de telemóvel válido (mínimo 6 dígitos).');
      return;
    }

    setBusy(true);
    try {
      const created = await createUserProfile({
        uid: firebaseUser.uid,
        firstName: fName,
        lastName: lName,
        email: firebaseUser.email ?? '',
        phone: onbPhone.trim(),
        preferredPaymentMethod: onbPayment,
        referredByCode: onbReferral.trim(),
      });
      sessionStorage.removeItem('aquafrota_pending_profile');
      onProfileCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar o perfil.');
    } finally {
      setBusy(false);
    }
  };

  const handleReloadVerification = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    setError(null);
    try {
      await firebaseUser.reload();
      if (firebaseUser.emailVerified) {
        const rawPending = sessionStorage.getItem('aquafrota_pending_profile');
        if (rawPending) {
          const parsed = JSON.parse(rawPending) as {
            firstName: string;
            lastName: string;
            phone: string;
            preferredPaymentMethod: PaymentMethod;
            referredByCode?: string;
          };
          const created = await createUserProfile({
            uid: firebaseUser.uid,
            firstName: parsed.firstName,
            lastName: parsed.lastName,
            email: firebaseUser.email ?? '',
            phone: parsed.phone,
            preferredPaymentMethod: parsed.preferredPaymentMethod,
            referredByCode: parsed.referredByCode,
          });
          sessionStorage.removeItem('aquafrota_pending_profile');
          onProfileCreated(created);
          return;
        }
        window.location.reload();
      } else {
        setError('O email ainda não foi confirmado. Verifique a sua caixa de entrada ou spam.');
      }
    } catch {
      setError('Não foi possível atualizar o estado de verificação.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-white border-b border-slate-200 px-6 lg:px-10 py-4 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onBackToLanding}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-600 transition-colors"
        >
          AquaFrota
        </button>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#capacidades"
            onClick={(e) => {
              if (onBackToLanding) {
                e.preventDefault();
                onBackToLanding();
                setTimeout(() => document.getElementById('capacidades')?.scrollIntoView({ behavior: 'smooth' }), 60);
              }
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Funcionalidades
          </a>
          <a
            href="#frotas"
            onClick={(e) => {
              if (onBackToLanding) {
                e.preventDefault();
                onBackToLanding();
                setTimeout(() => document.getElementById('frotas')?.scrollIntoView({ behavior: 'smooth' }), 60);
              }
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Frotas B2B
          </a>
          <a
            href="#planos"
            onClick={(e) => {
              if (onBackToLanding) {
                e.preventDefault();
                onBackToLanding();
                setTimeout(() => document.getElementById('planos')?.scrollIntoView({ behavior: 'smooth' }), 60);
              }
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Planos SaaS
          </a>
          <a
            href="#avaliacoes"
            onClick={(e) => {
              if (onBackToLanding) {
                e.preventDefault();
                onBackToLanding();
                setTimeout(() => document.getElementById('avaliacoes')?.scrollIntoView({ behavior: 'smooth' }), 60);
              }
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Avaliações
          </a>
        </nav>
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              Ver Planos & Início
            </button>
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            Acesso Seguro
          </span>
        </div>
      </header>

      {/* Main Split Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[340px] lg:min-h-[580px] flex flex-col justify-end">
            {!heroError ? (
              <img
                src={HERO_IMAGE}
                alt="Baía moderna de lavagem automóvel AquaFrota"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent" />

            <div className="relative z-10 p-6 sm:p-8 text-white space-y-4">
              <p className="text-xs font-medium tracking-wide text-blue-300">
                Portugal · Particulares e Frotas Empresariais
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white">
                Lavagem automóvel de precisão e gestão integrada de frotas.
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed max-w-lg">
                Agende lavagens por matrícula em segundos, acompanhe cada baía em tempo real, acumule pontos convertíveis em vouchers e controle custos em EUR.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                <span>MB WAY & Multibanco</span>
                <span aria-hidden="true">·</span>
                <span>Faturação Frotas B2B</span>
                <span aria-hidden="true">·</span>
                <span>Avaliação por Funcionário</span>
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
            {needsVerification && firebaseUser ? (
              <div className="space-y-5">
                <div className="flex items-center gap-3 text-blue-600">
                  <MailCheck className="w-6 h-6 shrink-0" />
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Confirme o seu endereço de email
                  </h2>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Enviámos um link de verificação para{' '}
                  <span className="font-medium text-slate-900">{firebaseUser.email}</span>.
                  Após confirmar o email, clique em atualizar abaixo para concluir o acesso.
                </p>

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                {infoMessage && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReloadVerification}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Já verifiquei o email
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await resendVerificationEmail();
                      setInfoMessage('Novo email de verificação enviado.');
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Reenviar email
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span>Prefere acesso imediato?</span>
                  <button
                    type="button"
                    onClick={() => logOut()}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Trocar de conta
                  </button>
                </div>
              </div>
            ) : isOnboarding && firebaseUser ? (
              <form onSubmit={handleCompleteOnboarding} className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Complete o seu registo
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Sessão iniciada como <span className="font-medium text-slate-800">{firebaseUser.email}</span>. Confirme os seus dados de contacto e pagamento preferido.
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Nome *</label>
                    <input
                      type="text"
                      required
                      value={onbFirstName}
                      onChange={(e) => setOnbFirstName(e.target.value)}
                      placeholder="Ex.: João"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Sobrenome *</label>
                    <input
                      type="text"
                      required
                      value={onbLastName}
                      onChange={(e) => setOnbLastName(e.target.value)}
                      placeholder="Ex.: Silva"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Telemóvel *</label>
                    <input
                      type="tel"
                      required
                      value={onbPhone}
                      onChange={(e) => setOnbPhone(e.target.value)}
                      placeholder="+351 912 345 678"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Método de pagamento preferido *
                    </label>
                    <select
                      value={onbPayment}
                      onChange={(e) => setOnbPayment(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => (
                        <option key={method} value={method}>
                          {PAYMENT_LABELS[method]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Código de Indicação (opcional — 15% desconto na 1.ª lavagem)
                  </label>
                  <input
                    type="text"
                    value={onbReferral}
                    onChange={(e) => setOnbReferral(e.target.value.toUpperCase())}
                    placeholder="Ex.: AQUA-JOAO-8492"
                    className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {busy ? 'A guardar...' : 'Concluir Registo e Entrar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => logOut()}
                    className="py-2.5 px-4 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg"
                  >
                    Sair
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                {selectedPlan && (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-center justify-between gap-2">
                    <span>
                      Plano selecionado: <strong className="font-semibold">{selectedPlan}</strong>
                    </span>
                    {onBackToLanding && (
                      <button
                        type="button"
                        onClick={onBackToLanding}
                        className="font-semibold text-blue-700 hover:underline whitespace-nowrap"
                      >
                        Alterar plano
                      </button>
                    )}
                  </div>
                )}
                {/* Mode Switcher */}
                <div className="flex items-center p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      mode === 'login'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                    Iniciar Sessão
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      mode === 'register'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-4 h-4" />
                    Criar Conta
                  </button>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                {infoMessage && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {/* Google Sign-In Primary Button */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  Continuar com Google
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink mx-3 text-xs text-slate-400">ou com email</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                {mode === 'login' ? (
                  <form onSubmit={handleEmailLogin} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nome@empresa.pt"
                        className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Palavra-passe
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <KeyRound className="w-4 h-4" />
                      {busy ? 'A autenticar...' : 'Entrar com Email'}
                    </button>

                    <div className="pt-4 border-t border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">
                          Contas de Demonstração
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Ambiente local com dados fictícios
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(['admin', 'client'] as const).map((key) => {
                          const cred = DEMO_CREDENTIALS[key];
                          return (
                            <div
                              key={cred.uid}
                              className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2.5"
                            >
                              <div className="space-y-1">
                                <p className="text-xs font-semibold text-slate-900">
                                  {cred.label}
                                </p>
                                <p className="text-[11px] font-mono text-slate-600 truncate">
                                  {cred.email}
                                </p>
                                <p className="text-[11px] font-mono text-slate-500">
                                  Senha: <span className="text-slate-800 font-medium">{cred.password}</span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDemoQuickAccess(key)}
                                className={`w-full py-1.5 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                                  key === 'admin'
                                    ? 'bg-slate-900 hover:bg-slate-800 text-white'
                                    : 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-900'
                                }`}
                              >
                                {key === 'admin' ? 'Entrar como Admin' : 'Entrar como Cliente'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleEmailRegister} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Nome *</label>
                        <input
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Diogo"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Sobrenome *
                        </label>
                        <input
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Ferreira"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="diogo@exemplo.pt"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Telemóvel *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+351 912 345 678"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Password *
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Mín. 8 caracteres"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Confirmar Password (2x) *
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repita a password"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Pagamento Preferido *
                        </label>
                        <select
                          value={preferredPaymentMethod}
                          onChange={(e) => setPreferredPaymentMethod(e.target.value as PaymentMethod)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => (
                            <option key={method} value={method}>
                              {PAYMENT_LABELS[method]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Código Indicação (opcional)
                        </label>
                        <input
                          type="text"
                          value={referredByCode}
                          onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
                          placeholder="AQUA-..."
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {busy ? 'A registar...' : 'Criar Conta AquaFrota'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
