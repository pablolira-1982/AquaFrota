import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Booking,
  BookingStatus,
  CarWashTenant,
  DEFAULT_SAAS_PLANS,
  DEFAULT_SERVICES,
  FleetAccount,
  PaymentMethod,
  SaasPlan,
  SaasReferralConfig,
  ServicePackage,
  UserProfile,
  UserRole,
  Vehicle,
  VehicleType,
  Voucher,
  VoucherStatus,
  VOUCHER_TIERS,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  demoAddVehicle,
  demoAdminCreatePromoVoucher,
  demoAdminCreateUser,
  demoAdminDeleteSaasPlan,
  demoAdminDeleteService,
  demoAdminDeleteUser,
  demoAdminSaveSaasPlan,
  demoAdminSaveService,
  demoAdminUpdateFleetStatus,
  demoAdminUpdateUser,
  demoAdminUpdateUserRole,
  demoAdvanceBooking,
  demoCancelBooking,
  demoCreateBookings,
  demoCreateFleet,
  demoCreateTenantVoucher,
  demoDeleteFleet,
  demoDeleteOwnUser,
  demoDeleteTenant,
  demoDeleteVoucher,
  demoMarkThreadRead,
  demoRedeemVoucher,
  demoRemoveVehicle,
  demoSaveTenant,
  demoSendSupportMessage,
  demoSubmitWashReview,
  demoUpdateFleet,
  demoUpdateSaasReferral,
  demoUpdateUserProfile,
  demoUpdateVehicle,
  demoUpdateVoucherStatus,
  getDemoSnapshot,
  isDemoSessionActive,
} from './demoStore';

