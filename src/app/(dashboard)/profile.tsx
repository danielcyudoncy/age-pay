import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { auth } from "../../firebase/config";
import { useStore } from "../../store/useStore";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const setUser = useStore((state) => state.setUser);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      router.replace("/(auth)/login");
    } catch (error: any) {
      console.warn("[Profile] logout error", error);
      Alert.alert("Logout Failed", "Unable to sign out at this time.");
    }
  };

  return (
    <View className="flex-1 bg-background p-4">
      <View className="bg-surface rounded-lg p-6 border border-slate-200 mb-6 items-center">
        <View className="w-20 h-20 bg-primary/20 rounded-full items-center justify-center mb-4">
          <Text className="text-3xl font-inter font-bold text-primary">
            {user?.name?.charAt(0) || "U"}
          </Text>
        </View>
        <Text className="font-inter font-bold text-xl text-primary">
          {user?.name}
        </Text>
        <Text className="font-mono text-slate-500 mb-2">{user?.email}</Text>
        <View className="bg-primary/10 px-2 py-1 rounded">
          <Text className="font-mono text-primary text-xs">{user?.role}</Text>
        </View>
      </View>

      <View className="bg-surface rounded-lg border border-slate-200">
        <TouchableOpacity
          className="p-4 border-b border-slate-100 flex-row justify-between"
          onPress={() => Alert.alert("Account Settings", "Coming soon.")}
        >
          <Text className="font-inter text-slate-700">Account Settings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="p-4 border-b border-slate-100 flex-row justify-between"
          onPress={() => router.push("/(dashboard)/statements")}
        >
          <Text className="font-inter text-slate-700">
            Download Full Statement
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="p-4 flex-row justify-between"
          onPress={handleLogout}
        >
          <Text className="font-inter font-medium text-error">Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
