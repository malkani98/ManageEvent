import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { db } from "../../firebase/config";
import { UserRecord } from "./dashboard";

export default function UsersTab() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const usersQuery = query(
        collection(db, "users"),
        orderBy("createdAt", "desc"),
      );
      const snapshot = await getDocs(usersQuery);
      setUsers(
        snapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() }) as UserRecord,
        ),
      );
    } catch (error) {
      Alert.alert("Error", "Could not fetch users data from database.");
    } finally {
      setLoading(false);
    }
  };

  // Modern Avatar background color palette switcher
  const getAvatarStyle = (index: number) => {
    const colors = [
      { bg: "#f3e8ff", txt: "#9333ea" }, // Purple
      { bg: "#dbeafe", txt: "#2563eb" }, // Blue
      { bg: "#e0f2fe", txt: "#0369a1" }, // Sky
      { bg: "#dcfce7", txt: "#16a34a" }, // Green
    ];
    return colors[index % colors.length];
  };

  const renderUserItem = ({
    item,
    index,
  }: {
    item: UserRecord;
    index: number;
  }) => {
    const avatarColor = getAvatarStyle(index);

    return (
      <Pressable
        style={({ pressed }) => [
          styles.userItemCard,
          pressed && styles.userItemPressed,
        ]}
        onPress={() =>
          Alert.alert(
            "User Session",
            `Auditing dashboard logs for ${item.fullName || "User"}`,
          )
        }
      >
        <View style={styles.itemLeftContent}>
          {/* Dynamic Modern Profile Bubble */}
          <View
            style={[styles.avatarBubble, { backgroundColor: avatarColor.bg }]}
          >
            <Text style={[styles.avatarBubbleText, { color: avatarColor.txt }]}>
              {(item.fullName ?? "U").charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.textStack}>
            <Text style={styles.userMainName}>
              {item.fullName ?? "Unknown User"}
            </Text>
            <Text style={styles.userSubEmail} numberOfLines={1}>
              {item.email ?? "No email address registered"}
            </Text>
          </View>
        </View>

        <View style={styles.rightActionRow}>
          <View style={styles.statusDotIndicator} />
          <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#4f46e5" />
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          onRefresh={fetchUsers}
          refreshing={loading}
          ListHeaderComponent={
            <View style={styles.headerSection}>
              <Text style={styles.sectionSubtitle}>ACCOUNT REGISTRY</Text>
              <Text style={styles.sectionTitle}>All Registered Accounts</Text>
              <Text style={styles.sectionDesc}>
                Manage, monitor, and securely audit user profiles registered
                inside your database ecosystem.
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconWrapper}>
                <Ionicons name="people-outline" size={32} color="#94a3b8" />
              </View>
              <Text style={styles.emptyText}>No user registries detected.</Text>
            </View>
          }
          renderItem={renderUserItem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" }, // Synced with app background surface
  listContent: { paddingHorizontal: 16, paddingTop: 40, paddingBottom: 100 },
  headerSection: { paddingHorizontal: 8, marginBottom: 24 },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#a855f7", // Elegant Violet Accent matching the central theme
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  sectionTitle: { fontSize: 26, fontWeight: "800", color: "#0f172a" },
  sectionDesc: { fontSize: 13, color: "#64748b", marginTop: 4, lineHeight: 18 },

  // Custom Smooth Card Styling
  userItemCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  userItemPressed: { opacity: 0.85, backgroundColor: "#f1f5f9" },
  itemLeftContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 14,
  },
  avatarBubble: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarBubbleText: { fontSize: 16, fontWeight: "700" },
  textStack: { flex: 1, paddingRight: 4 },
  userMainName: { fontSize: 15, fontWeight: "700", color: "#0f172a" },
  userSubEmail: { fontSize: 12, color: "#64748b", marginTop: 2 },

  rightActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusDotIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#22c55e", // Active system status signature marker
    marginRight: 2,
  },

  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { alignItems: "center", marginTop: 100, gap: 14 },
  emptyIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  emptyText: { color: "#64748b", fontSize: 14, fontWeight: "500" },
});
