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
import { db } from "../../firebase/config"; // Double check this path matches your firebase config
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

  const renderUserItem = ({ item }: { item: UserRecord }) => (
    <Pressable
      style={({ pressed }) => [
        styles.listItem,
        pressed && styles.listItemPressed,
      ]}
    >
      <View style={styles.itemLeftContent}>
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>
            {(item.fullName ?? "U").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.textStack}>
          <Text style={styles.itemTitle}>
            {item.fullName ?? "Unknown User"}
          </Text>
          <Text style={styles.itemDetail}>
            {item.email ?? "No email address registered"}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
    </Pressable>
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#dc2626" />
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
              <Text style={styles.sectionTitle}>All Registered Accounts</Text>
              <Text style={styles.sectionSubtitle}>
                Manage, monitor, and audit platform profiles
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color="#9ca3af" />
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
  container: { flex: 1, backgroundColor: "#ffffff" },
  listContent: { paddingHorizontal: 24, paddingTop: 56, paddingBottom: 100 }, // Generous padding top for status bar spacing
  headerSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 24, fontWeight: "700", color: "#111827" },
  sectionSubtitle: { fontSize: 14, color: "#6b7280", marginTop: 4 },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: "#f3f4f6",
  },
  listItemPressed: { backgroundColor: "#f9fafb", opacity: 0.8 },
  itemLeftContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 14,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 16, fontWeight: "600", color: "#4b5563" },
  textStack: { flex: 1, paddingRight: 8 },
  itemTitle: { fontSize: 16, fontWeight: "600", color: "#111827" },
  itemDetail: { fontSize: 14, color: "#6b7280", marginTop: 2 },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { alignItems: "center", marginTop: 80, gap: 12 },
  emptyText: { color: "#6b7280", fontSize: 15 },
});
