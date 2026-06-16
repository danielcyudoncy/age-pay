import { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    Share,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import {
    approvePayment,
    createExpense,
    createLevyAndGenerateObligations,
    fetchMembers,
    fetchPendingPayments,
    fetchTreasuryOverview,
    recordCashPaymentForMember,
} from "../../firebase/firestore";
import { Payment, Role, User } from "../../models";
import { useStore } from "../../store/useStore";

export default function TreasuryScreen() {
  const user = useStore((state) => state.user);
  const [overview, setOverview] = useState({
    totalCollected: 0,
    outstanding: 0,
    pendingPayments: 0,
  });
  const [pendingPayments, setPendingPayments] = useState<Payment[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const activeMemberId =
    selectedMemberId && members.some((member) => member.id === selectedMemberId)
      ? selectedMemberId
      : members[0]?.id ?? "";
  const [cashPaymentAmount, setCashPaymentAmount] = useState("");
  const [cashPaymentReference, setCashPaymentReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [levyName, setLevyName] = useState("");
  const [levyDescription, setLevyDescription] = useState("");
  const [levyAmount, setLevyAmount] = useState("");
  const [levyDueDate, setLevyDueDate] = useState("");
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");

  useEffect(() => {
    let mounted = true;
    const loadTreasury = async () => {
      if (
        !user ||
        (user.role !== Role.TREASURER && user.role !== Role.PRESIDENT)
      )
        return;
      setLoading(true);
      try {
        const [overviewData, pending, memberList] = await Promise.all([
          fetchTreasuryOverview(),
          fetchPendingPayments(),
          fetchMembers(),
        ]);
        if (!mounted) return;
        setOverview(overviewData);
        setPendingPayments(pending);
        setMembers(memberList);
      } catch (error: any) {
        console.warn("[Treasury] load error", error);
        Alert.alert("Unable to load treasury data", "Please try again later.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadTreasury();
    return () => {
      mounted = false;
    };
  }, [user]);

  const handleExportReceipt = async (payment: Payment) => {
    const member = members.find((member) => member.id === payment.memberId);
    const receiptText = `AgePay Treasury Receipt\n\nReceipt ID: ${payment.id}\nMember: ${member?.name ?? "Unknown member"}\nAmount: ₦${payment.amount.toLocaleString()}\nMethod: ${payment.method}\nStatus: ${payment.status}\nReference: ${payment.referenceId ?? "N/A"}\nDate: ${new Date(payment.date).toLocaleDateString("en-NG")}\nVerified By: ${payment.verifiedBy ?? "Pending"}`;

    try {
      await Share.share({
        title: `Receipt ${payment.referenceId ?? payment.id}`,
        message: receiptText,
      });
    } catch (error: any) {
      console.warn("[Treasury] receipt share error", error);
      Alert.alert("Unable to export receipt", "Please try again.");
    }
  };

  const handleRecordCashPayment = async () => {
    if (!activeMemberId || !cashPaymentAmount) {
      Alert.alert("Validation", "Please select a member and enter an amount.");
      return;
    }
    if (!user) return;

    const parsedAmount = Number(cashPaymentAmount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert("Validation", "Enter a valid positive amount.");
      return;
    }

    setLoading(true);
    try {
      await recordCashPaymentForMember(
        activeMemberId,
        parsedAmount,
        user.id,
        cashPaymentReference || `CASH-${Date.now()}`,
      );

      const [overviewData, pending] = await Promise.all([
        fetchTreasuryOverview(),
        fetchPendingPayments(),
      ]);
      setOverview(overviewData);
      setPendingPayments(pending);
      setCashPaymentAmount("");
      setCashPaymentReference("");
      Alert.alert("Cash Payment Recorded", "The cash payment has been saved.");
    } catch (error: any) {
      console.warn("[Treasury] cash payment error", error);
      Alert.alert("Unable to record cash payment", "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (payment: Payment) => {
    if (!user) return;
    setLoading(true);
    try {
      await approvePayment(payment.id, user.id);
      const pending = await fetchPendingPayments();
      const overviewData = await fetchTreasuryOverview();
      setPendingPayments(pending);
      setOverview(overviewData);
      Alert.alert("Payment Approved", "The offline payment has been verified.");
    } catch (error: any) {
      console.warn("[Treasury] approve error", error);
      Alert.alert("Action Failed", "Unable to verify payment.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLevy = async () => {
    if (!levyName || !levyAmount || !levyDueDate) {
      Alert.alert("Validation", "Please fill levy name, amount, and due date.");
      return;
    }
    setLoading(true);
    try {
      await createLevyAndGenerateObligations({
        name: levyName,
        description: levyDescription,
        amountPerMember: Number(levyAmount),
        dueDate: new Date(levyDueDate).getTime(),
        targetGroup: "All Members",
        allowPartialPayments: true,
      });
      const overviewData = await fetchTreasuryOverview();
      setOverview(overviewData);
      setLevyName("");
      setLevyDescription("");
      setLevyAmount("");
      setLevyDueDate("");
      Alert.alert("Levy Created", "A new levy has been scheduled for members.");
    } catch (error: any) {
      console.warn("[Treasury] create levy error", error);
      Alert.alert("Unable to create levy", "Check the details and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExpense = async () => {
    if (!expenseTitle || !expenseCategory || !expenseAmount) {
      Alert.alert("Validation", "Please complete the expense details.");
      return;
    }
    setLoading(true);
    try {
      await createExpense({
        title: expenseTitle,
        category: expenseCategory,
        amount: Number(expenseAmount),
        date: Date.now(),
        createdBy: user?.id ?? "",
      });
      setExpenseTitle("");
      setExpenseCategory("");
      setExpenseAmount("");
      Alert.alert("Expense Recorded", "The treasury expense has been saved.");
    } catch (error: any) {
      console.warn("[Treasury] expense error", error);
      Alert.alert("Unable to record expense", "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user || (user.role !== Role.TREASURER && user.role !== Role.PRESIDENT)) {
    return (
      <View className="flex-1 bg-background p-4 justify-center items-center">
        <Text className="font-inter text-xl font-semibold text-primary mb-2">
          Access denied
        </Text>
        <Text className="font-inter text-sm text-slate-500 text-center">
          Treasury controls are available only to users with the Treasurer or
          President role.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <View className="mb-6">
        <Text className="font-inter font-bold text-2xl text-primary">
          Treasury Control
        </Text>
      </View>

      <View className="flex-row gap-4 mb-6">
        <View className="flex-1 bg-surface rounded-lg p-4 border border-slate-200">
          <Text className="font-inter text-slate-500 text-sm mb-1">
            Total Collected
          </Text>
          <Text className="font-mono font-bold text-2xl text-secondary">
            ₦{overview.totalCollected.toLocaleString()}
          </Text>
        </View>
        <View className="flex-1 bg-surface rounded-lg p-4 border border-slate-200">
          <Text className="font-inter text-slate-500 text-sm mb-1">
            Outstanding
          </Text>
          <Text className="font-mono font-bold text-2xl text-error">
            ₦{overview.outstanding.toLocaleString()}
          </Text>
        </View>
      </View>

      <Text className="font-inter font-semibold text-lg text-primary mb-4">
        Verify Offline Payments
      </Text>
      {loading ? (
        <Text className="font-inter text-slate-500 mb-4">
          Updating pending payments...
        </Text>
      ) : pendingPayments.length === 0 ? (
        <Text className="font-inter text-slate-500 mb-4">
          No offline payments awaiting verification.
        </Text>
      ) : (
        pendingPayments.map((payment) => (
          <View
            key={payment.id}
            className="bg-surface rounded-lg border border-slate-200 p-4 mb-3"
          >
            <View className="flex-row justify-between mb-1">
              <Text className="font-inter font-medium text-primary">
                Reference
              </Text>
              <Text className="font-mono font-bold text-secondary">
                {payment.referenceId}
              </Text>
            </View>
            <Text className="font-inter text-sm text-slate-500 mb-3">
              ₦{payment.amount.toLocaleString()} requested on{" "}
              {new Date(payment.date).toLocaleDateString("en-NG")}
            </Text>
            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-primary rounded p-3 items-center"
                onPress={() => handleApprove(payment)}
              >
                <Text className="font-inter font-semibold text-white">
                  Approve Payment
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-slate-700 rounded p-3 items-center"
                onPress={() => handleExportReceipt(payment)}
              >
                <Text className="font-inter font-semibold text-white">
                  Export Receipt
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <Text className="font-inter font-semibold text-lg text-primary mb-4 mt-6">
        Record Cash Payment
      </Text>
      <View className="bg-surface rounded-lg border border-slate-200 p-4 mb-6">
        <Text className="font-inter text-slate-500 text-sm mb-2">
          Select member for the payment
        </Text>
        <View className="flex-row flex-wrap gap-2 mb-3">
          {members.map((member) => (
            <TouchableOpacity
              key={member.id}
              className={`rounded-full border px-3 py-2 ${
                member.id === activeMemberId
                  ? "border-secondary bg-secondary/10"
                  : "border-slate-300 bg-white"
              }`}
              onPress={() => setSelectedMemberId(member.id)}
            >
              <Text
                className={`font-inter text-sm ${
                  activeMemberId === member.id
                    ? "text-secondary"
                    : "text-slate-700"
                }`}
              >
                {member.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Amount"
          value={cashPaymentAmount}
          onChangeText={setCashPaymentAmount}
          keyboardType="numeric"
        />
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="Reference ID (optional)"
          value={cashPaymentReference}
          onChangeText={setCashPaymentReference}
        />
        <TouchableOpacity
          className="bg-secondary rounded p-4 items-center"
          onPress={handleRecordCashPayment}
          disabled={loading}
        >
          <Text className="font-inter font-semibold text-white">
            Record Cash Payment
          </Text>
        </TouchableOpacity>
      </View>

      <Text className="font-inter font-semibold text-lg text-primary mb-4 mt-6">
        Create New Levy
      </Text>
      <View className="bg-surface rounded-lg border border-slate-200 p-4 mb-6">
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Levy title"
          value={levyName}
          onChangeText={setLevyName}
        />
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Amount per member"
          value={levyAmount}
          onChangeText={setLevyAmount}
          keyboardType="numeric"
        />
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Due date (YYYY-MM-DD)"
          value={levyDueDate}
          onChangeText={setLevyDueDate}
        />
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="Description (optional)"
          value={levyDescription}
          onChangeText={setLevyDescription}
        />
        <TouchableOpacity
          className="bg-secondary rounded p-4 items-center"
          onPress={handleCreateLevy}
          disabled={loading}
        >
          <Text className="font-inter font-semibold text-white">
            Schedule Levy
          </Text>
        </TouchableOpacity>
      </View>

      <Text className="font-inter font-semibold text-lg text-primary mb-4">
        Record Treasury Expense
      </Text>
      <View className="bg-surface rounded-lg border border-slate-200 p-4 mb-8">
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Expense title"
          value={expenseTitle}
          onChangeText={setExpenseTitle}
        />
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Category"
          value={expenseCategory}
          onChangeText={setExpenseCategory}
        />
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="Amount"
          value={expenseAmount}
          onChangeText={setExpenseAmount}
          keyboardType="numeric"
        />
        <TouchableOpacity
          className="bg-primary rounded p-4 items-center"
          onPress={handleCreateExpense}
          disabled={loading}
        >
          <Text className="font-inter font-semibold text-white">
            Save Expense
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
