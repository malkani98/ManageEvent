import { Ionicons } from "@expo/vector-icons";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  RefreshControl, // Imported RefreshControl
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { auth, db } from "../../firebase/config";

interface EventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  status: "upcoming" | "completed" | "canceled";
}

type TabType = "upcoming" | "completed" | "canceled";

export default function MyEventsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false); // Added refreshing state

  // Helper function to dynamically calculate if an event date has passed
  const isEventPassed = (eventDateString: string): boolean => {
    try {
      const eventDate = new Date(eventDateString);
      const today = new Date();

      // Normalize times to compare calendar days accurately
      today.setHours(0, 0, 0, 0);
      eventDate.setHours(0, 0, 0, 0);

      return eventDate < today;
    } catch (e) {
      // Fallback in case date formatting is corrupt
      return false;
    }
  };

  // Core Data Fetch Pipeline matching the current logged-in user context
  const fetchUserEvents = async (isPullToRefresh = false) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    // Separate UI treatment for background sync vs full screen layout blocking
    if (isPullToRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const eventsRef = collection(db, "events");
      const q = query(eventsRef, where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);

      const itemsList: EventItem[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const rawStatus = data.status || "upcoming";
        const eventDate = data.date || "";

        let finalStatus: "upcoming" | "completed" | "canceled" = rawStatus;
        if (rawStatus === "upcoming" && isEventPassed(eventDate)) {
          finalStatus = "completed";
        }

        itemsList.push({
          id: docSnap.id,
          title: data.title || "Untitled Event",
          date: eventDate || "No Date Stated",
          location: data.location || "No Location Specified",
          description: data.description || "",
          status: finalStatus,
        });
      });

      setEvents(itemsList);
    } catch (err) {
      console.error("Error reading events list:", err);
    } finally {
      setLoading(false);
      setRefreshing(false); // Reset pull-to-refresh animator state
    }
  };

  // Re-fetch automatically whenever the screen is opened
  useEffect(() => {
    fetchUserEvents();
  }, []);

  // Wrap the interaction hook in a memoized callback to prevent redundant re-renders
  const onRefresh = useCallback(() => {
    fetchUserEvents(true);
  }, []);

  // Filter local state data array strictly by active segment tab indicator
  const filteredEvents = events.filter((event) => event.status === activeTab);

  const renderEventItem = ({ item }: { item: EventItem }) => {
    let accentBorderColor = "#3b82f6";
    if (item.status === "completed") accentBorderColor = "#22c55e";
    if (item.status === "canceled") accentBorderColor = "#94a3b8";

    return (
      <View style={[styles.eventCard, { borderLeftColor: accentBorderColor }]}>
        <View style={styles.cardMainContent}>
          <Text style={styles.eventTitle}>{item.title}</Text>

          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={14} color="#64748b" />
            <Text style={styles.metaText}>{item.date}</Text>
          </View>

          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={14} color="#64748b" />
            <Text style={styles.metaText}>{item.location}</Text>
          </View>

          {item.description ? (
            <Text style={styles.descriptionText} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header Container Area */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Events</Text>
        <Pressable
          style={styles.refreshBtn}
          onPress={() => fetchUserEvents(false)}
          disabled={loading || refreshing}
        >
          {/* <Ionicons name="refresh" size={18} color="#2563eb" /> */}
        </Pressable>
      </View>

      {/* Segmented Top Navigation Link Toggle Bar */}
      <View style={styles.tabNavBar}>
        {(["upcoming", "completed", "canceled"] as TabType[]).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[
              styles.tabButton,
              activeTab === tab && styles.activeTabButton,
            ]}
          >
            <Text
              style={[
                styles.tabButtonText,
                activeTab === tab && styles.activeTabButtonText,
              ]}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Dynamic Content Switching Render Window */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loaderText}>Syncing records...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.id}
          renderItem={renderEventItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#2563eb"]} // Native Android Spinner color
              tintColor="#2563eb"  // iOS Activity Indicator color
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name={
                  activeTab === "upcoming"
                    ? "calendar-clear-outline"
                    : activeTab === "completed"
                      ? "checkmark-circle-outline"
                      : "ban-outline"
                }
                size={48}
                color="#cbd5e1"
              />
              <Text style={styles.emptyText}>No {activeTab} events found</Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button (FAB) for Creating Events */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push("/create-event")}
      >
        <Ionicons name="add" size={28} color="#ffffff" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    height: 60,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  refreshBtn: { padding: 6, borderRadius: 8, backgroundColor: "#f1f5f9" },
  tabNavBar: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f1f5f9",
  },
  activeTabButton: { backgroundColor: "#2563eb" },
  tabButtonText: { fontSize: 13, fontWeight: "600", color: "#64748b" },
  activeTabButtonText: { color: "#ffffff" },
  listContainer: { padding: 24, gap: 16, paddingBottom: 100 },
  eventCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderLeftWidth: 5,
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 2,
  },
  cardMainContent: { padding: 16 },
  eventTitle: { fontSize: 16, fontWeight: "700", color: "#111827", marginBottom: 8 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  metaText: { fontSize: 13, color: "#64748b", fontWeight: "500" },
  descriptionText: { fontSize: 13, color: "#94a3b8", marginTop: 8, lineHeight: 18 },
  loaderContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loaderText: { color: "#64748b", marginTop: 10, fontSize: 14, fontWeight: "500" },
  emptyContainer: { alignItems: "center", marginTop: 60, gap: 12 },
  emptyText: { color: "#94a3b8", fontSize: 15, fontWeight: "600" },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    backgroundColor: "#2563eb",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
});