import { useRouter } from "expo-router";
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
import { Obligation } from "../../models";
import { useStore } from "../../store/useStore";

export default function HomeScreen() {
  const user = useStore((state) => state.user);
  const router = useRouter();

  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [obligationsLoading, setObligationsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadAccountData = async () => {
      if (!user) return;
      setObligationsLoading(true);
      setPaymentsLoading(true);
      try {
        const [memberObligations] = await Promise.all([
          fetchObligationsForMember(user.id),
          fetchRecentPaymentsForMember(user.id),
        ]);
        if (!mounted) return;
        setObligations(memberObligations);
      } catch (error: any) {
        console.warn("[Home] failed to load account data", error);
        Alert.alert("Unable to load dashboard", "Please try again later.");
      } finally {
        if (mounted) {
          setObligationsLoading(false);
          setPaymentsLoading(false);
        }
      }
    };

    loadAccountData();
    return () => {
      mounted = false;
    };
  }, [user]);

  const outstanding = useMemo(
    () =>
      obligations.reduce(
        (sum, obligation) => sum + obligation.outstandingBalance,
        0,
      ),
    [obligations],
  );

  const nextDueObligation = useMemo(() => {
    return obligations
      .filter((obligation) => obligation.outstandingBalance > 0)
      .sort((a, b) => a.dueDate - b.dueDate)[0];
  }, [obligations]);

  const recentActivity = useMemo(() => {
    return obligations.slice(0, 2);
  }, [obligations]);

  const formattedNextDue = nextDueObligation
    ? new Date(nextDueObligation.dueDate).toLocaleDateString("en-NG", {
        month: "short",
        day: "numeric",
      })
    : "No pending obligations";

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <View className="mb-6 flex-row justify-between items-start">
        <View>
          <Text className="font-inter text-lg text-slate-600">
            Welcome back,
          </Text>
          <Text className="font-inter font-bold text-2xl text-primary">
            {user?.name || user?.email || "Member"}
          </Text>
          <View className="bg-primary/10 self-start px-2 py-1 rounded mt-2">
            <Text className="font-mono text-primary text-xs">{user?.role}</Text>
          </View>
        </View>
        <View>
          <TouchableOpacity
            className="bg-secondary px-3 py-2 rounded"
            onPress={() => router.push("/(dashboard)/obligations")}
          >
            <Text className="font-inter text-white font-semibold">
              View obligations
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="bg-primary rounded-xl p-6 shadow-md mb-6">
        <Text className="font-inter text-primary-fixed-dim text-sm mb-2">
          Total Outstanding
        </Text>
        <Text className="font-mono font-bold text-4xl text-white">
          ₦{outstanding.toLocaleString()}
        </Text>

        <View className="mt-6 flex-row justify-between items-center border-t border-primary-fixed-variant pt-4">
          <View>
            <Text className="font-inter text-primary-fixed-dim text-xs">
              Next Due: {formattedNextDue}
            </Text>
          </View>
          <TouchableOpacity
            className="bg-secondary px-4 py-2 rounded"
            onPress={() => router.push("/(dashboard)/obligations")}
          >
            <Text className="font-inter font-semibold text-white">Pay Now</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text className="font-inter font-semibold text-lg text-primary mb-4">
        Recent obligations
      </Text>

      {obligationsLoading ? (
        <ActivityIndicator size="small" color="#1a2b4c" />
      ) : recentActivity.length === 0 ? (
        <Text className="font-inter text-slate-500">No obligations found.</Text>
      ) : (
        recentActivity.map((item) => (
          <View
            key={item.id}
            className="bg-surface rounded-lg border border-slate-200 p-4 mb-3"
          >
            <View className="flex-row justify-between mb-2">
              <Text className="font-inter font-medium text-primary text-base">
                {item.title}
              </Text>
              <Text className="font-mono font-bold text-secondary">
                ₦{item.outstandingBalance.toLocaleString()}
              </Text>
            </View>
            <Text className="font-inter text-sm text-slate-500 mb-2">
              Due {new Date(item.dueDate).toLocaleDateString("en-NG")}
            </Text>
            <View className="flex-row justify-between items-center">
              <View>
                <Text className="font-inter text-sm text-slate-700">
                  Status: {item.status}
                </Text>
              </View>
              <TouchableOpacity
                className="bg-primary/10 rounded px-3 py-2"
                onPress={() => router.push("/(dashboard)/obligations")}
              >
                <Text className="font-inter text-primary text-sm">Manage</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <View className="bg-surface rounded-lg border border-slate-200 p-4">
        <Text className="font-inter font-semibold text-primary mb-2">
          Account summary
        </Text>
        <Text className="font-inter text-sm text-slate-600 mb-1">
          {outstanding === 0
            ? "You are fully paid up."
            : `You have ₦${outstanding.toLocaleString()} outstanding.`}
        </Text>
        <Text className="font-inter text-sm text-slate-500">
          {paymentsLoading
            ? "Updating activity..."
            : "Manage payments, review obligations and keep your account current."}
        </Text>
      </View>
    </ScrollView>
  );
}