const BOOTSTRAP_ADMIN_EMAIL = 'pablowstl1982@gmail.com';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function generateReferralCode(firstName: string): string {
  const clean = firstName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'X');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AQUA-${clean}-${suffix}`;
}

export async function ensureServicesSeeded(isAdminUser: boolean): Promise<void> {
  if (!isAdminUser || isDemoSessionActive()) return;
  try {
    const existing = await getDocs(query(collection(db, 'services'), limit(1)));
    if (!existing.empty) return;

    const batch = writeBatch(db);
    DEFAULT_SERVICES.forEach((svc, idx) => {
      const ref = doc(db, 'services', `svc_default_${idx + 1}`);
      batch.set(ref, svc);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'services');
  }
}

export async function createUserProfile(params: {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredPaymentMethod: PaymentMethod;
  referredByCode?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const isBootstrapAdmin = params.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
    const role: UserRole = isBootstrapAdmin ? 'admin' : 'client';
    const referralCode = generateReferralCode(params.firstName);
    const trimmedRefCode = params.referredByCode?.trim().toUpperCase();

    let validReferral = false;
    if (trimmedRefCode && trimmedRefCode.length >= 4 && trimmedRefCode.length <= 24) {
      const refDoc = await getDoc(doc(db, 'referralCodes', trimmedRefCode));
      if (refDoc.exists() && refDoc.data().ownerUid !== params.uid) {
        validReferral = true;
      }
    }

    const batch = writeBatch(db);
    const now = serverTimestamp();

    const userPayload: Record<string, unknown> = {
      uid: params.uid,
      firstName: params.firstName.trim().slice(0, 80),
      lastName: params.lastName.trim().slice(0, 80),
      email: params.email.trim().slice(0, 160),
      phone: params.phone.trim().slice(0, 30),
      role,
      preferredPaymentMethod: params.preferredPaymentMethod,
      loyaltyPoints: 0,
      referralCode,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    if (validReferral && trimmedRefCode) {
      userPayload.referredByCode = trimmedRefCode;
    }

    batch.set(doc(db, 'users', params.uid), userPayload);
    batch.set(doc(db, 'referralCodes', referralCode), {
      code: referralCode,
      ownerUid: params.uid,
      ownerFirstName: params.firstName.trim().slice(0, 80),
      createdAt: now,
    });

    if (isBootstrapAdmin) {
      batch.set(doc(db, 'staffPublic', params.uid), {
        uid: params.uid,
        displayName: `${params.firstName.trim()} ${params.lastName.trim()}`.slice(0, 120),
        specialty: 'Direção & Operações',
        isActive: true,
        updatedAt: now,
      });
    }

    if (validReferral) {
      const expiresDate = new Date();
      expiresDate.setDate(expiresDate.getDate() + 45);
      batch.set(doc(db, 'vouchers', `ref_${params.uid}`), {
        code: `BEMVINDO-${params.uid.slice(0, 5).toUpperCase()}`,
        ownerUid: params.uid,
        type: 'referral_bonus',
        discountPercent: 15,
        discountFixedEur: 0,
        pointsCost: 0,
        status: 'active',
        expiresAt: expiresDate.toISOString().slice(0, 10),
        createdAt: now,
        updatedAt: now,
      });
    }

    await batch.commit();

    if (isBootstrapAdmin) {
      await ensureServicesSeeded(true);
    }

    return {
      ...(userPayload as unknown as UserProfile),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    firstName: string;
    lastName: string;
    phone: string;
    preferredPaymentMethod: PaymentMethod;
  },
): Promise<void> {
  if (isDemoSessionActive()) {
    demoUpdateUserProfile(uid, updates);
    return;
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      firstName: updates.firstName.trim().slice(0, 80),
      lastName: updates.lastName.trim().slice(0, 80),
      phone: updates.phone.trim().slice(0, 30),
      preferredPaymentMethod: updates.preferredPaymentMethod,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOwnUserAccount(user: UserProfile): Promise<void> {
  if (isDemoSessionActive()) {
    demoDeleteOwnUser(user.uid);
    return;
  }
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', user.uid));
    if (user.referralCode) {
      batch.delete(doc(db, 'referralCodes', user.referralCode));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
  }
}

export async function createFleetAccount(params: {
  ownerUid: string;
  companyName: string;
  nif: string;
  contactEmail: string;
  monthlyLimitEur: number;
}): Promise<string> {
  if (isDemoSessionActive()) {
    return demoCreateFleet(params);
  }
  const fleetId = makeSafeId('flt');
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    batch.set(doc(db, 'fleets', fleetId), {
      ownerUid: params.ownerUid,
      companyName: params.companyName.trim().slice(0, 140),
      nif: params.nif.trim().slice(0, 20),
      contactEmail: params.contactEmail.trim().slice(0, 160),
      monthlyLimitEur: Math.max(0, Number(params.monthlyLimitEur) || 0),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    batch.update(doc(db, 'users', params.ownerUid), {
      fleetId,
      updatedAt: now,
    });
    await batch.commit();
    return fleetId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `fleets/${fleetId}`);
  }
}

export async function updateFleetAccount(
  fleetId: string,
  updates: {
    companyName: string;
    nif: string;
    contactEmail: string;
    monthlyLimitEur: number;
  },
): Promise<void> {
  if (isDemoSessionActive()) {
    demoUpdateFleet(fleetId, updates);
    return;
  }
  try {
    await updateDoc(doc(db, 'fleets', fleetId), {
      companyName: updates.companyName.trim().slice(0, 140),
      nif: updates.nif.trim().slice(0, 20),
      contactEmail: updates.contactEmail.trim().slice(0, 160),
      monthlyLimitEur: Math.max(0, Number(updates.monthlyLimitEur) || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `fleets/${fleetId}`);
  }
}

export async function deleteFleetAccount(fleetId: string, ownerUid: string): Promise<void> {
  if (isDemoSessionActive()) {
    demoDeleteFleet(fleetId, ownerUid);
    return;
  }
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'fleets', fleetId));
    batch.update(doc(db, 'users', ownerUid), {
      fleetId: deleteField(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `fleets/${fleetId}`);
  }
}

export async function addVehicle(params: {
  ownerUid: string;
  fleetId?: string;
  licensePlate: string;
  vehicleType: VehicleType;
  brandModel: string;
  color?: string;
}): Promise<string> {
  if (isDemoSessionActive()) {
    return demoAddVehicle(params);
  }
  const vehicleId = makeSafeId('veh');
  try {
    const payload: Record<string, unknown> = {
      ownerUid: params.ownerUid,
      licensePlate: params.licensePlate.trim().toUpperCase().slice(0, 16),
      vehicleType: params.vehicleType,
      brandModel: params.brandModel.trim().slice(0, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.fleetId) {
      payload.fleetId = params.fleetId;
    }
    if (params.color?.trim()) {
      payload.color = params.color.trim().slice(0, 40);
    }
    await setDoc(doc(db, 'vehicles', vehicleId), payload);
    return vehicleId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `vehicles/${vehicleId}`);
  }
}

export async function updateVehicle(
  vehicleId: string,
  updates: {
    licensePlate: string;
    vehicleType: VehicleType;
    brandModel: string;
    color?: string;
    fleetId?: string;
  },
): Promise<void> {
  if (isDemoSessionActive()) {
    demoUpdateVehicle(vehicleId, updates);
    return;
  }
  try {
    await updateDoc(doc(db, 'vehicles', vehicleId), {
      licensePlate: updates.licensePlate.trim().toUpperCase().slice(0, 16),
      vehicleType: updates.vehicleType,
      brandModel: updates.brandModel.trim().slice(0, 100),
      color: updates.color?.trim() ? updates.color.trim().slice(0, 40) : deleteField(),
      fleetId: updates.fleetId ? updates.fleetId : deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vehicles/${vehicleId}`);
  }
}

