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
import { EventRecord } from "./dashboard";

export default function EventsTab() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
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
    } catch (error) {
      Alert.alert("Error", "Could not fetch events data from database.");
    } finally {
      setLoading(false);
    }
  };

  const isEventPassed = (eventDateString?: string): boolean => {
    if (!eventDateString || eventDateString === "No Date Stated") return false;
    try {
      const eventDate = new Date(eventDateString);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      eventDate.setHours(0, 0, 0, 0);
      return eventDate < today;
    } catch (e) {
      return false;
    }
  };

  const getStatusDetails = (item: EventRecord) => {
    if (item.flagged) {
      return {
        label: "FLAGGED",
        container: styles.badgeFlagged,
        text: styles.textFlagged,
      };
    }
    let currentStatus = item.status?.toLowerCase() || "upcoming";
    if (currentStatus === "upcoming" && isEventPassed(item.date)) {
      currentStatus = "completed";
    }
    switch (currentStatus) {
      case "completed":
        return {
          label: "COMPLETED",
          container: styles.badgeCompleted,
          text: styles.textCompleted,
        };
      case "cancelled":
      case "canceled":
        return {
          label: "CANCELED",
          container: styles.badgeCanceled,
          text: styles.textCanceled,
        };
      case "upcoming":
        return {
          label: "UPCOMING",
          container: styles.badgeUpcoming,
          text: styles.textUpcoming,
        };
      default:
        return {
          label: "ACTIVE",
          container: styles.badgeDefault,
          text: styles.textDefault,
        };
    }
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#dc2626" />
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          onRefresh={fetchEvents}
          refreshing={loading}
          ListHeaderComponent={
            <View style={styles.headerSection}>
              <Text style={styles.sectionTitle}>All Managed Events</Text>
              <Text style={styles.sectionSubtitle}>
                Review and monitor ongoing platform events
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyText}>No events currently posted.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const badge = getStatusDetails(item);
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.listItem,
                  pressed && styles.listItemPressed,
                ]}
              >
                <View style={styles.itemLeftContent}>
                  <View
                    style={[
                      styles.avatarPlaceholder,
                      item.flagged && styles.avatarFlagged,
                    ]}
                  >
                    <Ionicons
                      name={item.flagged ? "alert-circle" : "sparkles-outline"}
                      size={20}
                      color={item.flagged ? "#b45309" : "#4b5563"}
                    />
                  </View>
                  <View style={styles.textStack}>
                    <View style={styles.titleBadgeRow}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {item.title ?? "Untitled Event"}
                      </Text>
                      <View style={[styles.statusBadge, badge.container]}>
                        <Text style={[styles.statusText, badge.text]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.itemDetail}>
                      Organizer:{" "}
                      <Text style={styles.darkText}>
                        {item.organizer ?? "Anonymous"}
                      </Text>
                    </Text>
                    {item.date && (
                      <View style={styles.dateRow}>
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color="#94a3b8"
                        />
                        <Text style={styles.dateDetailText}>{item.date}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  listContent: { paddingHorizontal: 24, paddingTop: 56, paddingBottom: 100 },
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
    alignItems: "flex-start",
    flex: 1,
    gap: 14,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  avatarFlagged: { backgroundColor: "#fef3c7" },
  textStack: { flex: 1, paddingRight: 8 },
  titleBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  itemTitle: { fontSize: 16, fontWeight: "600", color: "#111827", flex: 1 },
  itemDetail: { fontSize: 14, color: "#6b7280" },
  darkText: { color: "#374151", fontWeight: "500" },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  dateDetailText: { fontSize: 13, color: "#94a3b8" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.3 },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { alignItems: "center", marginTop: 80, gap: 12 },
  emptyText: { color: "#6b7280", fontSize: 15 },
  badgeCompleted: { backgroundColor: "#ecfdf5" },
  textCompleted: { color: "#047857" },
  badgeCanceled: { backgroundColor: "#fef2f2" },
  textCanceled: { color: "#b91c1c" },
  badgeUpcoming: { backgroundColor: "#eff6ff" },
  textUpcoming: { color: "#1d4ed8" },
  badgeFlagged: { backgroundColor: "#fffbeb" },
  textFlagged: { color: "#b45309" },
  badgeDefault: { backgroundColor: "#f9fafb" },
  textDefault: { color: "#4b5563" },
});
