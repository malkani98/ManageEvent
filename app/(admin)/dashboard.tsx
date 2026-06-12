import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../firebase/config";

export type UserRecord = {
  id: string;
  fullName?: string;
  email?: string;
  createdAt?: { seconds?: number } | string;
};

export type EventRecord = {
  id: string;
  title?: string;
  organizer?: string;
  status?: string;
  flagged?: boolean;
  date?: string;
  createdAt?: { seconds?: number } | string;
};

export default function AdminOverviewScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async (isPullToRefresh = false) => {
    if (isPullToRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      await Promise.all([loadUsers(), loadEvents()]);
    } catch (error) {
      Alert.alert("Load failed", "Unable to load data arrays from server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    loadAllData(true);
  }, []);

  const loadUsers = async () => {
    const usersQuery = query(
      collection(db, "users"),
      orderBy("createdAt", "desc"),
    );
    const snapshot = await getDocs(usersQuery);
    setUsers(
      snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as UserRecord),
    );
  };

  const loadEvents = async () => {
    const eventsQuery = query(
      collection(db, "events"),
      orderBy("createdAt", "desc"),
    );
    const snapshot = await getDocs(eventsQuery);
    setEvents(
      snapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() }) as EventRecord,
      ),
    );
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/(auth)/admin-login");
    } catch (error) {
      console.error("Sign out error: ", error);
      Alert.alert("Logout Failed", "Could not clear admin session securely.");
    }
  };

  const handleUserPress = (userId: string) => {
    Alert.alert("User Action", "Displaying native profile utility context.");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brandSubtitle}>SYSTEM OVERVIEW</Text>
          <Text style={styles.mainTitle}>Admin Panel</Text>
        </View>
        <Pressable
          style={styles.profileIconButton}
          hitSlop={12}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={22} color="#dc2626" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#dc2626"]}
            tintColor="#dc2626"
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#dc2626" />
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              {/* Tap metric to navigate instantly to Users Tab path */}
              <Pressable
                style={styles.summaryCard}
                onPress={() => router.push("/(admin)/users")}
              >
                <View style={styles.iconBadge}>
                  <Ionicons name="people" size={20} color="#dc2626" />
                </View>
                <Text style={styles.summaryValue}>{users.length}</Text>
                <Text style={styles.summaryLabel}>Total Users</Text>
              </Pressable>

              {/* Tap metric to navigate instantly to Events Tab path */}
              <Pressable
                style={styles.summaryCard}
                onPress={() => router.push("/(admin)/events")}
              >
                <View style={styles.iconBadge}>
                  <Ionicons name="calendar" size={20} color="#dc2626" />
                </View>
                <Text style={styles.summaryValue}>{events.length}</Text>
                <Text style={styles.summaryLabel}>Total Events</Text>
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Latest Registered Users</Text>
              <Pressable onPress={() => router.push("/(admin)/users")}>
                <Text style={styles.viewAllLink}>See All</Text>
              </Pressable>
            </View>

            {users.length === 0 ? (
              <Text style={styles.emptyText}>No users found.</Text>
            ) : (
              users.slice(0, 3).map((user) => (
                <Pressable
                  key={user.id}
                  style={({ pressed }) => [
                    styles.listItem,
                    pressed && styles.listItemPressed,
                  ]}
                  onPress={() => handleUserPress(user.id)}
                >
                  <View style={styles.listItemLeft}>
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>
                        {(user.fullName ?? "U").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <Text style={styles.itemTitle}>
                        {user.fullName ?? "Unknown"}
                      </Text>
                      <Text style={styles.itemDetail}>
                        {user.email ?? "No email"}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
                </Pressable>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#ffffff" },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#dc2626",
    letterSpacing: 1,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    marginTop: 2,
  },
  profileIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fef2f2",
    justifyContent: "center",
    alignItems: "center",
  },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 90 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100,
  },
  summaryRow: { flexDirection: "row", gap: 16, marginBottom: 32 },
  summaryCard: {
    flex: 1,
    backgroundColor: "#f9fafb",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#f3f4f6",
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  summaryLabel: { color: "#6b7280", fontSize: 13, fontWeight: "500" },
  summaryValue: {
    fontSize: 32,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  viewAllLink: { color: "#dc2626", fontWeight: "600", fontSize: 14 },
  emptyText: {
    color: "#6b7280",
    fontSize: 14,
    textAlign: "center",
    marginTop: 20,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderColor: "#f3f4f6",
  },
  listItemPressed: { opacity: 0.7, backgroundColor: "#f9fafb" },
  listItemLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "600", color: "#4b5563" },
  itemTitle: { fontSize: 16, fontWeight: "600", color: "#111827" },
  itemDetail: { fontSize: 13, color: "#6b7280", marginTop: 1 },
});