export async function removeVehicle(vehicleId: string): Promise<void> {
  if (isDemoSessionActive()) {
    demoRemoveVehicle(vehicleId);
    return;
  }
  try {
    await deleteDoc(doc(db, 'vehicles', vehicleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vehicles/${vehicleId}`);
  }
}

export async function createBookings(params: {
  user: UserProfile;
  vehicles: Vehicle[];
  service: ServicePackage;
  scheduledDate: string;
  scheduledSlot: string;
  paymentMethod: PaymentMethod;
  voucher?: Voucher | null;
  usePointsDiscount: boolean;
  notes?: string;
  multiplierMap: Record<VehicleType, number>;
}): Promise<string[]> {
  if (isDemoSessionActive()) {
    return demoCreateBookings(params);
  }
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const bookingIds: string[] = [];

    let remainingPoints = params.user.loyaltyPoints;
    let totalPointsUsed = 0;

    params.vehicles.forEach((vehicle, index) => {
      const bookingId = makeSafeId(`bkg_${index}`);
      bookingIds.push(bookingId);

      const subtotalEur = Number(
        (params.service.basePriceEur * (params.multiplierMap[vehicle.vehicleType] ?? 1)).toFixed(2),
      );
      let discountEur = 0;
      let voucherCode: string | undefined;
      let pointsUsed = 0;

      // Apply voucher on the first booking in the batch
      if (index === 0 && params.voucher && params.voucher.status === 'active') {
        voucherCode = params.voucher.code;
        if (params.voucher.discountPercent > 0) {
          discountEur = Number(((subtotalEur * params.voucher.discountPercent) / 100).toFixed(2));
        } else if (params.voucher.discountFixedEur > 0) {
          discountEur = Math.min(subtotalEur, params.voucher.discountFixedEur);
        }
        batch.update(doc(db, 'vouchers', params.voucher.id), {
          status: 'used',
          usedBookingId: bookingId,
          updatedAt: now,
        });
      } else if (index === 0 && params.usePointsDiscount && remainingPoints >= 100) {
        pointsUsed = 100;
        remainingPoints -= 100;
        totalPointsUsed += 100;
        discountEur = Math.min(subtotalEur, 2.5);
      }

      const totalEur = Number(Math.max(0, subtotalEur - discountEur).toFixed(2));

      const bookingData: Record<string, unknown> = {
        customerUid: params.user.uid,
        customerName: `${params.user.firstName} ${params.user.lastName}`.slice(0, 120),
        segment: vehicle.fleetId ? 'fleet' : 'individual',
        vehicleId: vehicle.id,
        licensePlate: vehicle.licensePlate,
        vehicleType: vehicle.vehicleType,
        serviceId: params.service.id,
        serviceName: params.service.name,
        scheduledDate: params.scheduledDate,
        scheduledSlot: params.scheduledSlot,
        status: 'scheduled',
        paymentMethod: params.paymentMethod,
        subtotalEur,
        discountEur,
        totalEur,
        pointsUsed,
        pointsEarned: params.service.pointsReward,
        hasReview: false,
        createdAt: now,
        updatedAt: now,
      };

      if (vehicle.fleetId) bookingData.fleetId = vehicle.fleetId;
      if (voucherCode) bookingData.voucherCode = voucherCode;
      if (params.notes?.trim()) bookingData.notes = params.notes.trim().slice(0, 300);

      batch.set(doc(db, 'bookings', bookingId), bookingData);
    });

    if (totalPointsUsed > 0) {
      batch.update(doc(db, 'users', params.user.uid), {
        loyaltyPoints: Math.max(0, params.user.loyaltyPoints - totalPointsUsed),
        updatedAt: now,
      });
      batch.set(doc(db, 'loyaltyTransactions', makeSafeId('ltx')), {
        userUid: params.user.uid,
        bookingId: bookingIds[0],
        pointsDelta: -totalPointsUsed,
        reason: `Desconto aplicado no agendamento (${params.service.name})`,
        createdAt: now,
      });
    }

    await batch.commit();
    return bookingIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'bookings');
  }
}

export async function cancelBooking(bookingId: string): Promise<void> {
  if (isDemoSessionActive()) {
    demoCancelBooking(bookingId);
    return;
  }
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function advanceBookingOperation(params: {
  booking: Booking;
  nextStatus: BookingStatus;
  staffUid?: string;
  staffName?: string;
  bayNumber?: number;
}): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdvanceBooking(params);
    return;
  }
  if (params.booking.status === params.nextStatus) return;
  try {
    const now = serverTimestamp();
    const batch = writeBatch(db);

    const updates: Record<string, unknown> = {
      status: params.nextStatus,
      updatedAt: now,
    };
    if (params.staffUid) updates.assignedStaffUid = params.staffUid;
    if (params.staffName) updates.assignedStaffName = params.staffName;
    if (params.bayNumber) updates.bayNumber = params.bayNumber;

    batch.update(doc(db, 'bookings', params.booking.id), updates);

    if (params.nextStatus === 'completed' && params.booking.status !== 'completed') {
      const custSnap = await getDoc(doc(db, 'users', params.booking.customerUid));
      if (custSnap.exists()) {
        const custData = custSnap.data() as UserProfile;
        const earned = params.booking.pointsEarned || 15;
        batch.update(doc(db, 'users', params.booking.customerUid), {
          loyaltyPoints: (custData.loyaltyPoints || 0) + earned,
          updatedAt: now,
        });
        batch.set(doc(db, 'loyaltyTransactions', makeSafeId('ltx')), {
          userUid: params.booking.customerUid,
          bookingId: params.booking.id,
          pointsDelta: earned,
          reason: `Lavagem concluída · ${params.booking.licensePlate}`,
          createdAt: now,
        });

        // If customer was referred, check if this is their first completed booking and reward referrer
        if (custData.referredByCode) {
          const completedSnap = await getDocs(
            query(
              collection(db, 'bookings'),
              where('customerUid', '==', params.booking.customerUid),
              where('status', '==', 'completed'),
              limit(2),
            ),
          );
          if (completedSnap.empty) {
            const refMapSnap = await getDoc(doc(db, 'referralCodes', custData.referredByCode));
            if (refMapSnap.exists()) {
              const referrerUid = refMapSnap.data().ownerUid as string;
              const referrerSnap = await getDoc(doc(db, 'users', referrerUid));
              if (referrerSnap.exists()) {
                const referrerData = referrerSnap.data() as UserProfile;
                batch.update(doc(db, 'users', referrerUid), {
                  loyaltyPoints: (referrerData.loyaltyPoints || 0) + 150,
                  updatedAt: now,
                });
                batch.set(doc(db, 'loyaltyTransactions', makeSafeId('ltx_ref')), {
                  userUid: referrerUid,
                  bookingId: params.booking.id,
                  pointsDelta: 150,
                  reason: `Bónus de indicação (${custData.firstName})`,
                  createdAt: now,
                });
                const expiresDate = new Date();
                expiresDate.setDate(expiresDate.getDate() + 60);
                batch.set(doc(db, 'vouchers', makeSafeId('vch_ref')), {
                  code: `INDICA-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
                  ownerUid: referrerUid,
                  type: 'referral_bonus',
                  discountPercent: 0,
                  discountFixedEur: 5,
                  pointsCost: 0,
                  status: 'active',
                  expiresAt: expiresDate.toISOString().slice(0, 10),
                  createdAt: now,
                  updatedAt: now,
                });
              }
            }
          }
        }
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${params.booking.id}`);
  }
}

export async function redeemPointsForVoucher(params: {
  user: UserProfile;
  tierId: string;
}): Promise<string> {
  if (isDemoSessionActive()) {
    return demoRedeemVoucher(params);
  }
  const tier = VOUCHER_TIERS.find((t) => t.id === params.tierId);
  if (!tier) throw new Error('Nível de voucher inválido.');
  if (params.user.loyaltyPoints < tier.pointsCost) {
    throw new Error('Pontos insuficientes para gerar este voucher.');
  }

  const voucherId = makeSafeId('vch');
  const code = `AF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const expiresDate = new Date();
  expiresDate.setDate(expiresDate.getDate() + 60);

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(doc(db, 'users', params.user.uid), {
      loyaltyPoints: params.user.loyaltyPoints - tier.pointsCost,
      updatedAt: now,
    });
    batch.set(doc(db, 'vouchers', voucherId), {
      code,
      ownerUid: params.user.uid,
      type: 'loyalty_redeem',
      discountPercent: 0,
      discountFixedEur: tier.discountFixedEur,
      pointsCost: tier.pointsCost,
      status: 'active',
      expiresAt: expiresDate.toISOString().slice(0, 10),
      createdAt: now,
      updatedAt: now,
    });
    batch.set(doc(db, 'loyaltyTransactions', makeSafeId('ltx')), {
      userUid: params.user.uid,
      pointsDelta: -tier.pointsCost,
      reason: `Voucher gerado (${code} · ${tier.label})`,
      createdAt: now,
    });

    await batch.commit();
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `vouchers/${voucherId}`);
  }
}

