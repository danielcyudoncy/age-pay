import { Redirect } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { auth, db } from "../firebase/config";
import { Role, User } from "../models";
import { useStore } from "../store/useStore";

export default function Index() {
  const { user, setUser, isLoading, setIsLoading } = useStore();

  useEffect(() => {
    setIsLoading(true);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log("[Auth] onAuthStateChanged fired", {
        uid: firebaseUser?.uid,
      });
      if (firebaseUser) {
        // Fetch user document from Firestore, but recover if Firestore is unavailable.
        const userDocRef = doc(db, "users", firebaseUser.uid);
        try {
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            const userData = userDoc.data() as Omit<User, "id">;
            setUser({
              id: firebaseUser.uid,
              name:
                userData.name ||
                firebaseUser.displayName ||
                firebaseUser.email ||
                "Member",
              email: userData.email || firebaseUser.email || "",
              phone: userData.phone,
              role: userData.role || Role.MEMBER,
              createdAt: userData.createdAt || Date.now(),
            });
          } else {
            setUser({
              id: firebaseUser.uid,
              name: firebaseUser.displayName || firebaseUser.email || "Member",
              email: firebaseUser.email || "",
              role: Role.MEMBER,
              createdAt: Date.now(),
            });
          }
        } catch (error: any) {
          console.warn("[Firestore] could not read user document:", error);
          setUser({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || "Unknown",
            email: firebaseUser.email || "",
            role: Role.MEMBER,
            createdAt: Date.now(),
          });
        }
      } else {
        console.log("[Auth] user is signed out");
        setUser(null);
      }
      setIsLoading(false);
    });

    return unsubscribe;
  }, [setUser, setIsLoading]);

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-background">
        <ActivityIndicator size="large" color="#1a2b4c" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href="/(dashboard)/home" />;
}
