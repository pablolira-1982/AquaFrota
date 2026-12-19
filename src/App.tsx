import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  Award,
  BarChart3,
  Building2,
  CalendarPlus,
  Car,
  Gift,
  History,
  KanbanSquare,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCw,
  Shield,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { AdminManagementView } from './components/AdminManagementView';
import { AuthGate } from './components/AuthGate';
import { BookingWizard } from './components/BookingWizard';
import { ClientOverview } from './components/ClientOverview';
import { ClientProfileSettings } from './components/ClientProfileSettings';
import { GarageFleetView } from './components/GarageFleetView';
import { LandingPage } from './components/LandingPage';
import { LoyaltyVouchersView } from './components/LoyaltyVouchersView';
import { OpsQueueBoard } from './components/OpsQueueBoard';
import { OpsSupportInbox } from './components/OpsSupportInbox';
import { SaasAdminDashboard } from './components/SaasAdminDashboard';
import { SaasPlansManagerView } from './components/SaasPlansManagerView';
import { SaasReferralView } from './components/SaasReferralView';
import { SaasTenantsView } from './components/SaasTenantsView';
import { SupportChatDrawer } from './components/SupportChatDrawer';
import { WashHistoryReviews } from './components/WashHistoryReviews';
import {
  clearDemoSession,
  DEMO_CREDENTIALS,
  getDemoSessionUid,
  getDemoSnapshot,
  resetDemoDatabase,
  subscribeDemoStore,
  switchDemoAccount,
} from './lib/demoStore';
import { auth, db, handleFirestoreError, logOut, OperationType } from './lib/firebase';
import { createUserProfile, ensureSaasPlansSeeded, ensureServicesSeeded } from './lib/firestoreService';
import {
  ROLE_LABELS,
  type Booking,
  type CarWashTenant,
  type FleetAccount,
  type LoyaltyTransaction,
  type PaymentMethod,
  type SaasPlan,
  type SaasReferralConfig,
  type ServicePackage,
  type StaffPublic,
  type SupportThread,
  type UserProfile,
  type Vehicle,
  type Voucher,
  type WashReview,
} from './types';

type AppTab =
  | 'overview'
  | 'book'
  | 'garage'
  | 'history'
  | 'loyalty'
  | 'profile'
  | 'ops_queue'
  | 'ops_support'
  | 'saas_dashboard'
  | 'saas_tenants'
  | 'saas_plans'
  | 'saas_referral'
  | 'admin_management';