export async function adminCreatePromoVoucher(params: {
  ownerUid: string;
  discountPercent: number;
  discountFixedEur: number;
  daysValid: number;
}): Promise<string> {
  if (isDemoSessionActive()) {
    return demoAdminCreatePromoVoucher(params);
  }
  const voucherId = makeSafeId('vch_adm');
  const code = `PRO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const expiresDate = new Date();
  expiresDate.setDate(expiresDate.getDate() + Math.max(7, params.daysValid));

  try {
    const now = serverTimestamp();
    await setDoc(doc(db, 'vouchers', voucherId), {
      code,
      ownerUid: params.ownerUid,
      type: 'admin_promo',
      discountPercent: Math.min(100, Math.max(0, params.discountPercent)),
      discountFixedEur: Math.min(500, Math.max(0, params.discountFixedEur)),
      pointsCost: 0,
      status: 'active',
      expiresAt: expiresDate.toISOString().slice(0, 10),
      createdAt: now,
      updatedAt: now,
    });
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `vouchers/${voucherId}`);
  }
}

export async function submitWashReview(params: {
  booking: Booking;
  rating: number;
  comment: string;
}): Promise<void> {
  if (isDemoSessionActive()) {
    demoSubmitWashReview(params);
    return;
  }
  const reviewId = params.booking.id;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const reviewPayload: Record<string, unknown> = {
      bookingId: params.booking.id,
      customerUid: params.booking.customerUid,
      customerName: params.booking.customerName,
      serviceName: params.booking.serviceName,
      rating: Math.min(5, Math.max(0, Math.round(params.rating))),
      comment: params.comment.trim().slice(0, 600),
      isPublic: true,
      createdAt: now,
    };

    if (params.booking.assignedStaffUid) {
      reviewPayload.staffUid = params.booking.assignedStaffUid;
    }
    if (params.booking.assignedStaffName) {
      reviewPayload.staffName = params.booking.assignedStaffName;
    }

    batch.set(doc(db, 'washReviews', reviewId), reviewPayload);
    batch.update(doc(db, 'bookings', params.booking.id), {
      hasReview: true,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `washReviews/${reviewId}`);
  }
}

export async function sendSupportMessage(params: {
  threadUid: string;
  customerName: string;
  customerEmail?: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
}): Promise<void> {
  if (isDemoSessionActive()) {
    demoSendSupportMessage(params);
    return;
  }
  const trimmed = params.content.trim().slice(0, 1000);
  if (!trimmed) return;

  try {
    const threadRef = doc(db, 'supportThreads', params.threadUid);
    const threadSnap = await getDoc(threadRef);
    const now = serverTimestamp();
    const batch = writeBatch(db);

    const isClientSender = params.senderRole === 'client';

    if (!threadSnap.exists()) {
      const threadPayload: Record<string, unknown> = {
        customerUid: params.threadUid,
        customerName: params.customerName.slice(0, 120),
        lastMessage: trimmed.slice(0, 500),
        lastSenderRole: params.senderRole,
        unreadByStaff: isClientSender,
        unreadByCustomer: !isClientSender,
        createdAt: now,
        updatedAt: now,
      };
      if (params.customerEmail) threadPayload.customerEmail = params.customerEmail.slice(0, 160);
      batch.set(threadRef, threadPayload);
    } else {
      batch.update(threadRef, {
        lastMessage: trimmed.slice(0, 500),
        lastSenderRole: params.senderRole,
        unreadByStaff: isClientSender,
        unreadByCustomer: !isClientSender,
        updatedAt: now,
      });
    }

    const msgId = makeSafeId('msg');
    batch.set(doc(db, 'supportThreads', params.threadUid, 'messages', msgId), {
      threadId: params.threadUid,
      senderUid: params.senderUid,
      senderName: params.senderName.slice(0, 120),
      senderRole: params.senderRole,
      content: trimmed,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `supportThreads/${params.threadUid}/messages`);
  }
}

export async function markThreadRead(threadUid: string, readerRole: UserRole): Promise<void> {
  if (isDemoSessionActive()) {
    demoMarkThreadRead(threadUid, readerRole);
    return;
  }
  try {
    const threadRef = doc(db, 'supportThreads', threadUid);
    const snap = await getDoc(threadRef);
    if (!snap.exists()) return;
    await updateDoc(threadRef, {
      ...(readerRole === 'client' ? { unreadByCustomer: false } : { unreadByStaff: false }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportThreads/${threadUid}`);
  }
}

