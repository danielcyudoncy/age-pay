import { useRouter } from "expo-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth } from "../../firebase/config";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email) {
      Alert.alert("Validation", "Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        "Email Sent",
        "Check your inbox for password reset instructions.",
      );
      router.replace("/(auth)/login");
    } catch (error: any) {
      console.warn("[Auth] reset password error", error);
      Alert.alert(
        "Unable to send reset email",
        error.message || "Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 justify-center bg-background px-8">
      <View className="bg-surface p-6 rounded-3xl shadow-sm border border-slate-200">
        <Text className="text-3xl font-inter font-bold text-primary mb-4">
          Reset Password
        </Text>
        <Text className="text-sm font-inter text-slate-600 mb-6">
          Enter your registration email and we&apos;ll send a link to reset your
          password.
        </Text>

        <TextInput
          className="border border-slate-300 rounded p-3 mb-6 font-inter text-base"
          placeholder="Email address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TouchableOpacity
          className="bg-primary rounded p-4 items-center mb-4"
          onPress={handleReset}
          disabled={loading}
        >
          <Text className="text-white font-inter font-semibold text-lg">
            {loading ? "Sending..." : "Send Reset Link"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
          <Text className="font-inter text-center text-primary">
            Back to login
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
