import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    orderBy,
    query,
    updateDoc,
    where,
    writeBatch,
} from "firebase/firestore";
import {
    Expense,
    LevyTemplate,
    Obligation,
    ObligationStatus,
    ObligationType,
    Payment,
    PaymentMethod,
    PaymentStatus,
    Role,
    User,
} from "../models";
import { db } from "./config";

const usersRef = collection(db, "users");
const obligationsRef = collection(db, "obligations");
const paymentsRef = collection(db, "payments");
const expensesRef = collection(db, "expenses");
const leviesRef = collection(db, "levies");

export async function fetchUserDocument(uid: string): Promise<User | null> {
  const userDoc = await getDoc(doc(usersRef, uid));
  if (!userDoc.exists()) {
    return null;
  }
  return {
    id: uid,
    ...(userDoc.data() as Omit<User, "id">),
  };
}

export async function ensureUserDocument(user: User) {
  await updateDoc(doc(usersRef, user.id), {
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    createdAt: user.createdAt,
  }).catch(async () => {
    await addDoc(usersRef, {
      ...user,
      id: user.id,
    });
  });
}

export async function fetchObligationsForMember(
  memberId: string,
): Promise<Obligation[]> {
  const obligationsQuery = query(
    obligationsRef,
    where("memberId", "==", memberId),
    orderBy("dueDate", "asc"),
  );
  const snapshot = await getDocs(obligationsQuery);
  return snapshot.docs.map((docSnapshot) => ({
    id: docSnapshot.id,
    ...(docSnapshot.data() as Omit<Obligation, "id">),
  }));
}

export async function fetchRecentPaymentsForMember(
  memberId: string,
): Promise<Payment[]> {
  const paymentsQuery = query(
    paymentsRef,
    where("memberId", "==", memberId),
    orderBy("date", "desc"),
  );
  const snapshot = await getDocs(paymentsQuery);
  return snapshot.docs.map((docSnapshot) => ({
    id: docSnapshot.id,
    ...(docSnapshot.data() as Omit<Payment, "id">),
  }));
}

export async function recordPaymentForObligation(
  obligation: Obligation,
): Promise<void> {
  const amount = obligation.outstandingBalance;
  if (amount <= 0) {
    return;
  }

  await addDoc(paymentsRef, {
    memberId: obligation.memberId,
    amount,
    date: Date.now(),
    method: PaymentMethod.ONLINE,
    status: PaymentStatus.COMPLETED,
    linkedObligations: [obligation.id],
    referenceId: `PAY-${Date.now()}`,
    verifiedBy: null,
  });

  await updateDoc(doc(obligationsRef, obligation.id), {
    amountPaid: obligation.amountPaid + amount,
    outstandingBalance: Math.max(0, obligation.outstandingBalance - amount),
    status:
      obligation.outstandingBalance - amount <= 0
        ? ObligationStatus.PAID
        : ObligationStatus.PARTIAL,
    updatedAt: Date.now(),
  });
}

export async function fetchTreasuryOverview() {
  const allPayments = await getDocs(paymentsRef);
  const allObligations = await getDocs(obligationsRef);

  let totalCollected = 0;
  let outstanding = 0;
  let pendingPayments = 0;

  allPayments.docs.forEach((docSnapshot) => {
    const payment = docSnapshot.data() as Omit<Payment, "id">;
    if (payment.status === PaymentStatus.COMPLETED) {
      totalCollected += payment.amount;
    }
    if (payment.status === PaymentStatus.PENDING) {
      pendingPayments += 1;
    }
  });

  allObligations.docs.forEach((docSnapshot) => {
    const obligation = docSnapshot.data() as Omit<Obligation, "id">;
    if (obligation.status !== ObligationStatus.PAID) {
      outstanding += obligation.outstandingBalance;
    }
  });

  return {
    totalCollected,
    outstanding,
    pendingPayments,
  };
}

export async function fetchPendingPayments(): Promise<Payment[]> {
  const pendingQuery = query(
    paymentsRef,
    where("status", "==", PaymentStatus.PENDING),
    orderBy("date", "desc"),
  );
  const snapshot = await getDocs(pendingQuery);
  return snapshot.docs.map((docSnapshot) => ({
    id: docSnapshot.id,
    ...(docSnapshot.data() as Omit<Payment, "id">),
  }));
}

export async function fetchMembers(): Promise<User[]> {
  const snapshot = await getDocs(
    query(
      usersRef,
      where("role", "in", [Role.MEMBER, Role.TREASURER, Role.PRESIDENT]),
    ),
  );
  return snapshot.docs
    .map((docSnapshot) => ({
      id: docSnapshot.id,
      ...(docSnapshot.data() as Omit<User, "id">),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function recordCashPaymentForMember(
  memberId: string,
  amount: number,
  treasurerId: string,
  referenceId: string,
): Promise<Payment> {
  const paymentRef = await addDoc(paymentsRef, {
    memberId,
    amount,
    date: Date.now(),
    method: PaymentMethod.CASH,
    status: PaymentStatus.COMPLETED,
    referenceId,
    linkedObligations: [],
    verifiedBy: treasurerId,
    verifiedAt: Date.now(),
  });

  return {
    id: paymentRef.id,
    memberId,
    amount,
    date: Date.now(),
    method: PaymentMethod.CASH,
    status: PaymentStatus.COMPLETED,
    referenceId,
    linkedObligations: [],
    verifiedBy: treasurerId,
  } as Payment;
}

export async function approvePayment(paymentId: string, treasurerId: string) {
  await updateDoc(doc(paymentsRef, paymentId), {
    status: PaymentStatus.COMPLETED,
    verifiedBy: treasurerId,
    verifiedAt: Date.now(),
  });
}

export async function createExpense(expense: Omit<Expense, "id">) {
  await addDoc(expensesRef, {
    ...expense,
    createdAt: Date.now(),
  });
}

export async function fetchExpenses(): Promise<Expense[]> {
  const snapshot = await getDocs(query(expensesRef, orderBy("date", "desc")));
  return snapshot.docs.map((docSnapshot) => ({
    id: docSnapshot.id,
    ...(docSnapshot.data() as Omit<Expense, "id">),
  }));
}

export async function createLevyAndGenerateObligations(
  template: Omit<LevyTemplate, "id">,
) {
  const batch = writeBatch(db);
  const levyDoc = doc(leviesRef);
  batch.set(levyDoc, {
    ...template,
    createdAt: Date.now(),
  });

  const memberQuery = query(
    usersRef,
    where("role", "in", [Role.MEMBER, Role.TREASURER, Role.PRESIDENT]),
  );
  const memberDocs = await getDocs(memberQuery);
  memberDocs.forEach((memberDoc) => {
    batch.set(doc(obligationsRef), {
      title: template.name,
      description: template.description,
      type: ObligationType.SPECIAL_LEVY,
      totalRequiredAmount: template.amountPerMember,
      amountPaid: 0,
      outstandingBalance: template.amountPerMember,
      dueDate: template.dueDate,
      status: ObligationStatus.UNPAID,
      memberId: memberDoc.id,
      createdAt: Date.now(),
      levyId: levyDoc.id,
    });
  });

  await batch.commit();
}