export default function App() {
  const [demoUid, setDemoUid] = useState<string | null>(() => getDemoSessionUid());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [rawProfile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Domain State
  const [services, setServices] = useState<ServicePackage[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fleets, setFleets] = useState<FleetAccount[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [publicReviews, setPublicReviews] = useState<WashReview[]>([]);
  const [staffList, setStaffList] = useState<StaffPublic[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [supportThreads, setSupportThreads] = useState<SupportThread[]>([]);
  const [saasPlans, setSaasPlans] = useState<SaasPlan[]>([]);
  const [tenants, setTenants] = useState<CarWashTenant[]>(() => getDemoSnapshot().carWashTenants);
  const [saasReferral, setSaasReferral] = useState<SaasReferralConfig>(
    () => getDemoSnapshot().saasReferral,
  );

  // Navigation State
  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    getDemoSessionUid() === DEMO_CREDENTIALS.admin.uid ? 'saas_dashboard' : 'overview',
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [publicScreen, setPublicScreen] = useState<'landing' | 'auth'>('landing');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [previewLandingWhileLoggedIn, setPreviewLandingWhileLoggedIn] = useState(false);

  // 1. Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (getDemoSessionUid()) {
        return;
      }
      if (!user) {
        setProfile(null);
        setProfileLoading(false);
      } else {
        setProfileLoading(true);
      }
    });
    return unsubscribe;
  }, []);

  // 1.5 Demo Session Reactive Subscription (local sandbox, never touches Firestore)
  useEffect(() => {
    if (!demoUid) return;

    const applySnapshot = () => {
      const snap = getDemoSnapshot();
      const activeUser = snap.users.find((u) => u.uid === demoUid) ?? null;
      if (!activeUser) {
        clearDemoSession();
        setDemoUid(null);
        setProfile(null);
        setProfileLoading(false);
        return;
      }

      setProfile(activeUser);
      setProfileLoading(false);
      setServices(snap.services);
      setStaffList(snap.staffPublic);
      setPublicReviews(snap.washReviews.filter((r) => r.isPublic));
      setSaasPlans(snap.saasPlans);
      setTenants(snap.carWashTenants);
      setSaasReferral(snap.saasReferral);
      setFleets(snap.fleets);
      setVehicles(snap.vehicles);
      setBookings(snap.bookings);
      setVouchers(snap.vouchers.filter((v) => v.ownerUid === activeUser.uid));
      setTransactions(snap.loyaltyTransactions.filter((t) => t.userUid === activeUser.uid));
      setSupportThreads(snap.supportThreads);
      setAllUsers(snap.users);
    };

    applySnapshot();
    const unsub = subscribeDemoStore(applySnapshot);
    return unsub;
  }, [demoUid]);

  // Keep SaaS tenants & referral synced even for real Firebase admin sessions
  useEffect(() => {
    if (demoUid) return;
    const syncSaas = () => {
      const snap = getDemoSnapshot();
      setTenants(snap.carWashTenants);
      setSaasReferral(snap.saasReferral);
    };
    syncSaas();
    return subscribeDemoStore(syncSaas);
  }, [demoUid]);

  // 2. Profile Listener + Auto-complete pending registration if verified
  useEffect(() => {
    if (demoUid) return;
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    const userPath = `users/${firebaseUser.uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setProfileLoading(false);

          // Set sensible default landing tab by role on first load
          setActiveTab((prev) => {
            if (prev !== 'overview') return prev;
            if (data.role === 'admin') return 'saas_dashboard';
            if (data.role === 'staff') return 'ops_queue';
            return 'overview';
          });

          if (data.role === 'admin') {
            void ensureServicesSeeded(true);
            void ensureSaasPlansSeeded(true);
          }
        } else {
          // Check if registration form pending data exists from email/password signup
          const rawPending = sessionStorage.getItem('aquafrota_pending_profile');
          if (rawPending) {
            try {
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
              setProfile(created);
            } catch {
              setProfile(null);
            }
          } else {
            setProfile(null);
          }
          setProfileLoading(false);
        }
      },
      (error) => {
        setProfileLoading(false);
        handleFirestoreError(error, OperationType.GET, userPath);
      },
    );

    return unsubscribe;
  }, [authReady, firebaseUser, demoUid]);

  // 2.5 Public Reviews & SaaS Plans Listeners (available on Landing Page too)
  useEffect(() => {
    if (demoUid) return;
    const unsubReviews = onSnapshot(
      query(
        collection(db, 'washReviews'),
        where('isPublic', '==', true),
        orderBy('createdAt', 'desc'),
        limit(30),
      ),
      (snap) => {
        setPublicReviews(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WashReview, 'id'>) })),
        );
      },
      (error) => {
        console.warn('Public reviews read skipped:', error);
      },
    );

    const unsubPlans = onSnapshot(
      query(collection(db, 'saasPlans'), orderBy('sortOrder', 'asc'), limit(15)),
      (snap) => {
        setSaasPlans(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SaasPlan, 'id'>) })),
        );
      },
      (error) => {
        console.warn('Public plans read skipped:', error);
      },
    );

    return () => {
      unsubReviews();
      unsubPlans();
    };
  }, [demoUid]);

  // 3. Domain Subscriptions (gated by verified profile)
  const uid = rawProfile?.uid ?? '';
  const role = rawProfile?.role ?? 'client';
  const isStaffOrAdmin = role === 'staff' || role === 'admin';

  useEffect(() => {
    if (demoUid) return;
    if (!uid || !firebaseUser?.emailVerified) return;

    const unsubs: (() => void)[] = [];

    // Services catalog
    unsubs.push(
      onSnapshot(
        query(collection(db, 'services'), orderBy('basePriceEur', 'asc'), limit(30)),
        (snap) => {
          setServices(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServicePackage, 'id'>) })),
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'services'),
      ),
    );

    // Public staff directory
    unsubs.push(
      onSnapshot(
        query(collection(db, 'staffPublic'), limit(50)),
        (snap) => {
          setStaffList(snap.docs.map((d) => d.data() as StaffPublic));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'staffPublic'),
      ),
    );

    // Public reviews
    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'washReviews'),
          where('isPublic', '==', true),
          orderBy('createdAt', 'desc'),
          limit(60),
        ),
        (snap) => {
          setPublicReviews(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WashReview, 'id'>) })),
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'washReviews'),
      ),
    );

    // Vehicles (all for staff/admin, own for client)
    const vehiclesQuery = isStaffOrAdmin
      ? query(collection(db, 'vehicles'), limit(150))
      : query(collection(db, 'vehicles'), where('ownerUid', '==', uid), limit(50));
    unsubs.push(
      onSnapshot(
        vehiclesQuery,
        (snap) => {
          setVehicles(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Vehicle, 'id'>) })));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'vehicles'),
      ),
    );

    // Fleets (all for staff/admin, own for client)
    const fleetsQuery = isStaffOrAdmin
      ? query(collection(db, 'fleets'), limit(80))
      : query(collection(db, 'fleets'), where('ownerUid', '==', uid), limit(10));
    unsubs.push(
      onSnapshot(
        fleetsQuery,
        (snap) => {
          setFleets(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FleetAccount, 'id'>) })),
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'fleets'),
      ),
    );

    // Bookings (all for staff/admin, own for client)
    const bookingsQuery = isStaffOrAdmin
      ? query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(250))
      : query(
          collection(db, 'bookings'),
          where('customerUid', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(80),
        );
    unsubs.push(
      onSnapshot(
        bookingsQuery,
        (snap) => {
          setBookings(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'bookings'),
      ),
    );

    // Own Vouchers
    unsubs.push(
      onSnapshot(
        query(collection(db, 'vouchers'), where('ownerUid', '==', uid), limit(50)),
        (snap) => {
          setVouchers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Voucher, 'id'>) })));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'vouchers'),
      ),
    );

    // Own Loyalty Transactions
    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'loyaltyTransactions'),
          where('userUid', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50),
        ),
        (snap) => {
          setTransactions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LoyaltyTransaction, 'id'>),
            })),
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'loyaltyTransactions'),
      ),
    );

    // Staff & Admin extra subscriptions
    if (isStaffOrAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'supportThreads'), orderBy('updatedAt', 'desc'), limit(60)),
          (snap) => {
            setSupportThreads(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportThread, 'id'>) })),
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'supportThreads'),
        ),
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'users'), limit(150)),
          (snap) => {
            setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'users'),
        ),
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [uid, isStaffOrAdmin, firebaseUser?.emailVerified, demoUid]);

  if (!demoUid && (!authReady || profileLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 w-full max-w-sm space-y-3">
          <div className="h-5 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-3 w-2/3 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  const effectiveProfile =
    rawProfile ??
    (demoUid ? getDemoSnapshot().users.find((u) => u.uid === demoUid) ?? null : null);

  if (!effectiveProfile || (!demoUid && (!firebaseUser || !firebaseUser.emailVerified))) {
    if (publicScreen === 'landing' && !firebaseUser && !demoUid) {
      return (
        <LandingPage
          plans={saasPlans}
          publicReviews={publicReviews}
          isAuthenticated={false}
          onEnterApp={() => {
            setSelectedPlan(null);
            setPublicScreen('auth');
          }}
          onSelectPlan={(planName) => {
            setSelectedPlan(planName);
            setPublicScreen('auth');
          }}
        />
      );
    }

    return (
      <AuthGate
        firebaseUser={firebaseUser}
        profile={effectiveProfile}
        selectedPlan={selectedPlan}
        onBackToLanding={() => {
          if (demoUid) {
            clearDemoSession();
            setDemoUid(null);
          }
          setPublicScreen('landing');
        }}
        onProfileCreated={(created) => {
          const activeDemo = getDemoSessionUid();
          if (activeDemo) {
            setDemoUid(activeDemo);
          }
          setProfile(created);
          setProfileLoading(false);
          setActiveTab(
            created.role === 'admin'
              ? 'saas_dashboard'
              : created.role === 'staff'
                ? 'ops_queue'
                : 'overview',
          );
        }}
      />
    );
  }

  if (previewLandingWhileLoggedIn) {
    return (
      <LandingPage
        plans={saasPlans}
        publicReviews={publicReviews}
        isAuthenticated={true}
        onEnterApp={() => setPreviewLandingWhileLoggedIn(false)}
        onSelectPlan={() => setPreviewLandingWhileLoggedIn(false)}
      />
    );
  }

  const profile: UserProfile = effectiveProfile;
  const ownVehicles = vehicles.filter((v) => v.ownerUid === profile.uid);
  const ownBookings = bookings.filter((b) => b.customerUid === profile.uid);
  const ownFleet = fleets.find((f) => f.ownerUid === profile.uid) ?? null;
  const ownTenant =
    tenants.find((t) => t.ownerUid === profile.uid || t.email.toLowerCase() === profile.email.toLowerCase()) ??
    null;
  const unreadSupportCount = supportThreads.filter((t) => t.unreadByStaff).length;

  const clientNav: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Resumo & Kanban', icon: LayoutDashboard },
    { id: 'book', label: 'Novo Atendimento', icon: CalendarPlus },
    { id: 'garage', label: 'Veículos & Frotas', icon: Car },
    { id: 'history', label: 'Histórico & Avaliações', icon: History },
    { id: 'loyalty', label: 'Vouchers & Fidelidade', icon: Award },
    { id: 'profile', label: 'Plano & Dados', icon: UserCog },
  ];

  const saasAdminNav: {
    id: AppTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'saas_dashboard', label: 'Dashboard SaaS', icon: BarChart3 },
    { id: 'saas_tenants', label: 'Lavajatos Clientes', icon: Building2, badge: tenants.length },
    { id: 'saas_plans', label: 'Planos & Funcionalidades', icon: Layers },
    { id: 'saas_referral', label: 'Link de Indicação', icon: Gift },
    {
      id: 'ops_support',
      label: 'Chat de Suporte',
      icon: MessageSquare,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
    { id: 'admin_management', label: 'Utilizadores & Sistema', icon: Shield },
  ];

  const staffNav: { id: AppTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'ops_queue', label: 'Painel Operacional', icon: KanbanSquare },
    {
      id: 'ops_support',
      label: 'Chat de Suporte',
      icon: MessageSquare,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
  ];

  const navigateTo = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            AquaFrota
          </span>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {ownTenant && profile.role === 'client'
              ? ownTenant.businessName
              : `${profile.firstName} ${profile.lastName} · ${ROLE_LABELS[profile.role]}`}
          </p>
        </div>

        {/* SaaS Admin Area (NO car wash bookings/bay queue) */}
        {profile.role === 'admin' && (
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-semibold text-slate-400">
              Plataforma SaaS (Admin)
            </p>
            {saasAdminNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="font-mono text-[11px] font-bold text-blue-700 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Staff Area */}
        {profile.role === 'staff' && (
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-semibold text-slate-400">Operações</p>
            {staffNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="font-mono text-[11px] font-bold text-blue-700 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Client Car Wash Area (only for client role, not admin SaaS owner) */}
        {profile.role === 'client' && (
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-semibold text-slate-400">Meu Lavajato</p>
            {clientNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          </div>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="pt-4 border-t border-slate-200 space-y-1.5">
        {demoUid && (
          <div className="mb-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700">Modo Demonstração</span>
              <span className="text-[10px] font-mono text-slate-500">
                {profile.role === 'admin' ? 'Admin' : 'Cliente'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = profile.role === 'admin' ? 'client' : 'admin';
                const nextUser = switchDemoAccount(target);
                if (nextUser) {
                  setDemoUid(nextUser.uid);
                  setActiveTab(target === 'admin' ? 'saas_dashboard' : 'overview');
                  setMobileMenuOpen(false);
                }
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {profile.role === 'admin' ? 'Ver Painel Lavajato' : 'Ver Admin SaaS'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => resetDemoDatabase()}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Repor Dados Demo</span>
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setPreviewLandingWhileLoggedIn(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <LayoutDashboard className="w-4 h-4 text-slate-500 shrink-0" />
          <span>Ver Planos & Página Inicial</span>
        </button>
        {profile.role === 'client' && (
          <button
            type="button"
            onClick={() => setChatDrawerOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Suporte AquaFrota</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (demoUid) {
              clearDemoSession();
              setDemoUid(null);
              setProfile(null);
              setActiveTab('overview');
              setPublicScreen('auth');
            } else {
              void logOut();
            }
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Terminar Sessão</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 flex">
          <div className="w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="p-3 flex justify-end border-b border-slate-200">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderSidebarContent()}</div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (3 zones, <= 15% mobile height) */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden font-display text-base font-bold text-slate-900 whitespace-nowrap">
              AquaFrota
            </span>
            <span className="hidden lg:inline text-xs font-medium text-slate-500 truncate">
              {profile.role === 'admin'
                ? 'Gestão SaaS · Planos & Lavajatos Clientes'
                : profile.role === 'staff'
                  ? 'Operações em Tempo Real'
                  : ownTenant
                    ? `${ownTenant.businessName} · Plano ${ownTenant.planName}`
                    : 'Painel do Lavajato'}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-600">
            {demoUid && (
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                Demo: {profile.role === 'admin' ? DEMO_CREDENTIALS.admin.email : DEMO_CREDENTIALS.client.email}
              </span>
            )}
            {profile.role === 'client' && (
              <span className="font-mono tabular-nums whitespace-nowrap">
                {vouchers.filter((v) => v.status === 'active').length} voucher(s) ativo(s)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {profile.role === 'admin' ? (
              <button
                type="button"
                onClick={() => navigateTo('saas_tenants')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4" />
                <span>Lavajatos</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('book')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Novo Atendimento</span>
              </button>
            )}
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {profile.role === 'admin' && activeTab === 'saas_dashboard' && (
            <SaasAdminDashboard
              tenants={tenants}
              plans={saasPlans}
              referral={saasReferral}
              onNavigate={(tab) => navigateTo(tab)}
            />
          )}

          {profile.role === 'admin' && activeTab === 'saas_tenants' && (
            <SaasTenantsView tenants={tenants} plans={saasPlans} referral={saasReferral} />
          )}

          {profile.role === 'admin' && activeTab === 'saas_plans' && (
            <SaasPlansManagerView plans={saasPlans} />
          )}

          {profile.role === 'admin' && activeTab === 'saas_referral' && (
            <SaasReferralView referral={saasReferral} tenants={tenants} />
          )}

          {profile.role === 'client' && activeTab === 'overview' && (
            <ClientOverview
              profile={profile}
              vehicles={ownVehicles}
              fleet={ownFleet}
              bookings={ownBookings}
              vouchers={vouchers}
              publicReviews={publicReviews}
              onNavigate={(tab) => navigateTo(tab)}
              onOpenChat={() => setChatDrawerOpen(true)}
            />
          )}

          {profile.role === 'client' && activeTab === 'book' && (
            <BookingWizard
              profile={profile}
              vehicles={ownVehicles}
              services={services}
              vouchers={vouchers}
              onGoToGarage={() => navigateTo('garage')}
              onBookingCompleted={() => navigateTo('history')}
            />
          )}

          {profile.role === 'client' && activeTab === 'garage' && (
            <GarageFleetView profile={profile} vehicles={ownVehicles} fleet={ownFleet} />
          )}

          {profile.role === 'client' && activeTab === 'history' && (
            <WashHistoryReviews bookings={ownBookings} publicReviews={publicReviews} />
          )}

          {profile.role === 'client' && activeTab === 'loyalty' && (
            <LoyaltyVouchersView
              profile={profile}
              vouchers={vouchers}
              transactions={transactions}
            />
          )}

          {profile.role === 'client' && activeTab === 'profile' && (
            <ClientProfileSettings profile={profile} tenant={ownTenant} />
          )}

          {activeTab === 'ops_queue' && profile.role === 'staff' && (
            <OpsQueueBoard profile={profile} bookings={bookings} staffList={staffList} />
          )}

          {activeTab === 'ops_support' && isStaffOrAdmin && (
            <OpsSupportInbox
              profile={profile}
              threads={supportThreads}
              allBookings={bookings}
            />
          )}

          {activeTab === 'admin_management' && profile.role === 'admin' && (
            <AdminManagementView
              currentUser={profile}
              users={allUsers}
              fleets={fleets}
              services={services}
              saasPlans={saasPlans}
            />
          )}
        </main>
      </div>

      {/* Live Client Support Chat Drawer */}
      <SupportChatDrawer
        open={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        profile={profile}
      />
    </div>
  );
}
