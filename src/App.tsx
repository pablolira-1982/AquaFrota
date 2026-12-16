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
  CalendarPlus,
  Car,
  History,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Shield,
  TrendingUp,
  UserCog,
  X,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminManagementView } from './components/AdminManagementView';
import { AuthGate } from './components/AuthGate';
import { BookingWizard } from './components/BookingWizard';
import { ClientOverview } from './components/ClientOverview';
import { ClientProfileSettings } from './components/ClientProfileSettings';
import { EmployeePerformanceView } from './components/EmployeePerformanceView';
import { GarageFleetView } from './components/GarageFleetView';
import { LandingPage } from './components/LandingPage';
import { LoyaltyVouchersView } from './components/LoyaltyVouchersView';
import { OpsQueueBoard } from './components/OpsQueueBoard';
import { OpsSupportInbox } from './components/OpsSupportInbox';
import { SupportChatDrawer } from './components/SupportChatDrawer';
import { WashHistoryReviews } from './components/WashHistoryReviews';
import { auth, db, handleFirestoreError, logOut, OperationType } from './lib/firebase';
import { createUserProfile, ensureSaasPlansSeeded, ensureServicesSeeded } from './lib/firestoreService';
import {
  ROLE_LABELS,
  type Booking,
  type FleetAccount,
  type LoyaltyTransaction,
  type PaymentMethod,
  type SaasPlan,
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
  | 'admin_dashboard'
  | 'admin_performance'
  | 'admin_management';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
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

  // Navigation State
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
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
      if (!user) {
        setProfile(null);
        setProfileLoading(false);
      } else {
        setProfileLoading(true);
      }
    });
    return unsubscribe;
  }, []);

  // 2. Profile Listener + Auto-complete pending registration if verified
  useEffect(() => {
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
            if (data.role === 'admin') return 'admin_dashboard';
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
  }, [authReady, firebaseUser]);

  // 2.5 Public Reviews & SaaS Plans Listeners (available on Landing Page too)
  useEffect(() => {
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
  }, []);

  // 3. Domain Subscriptions (gated by verified profile)
  const uid = profile?.uid ?? '';
  const role = profile?.role ?? 'client';
  const isStaffOrAdmin = role === 'staff' || role === 'admin';

  useEffect(() => {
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
  }, [uid, isStaffOrAdmin, firebaseUser?.emailVerified]);

  if (!authReady || profileLoading) {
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

  if (!firebaseUser || !firebaseUser.emailVerified || !profile) {
    if (publicScreen === 'landing' && !firebaseUser) {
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
        profile={profile}
        selectedPlan={selectedPlan}
        onBackToLanding={() => setPublicScreen('landing')}
        onProfileCreated={(created) => {
          setProfile(created);
          if (created.role === 'admin') setActiveTab('admin_dashboard');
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

  const ownVehicles = vehicles.filter((v) => v.ownerUid === profile.uid);
  const ownBookings = bookings.filter((b) => b.customerUid === profile.uid);
  const ownFleet = fleets.find((f) => f.ownerUid === profile.uid) ?? null;
  const unreadSupportCount = supportThreads.filter((t) => t.unreadByStaff).length;

  const clientNav: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Resumo Cliente', icon: LayoutDashboard },
    { id: 'book', label: 'Agendar Lavagem', icon: CalendarPlus },
    { id: 'garage', label: 'Garagem & Frota', icon: Car },
    { id: 'history', label: 'Histórico & Avaliações', icon: History },
    { id: 'loyalty', label: 'Fidelidade & Vouchers', icon: Award },
    { id: 'profile', label: 'Dados & Pagamento', icon: UserCog },
  ];

  const opsAdminNav: {
    id: AppTab;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
    badge?: number;
  }[] = [
    { id: 'ops_queue', label: 'Painel Operacional', icon: KanbanSquare },
    {
      id: 'ops_support',
      label: 'Chat de Suporte',
      icon: MessageSquare,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
    { id: 'admin_dashboard', label: 'Dashboard Financeiro', icon: BarChart3, adminOnly: true },
    { id: 'admin_performance', label: 'Desempenho Equipa', icon: TrendingUp },
    { id: 'admin_management', label: 'Gestão & Roles', icon: Shield, adminOnly: true },
  ];

  const visibleOpsAdminNav = opsAdminNav.filter(
    (item) => !item.adminOnly || profile.role === 'admin',
  );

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
            {profile.firstName} {profile.lastName} · {ROLE_LABELS[profile.role]}
          </p>
        </div>

        {/* Admin & Staff Area */}
        {isStaffOrAdmin && (
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-semibold text-slate-400">
              Operações & Administração
            </p>
            {visibleOpsAdminNav.map((item) => {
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

        {/* Client Area */}
        <div className="space-y-1">
          <p className="px-2 text-[11px] font-semibold text-slate-400">Área do Cliente</p>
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
      </div>

      {/* Bottom Actions */}
      <div className="pt-4 border-t border-slate-200 space-y-1.5">
        <button
          type="button"
          onClick={() => setPreviewLandingWhileLoggedIn(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <LayoutDashboard className="w-4 h-4 text-slate-500 shrink-0" />
          <span>Ver Planos & Página Inicial</span>
        </button>
        <button
          type="button"
          onClick={() => setChatDrawerOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 text-blue-600 shrink-0" />
          <span>Chat Suporte Cliente</span>
        </button>
        <button
          type="button"
          onClick={() => logOut()}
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
              {isStaffOrAdmin && activeTab.startsWith('ops_')
                ? 'Operações em Tempo Real'
                : isStaffOrAdmin && activeTab.startsWith('admin_')
                  ? 'Área de Administração'
                  : 'Portal do Cliente & Frotas'}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {profile.loyaltyPoints} pts disponíveis
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('book')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Agendar</span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeTab === 'overview' && (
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

          {activeTab === 'book' && (
            <BookingWizard
              profile={profile}
              vehicles={ownVehicles}
              services={services}
              vouchers={vouchers}
              onGoToGarage={() => navigateTo('garage')}
              onBookingCompleted={() => navigateTo('history')}
            />
          )}

          {activeTab === 'garage' && (
            <GarageFleetView profile={profile} vehicles={ownVehicles} fleet={ownFleet} />
          )}

          {activeTab === 'history' && (
            <WashHistoryReviews bookings={ownBookings} publicReviews={publicReviews} />
          )}

          {activeTab === 'loyalty' && (
            <LoyaltyVouchersView
              profile={profile}
              vouchers={vouchers}
              transactions={transactions}
            />
          )}

          {activeTab === 'profile' && <ClientProfileSettings profile={profile} />}

          {activeTab === 'ops_queue' && isStaffOrAdmin && (
            <OpsQueueBoard profile={profile} bookings={bookings} staffList={staffList} />
          )}

          {activeTab === 'ops_support' && isStaffOrAdmin && (
            <OpsSupportInbox
              profile={profile}
              threads={supportThreads}
              allBookings={bookings}
            />
          )}

          {activeTab === 'admin_dashboard' && profile.role === 'admin' && (
            <AdminDashboard bookings={bookings} />
          )}

          {activeTab === 'admin_performance' && isStaffOrAdmin && (
            <EmployeePerformanceView
              staffList={staffList}
              bookings={bookings}
              reviews={publicReviews}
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
