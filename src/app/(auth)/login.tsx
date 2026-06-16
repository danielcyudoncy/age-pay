import { useRouter } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth } from "../../firebase/config";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter both email and password.");
      return;
    }

    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);
      router.replace("/");
    } catch (error: any) {
      console.warn("[Auth] login error", error);
      Alert.alert("Login Failed", `${error.code || ""} ${error.message || ""}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 justify-center px-8 bg-background">
      <View className="mb-10 items-center">
        <Text className="text-4xl font-inter font-bold text-primary mb-2">
          AgePay
        </Text>
        <Text className="text-base font-inter text-primary/70 text-center">
          Institutional Ledger for Age Grade Associations
        </Text>
      </View>

      <View className="bg-surface p-6 rounded-lg shadow-sm border border-slate-200">
        <Text className="text-xl font-inter font-semibold text-primary mb-6">
          Member Login
        </Text>

        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Email Address
        </Text>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Password
        </Text>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-3 font-inter text-base"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          className="mb-6"
          onPress={() => router.push("/(auth)/forgot-password")}
        >
          <Text className="font-inter text-sm text-primary text-right">
            Forgot password?
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-primary rounded p-4 items-center"
          onPress={handleLogin}
          disabled={loading}
        >
          <Text className="text-white font-inter font-semibold text-lg">
            {loading ? "Logging in..." : "Log In"}
          </Text>
        </TouchableOpacity>

        <View className="mt-6 flex-row justify-center">
          <Text className="font-inter text-slate-600">
            Don&apos;t have an account?{" "}
          </Text>
          <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
            <Text className="font-inter font-semibold text-primary">
              Register here
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
