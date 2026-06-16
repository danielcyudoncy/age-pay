import { useRouter } from "expo-router";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useState } from "react";
import {
    Alert,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { auth, db } from "../../firebase/config";
import { Role } from "../../models";

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(Role.MEMBER);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert("Error", "Please fill in all required fields.");
      return;
    }

    try {
      setLoading(true);
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );

      try {
        await updateProfile(userCredential.user, {
          displayName: name,
        });
      } catch (profileError: any) {
        console.warn("[Auth] failed to update auth profile:", profileError);
      }

      try {
        await setDoc(doc(db, "users", userCredential.user.uid), {
          name,
          email,
          phone,
          role,
          createdAt: Date.now(),
        });
      } catch (firestoreError: any) {
        console.warn(
          "[Firestore] failed to create user document:",
          firestoreError,
        );
      }

      router.replace("/");
    } catch (error: any) {
      Alert.alert("Registration Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        padding: 32,
        justifyContent: "center",
        minHeight: "100%",
      }}
    >
      <View className="mb-8 items-center">
        <Text className="text-3xl font-inter font-bold text-primary mb-2">
          Create Account
        </Text>
        <Text className="text-base font-inter text-slate-500 text-center">
          Join the AgePay financial network
        </Text>
      </View>

      <View className="bg-surface p-6 rounded-lg shadow-sm border border-slate-200">
        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Full Name *
        </Text>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="e.g. John Doe"
          value={name}
          onChangeText={setName}
        />

        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Email Address *
        </Text>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="e.g. john@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Phone Number
        </Text>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-4 font-inter text-base"
          placeholder="e.g. +234800000000"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Role
        </Text>
        <View className="mb-6 flex-row flex-wrap gap-2">
          {[
            { label: "Member", value: Role.MEMBER },
            { label: "Treasurer", value: Role.TREASURER },
            { label: "President", value: Role.PRESIDENT },
          ].map((option) => (
            <TouchableOpacity
              key={option.value}
              className={`px-4 py-3 rounded-full border ${
                role === option.value
                  ? "border-primary bg-primary"
                  : "border-slate-300 bg-white"
              }`}
              onPress={() => setRole(option.value)}
            >
              <Text
                className={`font-inter text-sm ${
                  role === option.value ? "text-white" : "text-slate-700"
                }`}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text className="text-sm font-mono font-medium text-slate-600 mb-2">
          Password *
        </Text>
        <TextInput
          className="border border-slate-300 rounded p-3 mb-8 font-inter text-base"
          placeholder="Minimum 6 characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          className="bg-primary rounded p-4 items-center"
          onPress={handleRegister}
          disabled={loading}
        >
          <Text className="text-white font-inter font-semibold text-lg">
            {loading ? "Creating account..." : "Register"}
          </Text>
        </TouchableOpacity>

        <View className="mt-6 flex-row justify-center">
          <Text className="font-inter text-slate-600">Already a member? </Text>
          <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
            <Text className="font-inter font-semibold text-primary">
              Log in here
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}
