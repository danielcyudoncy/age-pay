import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    fetchObligationsForMember,
    fetchRecentPaymentsForMember,
} from "../../firebase/firestore";
import { Obligation, Payment } from "../../models";
import { useStore } from "../../store/useStore";

export default function StatementsScreen() {
  const user = useStore((state) => state.user);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadStatement = async () => {
      if (!user) return;
      try {
        const [memberObligations, recentPayments] = await Promise.all([
          fetchObligationsForMember(user.id),
          fetchRecentPaymentsForMember(user.id),
        ]);
        if (!mounted) return;
        setObligations(memberObligations);
        setPayments(recentPayments.slice(0, 6));
      } catch (error) {
        console.warn("[Statements] load error", error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadStatement();
    return () => {
      mounted = false;
    };
  }, [user]);

  const totalPaid = useMemo(
    () => payments.reduce((sum, payment) => sum + payment.amount, 0),
    [payments],
  );

  const totalOutstanding = useMemo(
    () => obligations.reduce((sum, item) => sum + item.outstandingBalance, 0),
    [obligations],
  );

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <Text className="font-inter font-bold text-2xl text-primary mb-4">
        Full Account Statement
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#1a2b4c" />
      ) : (
        <>
          <View className="bg-surface rounded-xl border border-slate-200 p-5 mb-5">
            <Text className="font-inter font-medium text-slate-500 mb-2">
              Member
            </Text>
            <Text className="font-inter font-semibold text-lg text-primary">
              {user?.name}
            </Text>
            <Text className="font-mono text-slate-500">{user?.email}</Text>
          </View>

          <View className="bg-primary/5 rounded-xl border border-primary/20 p-5 mb-5">
            <Text className="font-inter text-slate-500 mb-3">
              Statement Summary
            </Text>
            <View className="flex-row justify-between mb-2">
              <Text className="font-inter text-slate-700">Total paid</Text>
              <Text className="font-mono font-bold text-secondary">
                ₦{totalPaid.toLocaleString()}
              </Text>
            </View>
            <View className="flex-row justify-between mb-2">
              <Text className="font-inter text-slate-700">
                Total outstanding
              </Text>
              <Text className="font-mono font-bold text-error">
                ₦{totalOutstanding.toLocaleString()}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="font-inter text-slate-700">
                Open obligations
              </Text>
              <Text className="font-mono text-slate-700">
                {
                  obligations.filter((item) => item.outstandingBalance > 0)
                    .length
                }
              </Text>
            </View>
          </View>

          <Text className="font-inter font-semibold text-lg text-primary mb-3">
            Recent Payments
          </Text>
          {payments.length === 0 ? (
            <Text className="font-inter text-slate-500 mb-5">
              No payment history yet.
            </Text>
          ) : (
            payments.map((payment) => (
              <View
                key={payment.id}
                className="bg-surface rounded-lg border border-slate-200 p-4 mb-3"
              >
                <View className="flex-row justify-between mb-1">
                  <Text className="font-inter font-medium text-primary">
                    {payment.method}
                  </Text>
                  <Text className="font-mono font-bold text-secondary">
                    ₦{payment.amount.toLocaleString()}
                  </Text>
                </View>
                <Text className="font-inter text-sm text-slate-500">
                  {new Date(payment.date).toLocaleDateString("en-NG")}
                </Text>
              </View>
            ))
          )}

          <Text className="font-inter font-semibold text-lg text-primary mb-3">
            Obligation Details
          </Text>
          {obligations.length === 0 ? (
            <Text className="font-inter text-slate-500">
              No obligations recorded.
            </Text>
          ) : (
            obligations.map((obligation) => (
              <View
                key={obligation.id}
                className="bg-surface rounded-lg border border-slate-200 p-4 mb-3"
              >
                <Text className="font-inter font-medium text-primary mb-2">
                  {obligation.title}
                </Text>
                <Text className="font-inter text-sm text-slate-500 mb-1">
                  Due {new Date(obligation.dueDate).toLocaleDateString("en-NG")}
                </Text>
                <Text className="font-inter text-sm text-slate-500 mb-1">
                  Paid: ₦{obligation.amountPaid.toLocaleString()} / ₦
                  {obligation.totalRequiredAmount.toLocaleString()}
                </Text>
                <Text className="font-inter text-sm text-slate-500">
                  Status: {obligation.status}
                </Text>
              </View>
            ))
          )}

          <TouchableOpacity
            className="bg-secondary rounded p-4 items-center mt-4"
            onPress={() =>
              Alert.alert(
                "Statement Ready",
                "This summary can be exported in the next release.",
              )
            }
          >
            <Text className="font-inter font-semibold text-white">
              Export Statement
            </Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}