export async function adminCreateUser(params: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredPaymentMethod: PaymentMethod;
  loyaltyPoints: number;
  specialty?: string;
  fleetId?: string;
  isActive: boolean;
}): Promise<string> {
  if (isDemoSessionActive()) {
    return demoAdminCreateUser(params);
  }
  const uid = makeSafeId(params.role === 'client' ? 'cli' : 'emp');
  const referralCode = generateReferralCode(params.firstName);
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const userPayload: Record<string, unknown> = {
      uid,
      firstName: params.firstName.trim().slice(0, 80),
      lastName: params.lastName.trim().slice(0, 80),
      email: params.email.trim().slice(0, 160),
      phone: params.phone.trim().slice(0, 30),
      role: params.role,
      preferredPaymentMethod: params.preferredPaymentMethod,
      loyaltyPoints: Math.min(1000000, Math.max(0, Math.round(Number(params.loyaltyPoints) || 0))),
      referralCode,
      isActive: params.isActive,
      createdAt: now,
      updatedAt: now,
    };

    if (params.specialty?.trim()) {
      userPayload.specialty = params.specialty.trim().slice(0, 100);
    }
    if (params.fleetId?.trim()) {
      userPayload.fleetId = params.fleetId.trim().slice(0, 128);
    }

    batch.set(doc(db, 'users', uid), userPayload);
    batch.set(doc(db, 'referralCodes', referralCode), {
      code: referralCode,
      ownerUid: uid,
      ownerFirstName: params.firstName.trim().slice(0, 80),
      createdAt: now,
    });

    if (params.role === 'staff' || params.role === 'admin') {
      batch.set(doc(db, 'staffPublic', uid), {
        uid,
        displayName: `${params.firstName.trim()} ${params.lastName.trim()}`.slice(0, 120),
        specialty: (params.specialty?.trim() || 'Especialista de Lavagem').slice(0, 100),
        isActive: params.isActive,
        updatedAt: now,
      });
    }

    await batch.commit();
    return uid;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

export async function adminUpdateUser(params: {
  targetUser: UserProfile;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredPaymentMethod: PaymentMethod;
  loyaltyPoints: number;
  specialty?: string;
  fleetId?: string;
  isActive: boolean;
}): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminUpdateUser(params);
    return;
  }
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const userUpdate: Record<string, unknown> = {
      firstName: params.firstName.trim().slice(0, 80),
      lastName: params.lastName.trim().slice(0, 80),
      email: params.email.trim().slice(0, 160),
      phone: params.phone.trim().slice(0, 30),
      role: params.role,
      preferredPaymentMethod: params.preferredPaymentMethod,
      loyaltyPoints: Math.min(1000000, Math.max(0, Math.round(Number(params.loyaltyPoints) || 0))),
      isActive: params.isActive,
      specialty: params.specialty?.trim() ? params.specialty.trim().slice(0, 100) : deleteField(),
      fleetId: params.fleetId?.trim() ? params.fleetId.trim().slice(0, 128) : deleteField(),
      updatedAt: now,
    };

    batch.update(doc(db, 'users', params.targetUser.uid), userUpdate);

    if (params.role === 'staff' || params.role === 'admin') {
      batch.set(doc(db, 'staffPublic', params.targetUser.uid), {
        uid: params.targetUser.uid,
        displayName: `${params.firstName.trim()} ${params.lastName.trim()}`.slice(0, 120),
        specialty: (params.specialty?.trim() || 'Especialista de Lavagem').slice(0, 100),
        isActive: params.isActive,
        updatedAt: now,
      });
    } else {
      batch.delete(doc(db, 'staffPublic', params.targetUser.uid));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUser.uid}`);
  }
}

export async function adminDeleteUser(targetUser: UserProfile): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminDeleteUser(targetUser);
    return;
  }
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', targetUser.uid));
    batch.delete(doc(db, 'staffPublic', targetUser.uid));
    if (targetUser.referralCode) {
      batch.delete(doc(db, 'referralCodes', targetUser.referralCode));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${targetUser.uid}`);
  }
}

