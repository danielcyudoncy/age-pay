import { useEffect, useState } from "react";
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
    recordPaymentForObligation,
} from "../../firebase/firestore";
import { Obligation, ObligationStatus } from "../../models";
import { useStore } from "../../store/useStore";

export default function ObligationsScreen() {
  const user = useStore((state) => state.user);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadObligations = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const records = await fetchObligationsForMember(user.id);
        if (mounted) {
          setObligations(records);
        }
      } catch (error: any) {
        console.warn("[Obligations] failed to load", error);
        Alert.alert("Unable to load obligations", "Please try again later.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadObligations();
    return () => {
      mounted = false;
    };
  }, [user]);

  const handlePayNow = async (obligation: Obligation) => {
    setProcessingId(obligation.id);
    try {
      await recordPaymentForObligation(obligation);
      const refreshed = await fetchObligationsForMember(user!.id);
      setObligations(refreshed);
      Alert.alert(
        "Payment Recorded",
        "Your payment has been recorded successfully.",
      );
    } catch (error: any) {
      console.warn("[Obligations] payment error", error);
      Alert.alert(
        "Payment Failed",
        "Unable to process payment. Please try again.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const unpaid = obligations.filter(
    (item) => item.status !== ObligationStatus.PAID,
  );
  const paid = obligations.filter(
    (item) => item.status === ObligationStatus.PAID,
  );

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <View className="flex-row justify-between items-center mb-6">
        <Text className="font-inter font-bold text-2xl text-primary">
          All Obligations
        </Text>
        <Text className="font-inter text-sm text-slate-500">
          {obligations.length} records
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1a2b4c" />
      ) : (
        <>
          <Text className="font-inter font-medium text-slate-500 mb-3 uppercase text-xs tracking-wider">
            Unpaid
          </Text>

          {unpaid.length === 0 ? (
            <Text className="font-inter text-slate-500 mb-6">
              No unpaid obligations.
            </Text>
          ) : (
            unpaid.map((obligation) => (
              <View
                key={obligation.id}
                className="bg-surface rounded-lg border border-slate-200 p-4 mb-3"
              >
                <View className="flex-row justify-between mb-2">
                  <Text className="font-inter font-medium text-primary text-base">
                    {obligation.title}
                  </Text>
                  <Text className="font-mono font-bold text-error">
                    ₦{obligation.outstandingBalance.toLocaleString()}
                  </Text>
                </View>
                <Text className="font-inter text-sm text-slate-500 mb-3">
                  Due {new Date(obligation.dueDate).toLocaleDateString("en-NG")}
                </Text>
                <TouchableOpacity
                  className="bg-secondary rounded p-3 items-center"
                  onPress={() => handlePayNow(obligation)}
                  disabled={processingId === obligation.id}
                >
                  <Text className="font-inter font-semibold text-white">
                    {processingId === obligation.id
                      ? "Processing..."
                      : "Pay Now"}
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          <Text className="font-inter font-medium text-slate-500 mb-3 mt-6 uppercase text-xs tracking-wider">
            Paid
          </Text>

          {paid.length === 0 ? (
            <Text className="font-inter text-slate-500">
              No payments have been completed yet.
            </Text>
          ) : (
            paid.map((obligation) => (
              <View
                key={obligation.id}
                className="bg-surface rounded-lg border border-slate-200 p-4 mb-3 opacity-90"
              >
                <View className="flex-row justify-between mb-1">
                  <Text className="font-inter font-medium text-primary text-base">
                    {obligation.title}
                  </Text>
                  <Text className="font-mono font-bold text-secondary">
                    ₦{obligation.totalRequiredAmount.toLocaleString()}
                  </Text>
                </View>
                <Text className="font-inter text-sm text-slate-500 mb-2">
                  Paid in full on{" "}
                  {new Date(obligation.dueDate).toLocaleDateString("en-NG")}
                </Text>
                <TouchableOpacity className="border border-slate-300 rounded p-2 items-center">
                  <Text className="font-inter font-medium text-slate-600 text-sm">
                    View Receipt
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}
