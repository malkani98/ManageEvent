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
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { auth, db } from "../../firebase/config";

const { width } = Dimensions.get("window");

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

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6366f1"
          />
        }
      >
        {/* Modern Top Hero Banner */}
        <LinearGradient
          colors={["#4f46e5", "#a855f7", "#ec4899"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroContainer}
        >
          <View style={styles.heroHeaderRow}>
            <View>
              <Text style={styles.heroSubtitle}>SYSTEM OVERVIEW</Text>
              <Text style={styles.heroTitle}>Admin Panel</Text>
            </View>
            <Pressable
              style={styles.logoutButton}
              onPress={handleLogout}
              hitSlop={12}
            >
              <Ionicons name="log-out" size={20} color="#ef4444" />
            </Pressable>
          </View>
          <Text style={styles.welcomeText}>Welcome back, Admin 👋</Text>
          <Text style={styles.heroDesc}>
            Here's what's happening with your system today.
          </Text>
        </LinearGradient>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4f46e5" />
          </View>
        ) : (
          <View style={styles.innerBody}>
            {/* Analytics Metric Cards */}
            <View style={styles.metricsRow}>
              <Pressable
                style={styles.metricCard}
                onPress={() => router.push("/(admin)/users")}
              >
                <View style={styles.cardHeaderRow}>
                  <View
                    style={[
                      styles.cardIconWrapper,
                      { backgroundColor: "#eff6ff" },
                    ]}
                  >
                    <Ionicons name="people" size={20} color="#2563eb" />
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
                </View>
                <Text style={styles.metricValue}>{users.length}</Text>
                <Text style={styles.metricLabel}>Total Users</Text>
                {/* Visual wave representation placeholder */}
                <View style={styles.waveGraphicPlaceholder} />
              </Pressable>

              <Pressable
                style={styles.metricCard}
                onPress={() => router.push("/(admin)/events")}
              >
                <View style={styles.cardHeaderRow}>
                  <View
                    style={[
                      styles.cardIconWrapper,
                      { backgroundColor: "#faf5ff" },
                    ]}
                  >
                    <Ionicons name="calendar" size={20} color="#9333ea" />
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
                </View>
                <Text style={styles.metricValue}>{events.length}</Text>
                <Text style={styles.metricLabel}>Total Events</Text>
                <View style={styles.waveGraphicPlaceholder} />
              </Pressable>
            </View>

            {/* List Segment */}
            <View style={styles.listWrapperCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Latest Registered Users</Text>
                <Pressable onPress={() => router.push("/(admin)/users")}>
                  <Text style={styles.viewAllText}>
                    See All <Ionicons name="chevron-forward" size={12} />
                  </Text>
                </Pressable>
              </View>

              {users.length === 0 ? (
                <Text style={styles.emptyText}>No users found.</Text>
              ) : (
                users.slice(0, 3).map((user, idx) => (
                  <Pressable
                    key={user.id}
                    style={({ pressed }) => [
                      styles.listItem,
                      pressed && styles.listItemPressed,
                      idx === users.slice(0, 3).length - 1 && {
                        borderBottomWidth: 0,
                      },
                    ]}
                    onPress={() =>
                      Alert.alert(
                        "User Profile",
                        `View identity profile of ${user.fullName || "User"}`,
                      )
                    }
                  >
                    <View style={styles.listItemLeft}>
                      <View
                        style={[
                          styles.avatarWrapper,
                          {
                            backgroundColor:
                              idx % 2 === 0 ? "#c084fc" : "#60a5fa",
                          },
                        ]}
                      >
                        <Text style={styles.avatarText}>
                          {(user.fullName ?? "U").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.userMainName}>
                          {user.fullName ?? "Unknown"}
                        </Text>
                        <Text style={styles.userSubEmail}>
                          {user.email ?? "No email linked"}
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color="#d1d5db"
                    />
                  </Pressable>
                ))
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8fafc" },
  content: { paddingBottom: 40 },
  heroContainer: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  heroSubtitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "rgba(255,255,255,0.75)",
    letterSpacing: 1.5,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#ffffff",
    marginTop: 2,
  },
  logoutButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginTop: 4,
  },
  heroDesc: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
    fontWeight: "400",
  },
  innerBody: {
    paddingHorizontal: 16,
    marginTop: -20,
  },
  loadingContainer: {
    marginTop: 100,
    justifyContent: "center",
    alignItems: "center",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    shadowColor: "#0f172a",
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
    overflow: "hidden",
    position: "relative",
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  cardIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  metricValue: {
    fontSize: 34,
    fontWeight: "800",
    color: "#0f172a",
  },
  metricLabel: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  waveGraphicPlaceholder: {
    position: "absolute",
    bottom: 10,
    right: 10,
    width: 50,
    height: 25,
    opacity: 0.15,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderColor: "#4f46e5",
    borderBottomLeftRadius: 12,
  },
  listWrapperCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  viewAllText: {
    color: "#ef4444",
    fontWeight: "700",
    fontSize: 13,
  },
  emptyText: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 20,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#f1f5f9",
  },
  listItemPressed: {
    backgroundColor: "#f8fafc",
    opacity: 0.8,
  },
  listItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  userMainName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  userSubEmail: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 1,
  },
});
