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
        iconColor: "#d97706",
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
          iconColor: "#10b981",
        };
      case "cancelled":
      case "canceled":
        return {
          label: "CANCELED",
          container: styles.badgeCanceled,
          text: styles.textCanceled,
          iconColor: "#ef4444",
        };
      case "upcoming":
        return {
          label: "UPCOMING",
          container: styles.badgeUpcoming,
          text: styles.textUpcoming,
          iconColor: "#4f46e5",
        };
      default:
        return {
          label: "ACTIVE",
          container: styles.badgeDefault,
          text: styles.textDefault,
          iconColor: "#64748b",
        };
    }
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#4f46e5" />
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
              <Text style={styles.sectionSubtitle}>PLATFORM DATA</Text>
              <Text style={styles.sectionTitle}>All Managed Events</Text>
              <Text style={styles.sectionDesc}>
                Review, audit, and monitor ongoing platform events setup by organizers.
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconWrapper}>
                <Ionicons name="calendar-outline" size={32} color="#94a3b8" />
              </View>
              <Text style={styles.emptyText}>No events currently posted.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const badge = getStatusDetails(item);
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.listItemCard,
                  pressed && styles.listItemPressed,
                ]}
              >
                <View style={styles.itemLeftContent}>
                  {/* Left Indicator bar based on status */}
                  <View style={[styles.statusIndicatorBar, { backgroundColor: badge.iconColor }]} />
                  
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
                      Organizer: <Text style={styles.darkText}>{item.organizer ?? "Anonymous"}</Text>
                    </Text>

                    {item.date && (
                      <View style={styles.dateRow}>
                        <Ionicons name="time-outline" size={13} color="#64748b" />
                        <Text style={styles.dateDetailText}>{item.date}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#cbd5e1" style={{ marginRight: 4 }} />
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" }, // Same background as dashboard body
  listContent: { paddingHorizontal: 16, paddingTop: 40, paddingBottom: 100 },
  headerSection: { paddingHorizontal: 8, marginBottom: 24 },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#4f46e5", // Dashboard purple Accent
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  sectionTitle: { fontSize: 26, fontWeight: "800", color: "#0f172a" },
  sectionDesc: { fontSize: 13, color: "#64748b", marginTop: 4, lineHeight: 18 },
  listItemCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderRadius: 20, // Rounded smooth edges like dashboard cards
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginBottom: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
    overflow: "hidden",
  },
  listItemPressed: { opacity: 0.85, backgroundColor: "#f1f5f9" },
  itemLeftContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  statusIndicatorBar: {
    width: 4,
    height: 44,
    borderRadius: 2,
  },
  textStack: { flex: 1, paddingRight: 4 },
  titleBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 6,
  },
  itemTitle: { fontSize: 15, fontWeight: "700", color: "#0f172a", flex: 1 },
  itemDetail: { fontSize: 13, color: "#64748b" },
  darkText: { color: "#334155", fontWeight: "600" },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  dateDetailText: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  
  // Refined Minimalist Status Badges
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  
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

  // Coordinated Status Color Palette
  badgeCompleted: { backgroundColor: "#f0fdf4" },
  textCompleted: { color: "#16a34a" },
  badgeCanceled: { backgroundColor: "#fef2f2" },
  textCanceled: { color: "#dc2626" },
  badgeUpcoming: { backgroundColor: "#e0e7ff" },
  textUpcoming: { color: "#4f46e5" },
  badgeFlagged: { backgroundColor: "#fef3c7" },
  textFlagged: { color: "#d97706" },
  badgeDefault: { backgroundColor: "#f1f5f9" },
  textDefault: { color: "#475569" },
});