export async function adminUpdateUserRole(params: {
  targetUser: UserProfile;
  role: UserRole;
  isActive: boolean;
  specialty?: string;
}): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminUpdateUserRole(params);
    return;
  }
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const userUpdate: Record<string, unknown> = {
      role: params.role,
      isActive: params.isActive,
      updatedAt: now,
    };
    if (params.specialty !== undefined) {
      userUpdate.specialty = params.specialty.trim().slice(0, 100);
    }
    batch.update(doc(db, 'users', params.targetUser.uid), userUpdate);

    if (params.role === 'staff' || params.role === 'admin') {
      batch.set(doc(db, 'staffPublic', params.targetUser.uid), {
        uid: params.targetUser.uid,
        displayName: `${params.targetUser.firstName} ${params.targetUser.lastName}`.slice(0, 120),
        specialty: (params.specialty ?? params.targetUser.specialty ?? 'Especialista de Lavagem').slice(0, 100),
        isActive: params.isActive,
        updatedAt: now,
      });
    } else {
      batch.delete(doc(db, 'staffPublic', params.targetUser.uid));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.targetUser.uid}`);
  }
}

export async function adminUpdateFleetStatus(
  fleetId: string,
  status: FleetAccount['status'],
): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminUpdateFleetStatus(fleetId, status);
    return;
  }
  try {
    await updateDoc(doc(db, 'fleets', fleetId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `fleets/${fleetId}`);
  }
}

export async function adminSaveService(service: ServicePackage): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminSaveService(service);
    return;
  }
  try {
    const id = service.id || makeSafeId('svc');
    await setDoc(doc(db, 'services', id), {
      name: service.name.trim().slice(0, 100),
      description: service.description.trim().slice(0, 300),
      category: service.category,
      basePriceEur: Math.max(1, Number(service.basePriceEur)),
      durationMinutes: Math.max(5, Number(service.durationMinutes)),
      pointsReward: Math.max(0, Number(service.pointsReward)),
      isActive: service.isActive,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'services');
  }
}

export async function adminDeleteService(serviceId: string): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminDeleteService(serviceId);
    return;
  }
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${serviceId}`);
  }
}

