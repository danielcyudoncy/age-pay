import { Tabs } from "expo-router";
import { Role } from "../../models";
import { useStore } from "../../store/useStore";

export default function DashboardLayout() {
  const user = useStore((state) => state.user);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#1a2b4c" },
        headerTintColor: "#ffffff",
        tabBarActiveTintColor: "#1b6d24",
        tabBarInactiveTintColor: "#75777f",
        tabBarStyle: { backgroundColor: "#ffffff", borderTopColor: "#e4e2e5" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Dashboard",
        }}
      />
      <Tabs.Screen
        name="obligations"
        options={{
          title: "Obligations",
        }}
      />
      {user?.role === Role.TREASURER && (
        <Tabs.Screen
          name="treasury"
          options={{
            title: "Treasury",
          }}
        />
      )}
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
        }}
      />
    </Tabs>
  );
}
