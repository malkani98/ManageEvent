import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { sendPasswordResetEmail, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl, // Imported RefreshControl for pull-to-refresh
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../firebase/config";

interface UserProfile {
  fullName: string;
  email: string;
  role: string;
}

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetLoading, setResetLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false); // Track swipe refresh animation

  const triggerAlert = (
    title: string,
    message: string,
    webConfirmAction?: () => void,
  ) => {
    if (Platform.OS === "web") {
      if (webConfirmAction) {
        const confirmed = window.confirm(`${title}\n\n${message}`);
        if (confirmed) webConfirmAction();
      } else {
        window.alert(`${title}\n\n${message}`);
      }
    } else {
      if (webConfirmAction) {
        Alert.alert(title, message, [
          { text: "Cancel", style: "cancel" },
          { text: "Confirm", style: "destructive", onPress: webConfirmAction },
        ]);
      } else {
        Alert.alert(title, message);
      }
    }
  };

  // Updated to support background loading state toggles
  const fetchUserProfile = async (isPullToRefresh = false) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      router.replace("/(auth)/login");
      return;
    }

    if (!isPullToRefresh) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const data = userDocSnap.data();
        setProfile({
          fullName: data.fullName || "User Account",
          email: currentUser.email || data.email || "No Email Associated",
          role: data.role || "Standard User",
        });
      } else {
        setProfile({
          fullName: "User Account",
          email: currentUser.email || "No Email Associated",
          role: "Standard User",
        });
      }
    } catch (err) {
      console.error("Error retrieving user account profile:", err);
      triggerAlert(
        "Error",
        "Could not fetch profile information registry data.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false); // Closes swipe gesture spinner indicator
    }
  };

  useEffect(() => {
    fetchUserProfile();
  }, []);

  // Memoized refresh interaction callback wrapper
  const onRefresh = useCallback(() => {
    fetchUserProfile(true);
  }, []);

  const handleChangePassword = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      triggerAlert(
        "Error",
        "Could not resolve an authenticated email address.",
      );
      return;
    }

    const userEmail = currentUser.email;

    triggerAlert(
      "Reset Password",
      `We will send a secure link to update your password to: ${userEmail}. Proceed?`,
      async () => {
        setResetLoading(true);
        try {
          await sendPasswordResetEmail(auth, userEmail);
          triggerAlert(
            "Email Sent ✉️",
            "Please check your inbox or spam folder to finish updating your password.",
          );
        } catch (err) {
          console.error("Password reset error:", err);
          triggerAlert(
            "Error",
            "Failed to initiate password reset operation stream.",
          );
        } finally {
          setResetLoading(false);
        }
      },
    );
  };

  const handleLogout = () => {
    triggerAlert(
      "Log Out",
      "Are you sure you want to log out of your session context?",
      async () => {
        try {
          await signOut(auth);
          router.replace("/(auth)/login");
        } catch (error) {
          console.error("Logout failed:", error);
          triggerAlert(
            "Error",
            "Could not successfully complete sign out sequence.",
          );
        }
      },
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centerLoader]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header Panel Navigation */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Account Profile</Text>
        <View style={{ width: 40 }} /> {/* Keeps title perfectly centered */}
      </View>

      {/* Scrollable Container with Refresh Handling */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563eb"]} // Android spinner accent
            tintColor="#2563eb" // iOS spinner accent
          />
        }
      >
        {/* Profile Details Graphic Block */}
        <View style={styles.avatarCardBox}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarInitialText}>
              {profile?.fullName
                ? profile.fullName.charAt(0).toUpperCase()
                : "U"}
            </Text>
          </View>
          <Text style={styles.profileMainName}>{profile?.fullName}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {profile?.role.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Credentials Meta-Information */}
        <Text style={styles.sectionTitle}>Account Information</Text>

        <View style={styles.infoGroup}>
          <View style={styles.infoRowItem}>
            <Ionicons
              name="person-outline"
              size={18}
              color="#64748b"
              style={styles.infoIcon}
            />
            <View style={styles.infoValueBlock}>
              <Text style={styles.infoLabelText}>Full Name</Text>
              <Text style={styles.infoMainValue}>{profile?.fullName}</Text>
            </View>
          </View>

          <View style={styles.infoRowItem}>
            <Ionicons
              name="mail-outline"
              size={18}
              color="#64748b"
              style={styles.infoIcon}
            />
            <View style={styles.infoValueBlock}>
              <Text style={styles.infoLabelText}>Email Address</Text>
              <Text style={styles.infoMainValue}>{profile?.email}</Text>
            </View>
          </View>

          <View style={styles.infoRowItem}>
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color="#64748b"
              style={styles.infoIcon}
            />
            <View style={styles.infoValueBlock}>
              <Text style={styles.infoLabelText}>System Access Cleared</Text>
              <Text style={styles.infoMainValue}>{profile?.role}</Text>
            </View>
          </View>
        </View>

        {/* Account Security Action Row */}
        <Text style={styles.sectionTitle}>Security Settings</Text>
        <View style={styles.securityGroup}>
          <Pressable
            style={({ pressed }) => [
              styles.securityRowItem,
              pressed && styles.rowPressed,
            ]}
            onPress={handleChangePassword}
            disabled={resetLoading}
          >
            <Ionicons
              name="key-outline"
              size={18}
              color="#2563eb"
              style={styles.infoIcon}
            />
            <View style={styles.infoValueBlock}>
              <Text style={styles.securityActionTitle}>Change Password</Text>
              <Text style={styles.securityActionSubtitle}>
                Request a secure password reset verification email
              </Text>
            </View>
            {resetLoading ? (
              <ActivityIndicator size="small" color="#2563eb" />
            ) : (
              <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
            )}
          </Pressable>
        </View>

        {/* Action Controls Section */}
        <Pressable style={styles.logoutButtonBlock} onPress={handleLogout}>
          <Ionicons
            name="log-out-outline"
            size={18}
            color="#ffffff"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.logoutButtonText}>Log Out Account</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8fafc" },
  centerLoader: { justifyContent: "center", alignItems: "center" },
  header: {
    height: 60,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
  },
  backBtn: { padding: 8, borderRadius: 8, backgroundColor: "#f1f5f9" },
  headerTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  avatarCardBox: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#eff6ff",
    borderWidth: 1.5,
    borderColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  avatarInitialText: { fontSize: 28, fontWeight: "800", color: "#3b82f6" },
  profileMainName: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 6,
  },
  roleBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  infoGroup: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    overflow: "hidden",
    marginBottom: 24,
  },
  infoRowItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderColor: "#f1f5f9",
  },
  infoIcon: { marginRight: 14 },
  infoValueBlock: { flex: 1 },
  infoLabelText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94a3b8",
    marginBottom: 2,
  },
  infoMainValue: { fontSize: 14, fontWeight: "600", color: "#111827" },
  securityGroup: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    overflow: "hidden",
    marginBottom: 24,
  },
  securityRowItem: { flexDirection: "row", alignItems: "center", padding: 16 },
  rowPressed: { backgroundColor: "#f8fafc" },
  securityActionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  securityActionSubtitle: { fontSize: 12, fontWeight: "500", color: "#64748b" },
  logoutButtonBlock: {
    height: 48,
    backgroundColor: "#ef4444",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "auto",
  },
  logoutButtonText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
});