export async function fetchInitialServices(): Promise<ServicePackage[]> {
  if (isDemoSessionActive()) {
    return getDemoSnapshot().services;
  }
  try {
    const snap = await getDocs(query(collection(db, 'services'), orderBy('basePriceEur', 'asc'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServicePackage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function ensureSaasPlansSeeded(isAdminUser: boolean): Promise<void> {
  if (!isAdminUser || isDemoSessionActive()) return;
  try {
    const existing = await getDocs(query(collection(db, 'saasPlans'), limit(1)));
    if (!existing.empty) return;

    const batch = writeBatch(db);
    DEFAULT_SAAS_PLANS.forEach((plan, idx) => {
      const ref = doc(db, 'saasPlans', `plan_default_${idx + 1}`);
      batch.set(ref, plan);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'saasPlans');
  }
}

export async function adminSaveSaasPlan(plan: SaasPlan): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminSaveSaasPlan(plan);
    return;
  }
  try {
    const id = plan.id || makeSafeId('plan');
    const cleanFeatures = plan.features
      .map((f) => f.trim().slice(0, 140))
      .filter((f) => f.length > 0)
      .slice(0, 15);
    if (cleanFeatures.length === 0) {
      cleanFeatures.push('Acesso completo ao portal AquaFrota');
    }

    await setDoc(doc(db, 'saasPlans', id), {
      name: plan.name.trim().slice(0, 80),
      audience: plan.audience.trim().slice(0, 160),
      monthlyEur: Math.max(0, Number(plan.monthlyEur) || 0),
      annualEur: Math.max(0, Number(plan.annualEur) || 0),
      highlight: Boolean(plan.highlight),
      ctaLabel: plan.ctaLabel.trim().slice(0, 60) || 'Selecionar Plano',
      sortOrder: Math.max(0, Math.min(100, Number(plan.sortOrder) || 1)),
      isActive: Boolean(plan.isActive),
      features: cleanFeatures,
      baysLimit: plan.baysLimit.trim().slice(0, 60) || '—',
      bookingsLimit: plan.bookingsLimit.trim().slice(0, 60) || '—',
      staffLimit: plan.staffLimit.trim().slice(0, 60) || '—',
      fleetsLimit: plan.fleetsLimit.trim().slice(0, 60) || '—',
      analyticsLevel: plan.analyticsLevel.trim().slice(0, 80) || '—',
      supportLevel: plan.supportLevel.trim().slice(0, 80) || '—',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'saasPlans');
  }
}

export async function adminDeleteSaasPlan(planId: string): Promise<void> {
  if (isDemoSessionActive()) {
    demoAdminDeleteSaasPlan(planId);
    return;
  }
  try {
    await deleteDoc(doc(db, 'saasPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `saasPlans/${planId}`);
  }
}

export async function saveCarWashTenant(tenant: CarWashTenant): Promise<void> {
  demoSaveTenant(tenant);
}

export async function deleteCarWashTenant(tenantId: string): Promise<void> {
  demoDeleteTenant(tenantId);
}

export async function updateSaasReferral(partial: Partial<SaasReferralConfig>): Promise<void> {
  demoUpdateSaasReferral(partial);
}

export async function createTenantPromoVoucher(params: {
  ownerUid: string;
  code: string;
  discountPercent: number;
  discountFixedEur: number;
  expiresAt: string;
  description?: string;
  maxUses?: number;
}): Promise<Voucher> {
  if (isDemoSessionActive()) {
    return demoCreateTenantVoucher(params);
  }
  const cleanCode = params.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (cleanCode.length < 4) {
    throw new Error('O código do voucher deve ter pelo menos 4 caracteres.');
  }
  if (!params.expiresAt) {
    throw new Error('Defina uma data de validade para o voucher.');
  }
  const id = makeSafeId('vch_tnt');
  const now = serverTimestamp();
  const payload = {
    code: cleanCode,
    ownerUid: params.ownerUid,
    type: 'admin_promo' as const,
    discountPercent: Math.min(100, Math.max(0, Number(params.discountPercent) || 0)),
    discountFixedEur: Math.max(0, Number(params.discountFixedEur) || 0),
    pointsCost: 0,
    status: 'active' as const,
    expiresAt: params.expiresAt,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'vouchers', id), payload);
  return {
    id,
    code: cleanCode,
    ownerUid: params.ownerUid,
    type: 'tenant_promo',
    discountPercent: payload.discountPercent,
    discountFixedEur: payload.discountFixedEur,
    pointsCost: 0,
    status: 'active',
    expiresAt: params.expiresAt,
    description: params.description?.trim(),
    maxUses: params.maxUses,
    usedCount: 0,
  };
}

export async function updateVoucherStatus(
  voucherId: string,
  status: VoucherStatus,
): Promise<void> {
  if (isDemoSessionActive()) {
    demoUpdateVoucherStatus(voucherId, status);
    return;
  }
  try {
    await updateDoc(doc(db, 'vouchers', voucherId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vouchers/${voucherId}`);
  }
}

export async function deleteVoucher(voucherId: string): Promise<void> {
  if (isDemoSessionActive()) {
    demoDeleteVoucher(voucherId);
    return;
  }
  try {
    await deleteDoc(doc(db, 'vouchers', voucherId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vouchers/${voucherId}`);
  }
}


