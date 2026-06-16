import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../firebase/config";

interface EventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  status: "upcoming" | "completed" | "canceled";
}

export default function DashboardScreen() {
  const router = useRouter();
  const [userName, setUserName] = useState("User");
  const [searchQuery, setSearchQuery] = useState("");
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    upcoming: 0,
    completed: 0,
    canceled: 0,
  });

  // Modal Control States
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Edit Form Fields State
  const [editTitle, setEditTitle] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Re-Architected Native Date States
  const [editDateObject, setEditDateObject] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const locationOptions = [
    "Movenpick Hotel, Karachi",
    "Expo Centre, Karachi",
    "Habib University Auditorium, Karachi",
    "PC Hotel, Lahore",
    "Expo Centre, Johar Town, Lahore",
    "LUMS Complex, Lahore",
    "Serena Hotel, Islamabad",
    "Marriott Hotel, Islamabad",
    "Jinnah Convention Centre, Islamabad",
  ];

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

  const fetchDashboardData = async (isPullToRefresh = false) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setInitialLoading(false);
      setRefreshing(false);
      return;
    }

    if (isPullToRefresh) {
      setRefreshing(true);
    } else {
      setInitialLoading(true);
    }

    try {
      const userDoc = await getDoc(doc(db, "users", currentUser.uid));
      if (userDoc.exists()) {
        setUserName(userDoc.data().fullName || "User");
      }
    } catch (err) {
      console.error("Error reading profile:", err);
    }

    try {
      const eventsRef = collection(db, "events");
      const q = query(eventsRef, where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);

      let total = 0,
        upcomingCount = 0,
        completedCount = 0,
        canceledCount = 0;
      const itemsList: EventItem[] = [];

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const updatePromises: Promise<void>[] = [];

      querySnapshot.forEach((docSnap) => {
        total++;
        const data = docSnap.data();
        let currentStatus = data.status || "upcoming";
        const eventDate = new Date(data.date);

        if (
          currentStatus === "upcoming" &&
          !isNaN(eventDate.getTime()) &&
          eventDate < today
        ) {
          currentStatus = "completed";
          const docRef = doc(db, "events", docSnap.id);
          updatePromises.push(updateDoc(docRef, { status: "completed" }));
        }

        const eventItem: EventItem = {
          id: docSnap.id,
          title: data.title || "Untitled Event",
          date: data.date || "No Date Stated",
          location: data.location || "No Location Specified",
          description: data.description || "No Description Provided.",
          status: currentStatus,
        };

        itemsList.push(eventItem);

        if (currentStatus === "upcoming") upcomingCount++;
        else if (currentStatus === "completed") completedCount++;
        else if (currentStatus === "canceled") canceledCount++;
      });

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
      }

      setStats({
        total,
        upcoming: upcomingCount,
        completed: completedCount,
        canceled: canceledCount,
      });
      setAllEvents(itemsList);
    } catch (err) {
      console.error("Error retrieving user events:", err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = useCallback(() => {
    fetchDashboardData(true);
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/(auth)/login");
    } catch (error) {
      console.error(error);
    }
  };

  const openEventDetails = (event: EventItem) => {
    setSelectedEvent(event);
    setEditTitle(event.title);
    setEditLocation(event.location);
    setEditDescription(event.description);

    const parsedDate = new Date(event.date);
    setEditDateObject(isNaN(parsedDate.getTime()) ? new Date() : parsedDate);

    setIsEditMode(false);
    setIsDetailModalVisible(true);
  };

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setEditDateObject(selectedDate);
    }
  };

  const handleCancelEvent = async () => {
    if (!selectedEvent) return;

    triggerAlert(
      "Cancel Event",
      "Are you sure you want to change this event status to Canceled?",
      async () => {
        setActionLoading(true);
        try {
          const eventDocRef = doc(db, "events", selectedEvent.id);
          await updateDoc(eventDocRef, { status: "canceled" });

          setIsDetailModalVisible(false);
          setSelectedEvent(null);
          await fetchDashboardData();
          triggerAlert(
            "Status Updated",
            "The event has been successfully canceled.",
          );
        } catch (err) {
          console.error(err);
          triggerAlert("Error", "Could not modify status.");
        } finally {
          setActionLoading(false);
        }
      },
    );
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;

    triggerAlert(
      "Delete Event",
      "Are you absolutely sure you want to remove this event permanently?",
      async () => {
        setActionLoading(true);
        try {
          await deleteDoc(doc(db, "events", selectedEvent.id));
          setIsDetailModalVisible(false);
          setSelectedEvent(null);
          await fetchDashboardData();
          triggerAlert("Deleted", "Event has been completely discarded.");
        } catch (err) {
          console.error(err);
          triggerAlert("Error", "Could not remove event registry entry.");
        } finally {
          setActionLoading(false);
        }
      },
    );
  };

  const handleSaveChanges = async () => {
    if (!selectedEvent) return;
    if (!editTitle.trim() || !editLocation || !editDescription.trim()) {
      triggerAlert(
        "Missing Fields",
        "Please make sure no fields are left completely blank.",
      );
      return;
    }

    setActionLoading(true);
    try {
      const eventDocRef = doc(db, "events", selectedEvent.id);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const newStatus = editDateObject < today ? "completed" : "upcoming";

      await updateDoc(eventDocRef, {
        title: editTitle.trim(),
        date: editDateObject.toDateString(),
        location: editLocation,
        description: editDescription.trim(),
        status: newStatus,
      });

      setIsDetailModalVisible(false);
      setSelectedEvent(null);
      await fetchDashboardData();
      triggerAlert("Success 🎉", "Event data successfully saved.");
    } catch (err) {
      console.error(err);
      triggerAlert("Error", "Could not complete update stream operations.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredUpcomingEvents = allEvents
    .filter((e) => e.status === "upcoming")
    .filter(
      (event) =>
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.location.toLowerCase().includes(searchQuery.toLowerCase()),
    );

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Synchronizing Dashboard...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ManageEvent</Text>
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#ef4444" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563eb"]}
            tintColor="#2563eb"
          />
        }
      >
        <Text style={styles.welcomeText}>Welcome back,</Text>
        <Text style={styles.nameText}>{userName} 👋</Text>

        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={20}
            color="#94a3b8"
            style={styles.searchIcon}
          />
          <TextInput
            placeholder="Search events by title or venue..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        <Text style={styles.sectionTitle}>Overview Analytics</Text>
        <View style={styles.grid}>
          <View style={[styles.statCard, { borderColor: "#cbd5e1" }]}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Events</Text>
          </View>
          <View style={[styles.statCard, { borderColor: "#3b82f6" }]}>
            <Text style={[styles.statNumber, { color: "#3b82f6" }]}>
              {stats.upcoming}
            </Text>
            <Text style={styles.statLabel}>Upcoming</Text>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={[styles.statCard, { borderColor: "#22c55e" }]}>
            <Text style={[styles.statNumber, { color: "#22c55e" }]}>
              {stats.completed}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={[styles.statCard, { borderColor: "#ef4444" }]}>
            <Text style={[styles.statNumber, { color: "#ef4444" }]}>
              {stats.canceled}
            </Text>
            <Text style={styles.statLabel}>Canceled</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Your Upcoming Events</Text>
        {filteredUpcomingEvents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No upcoming actions listed right now
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredUpcomingEvents}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.horizontalScrollList}
            renderItem={({ item }) => (
              <Pressable
                style={styles.eventCard}
                onPress={() => openEventDetails(item)}
              >
                <Text style={styles.eventCardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <View style={styles.eventCardMeta}>
                  <Ionicons name="calendar-outline" size={13} color="#64748b" />
                  <Text style={styles.eventCardText} numberOfLines={1}>
                    {item.date}
                  </Text>
                </View>
                <View style={styles.eventCardMeta}>
                  <Ionicons name="location-outline" size={13} color="#64748b" />
                  <Text style={styles.eventCardText} numberOfLines={1}>
                    {item.location}
                  </Text>
                </View>
                <Text style={styles.clickHintText}>
                  Tap to inspect details ➜
                </Text>
              </Pressable>
            )}
          />
        )}
      </ScrollView>

      {/* Floating Action Button (FAB) for Adding Events */}
      <Pressable
        style={styles.fabButton}
        onPress={() => router.push("/(user)/create-event")}
      >
        <Ionicons name="add" size={28} color="#ffffff" />
      </Pressable>

      {/* Cross-Platform Universal Modal Block */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isDetailModalVisible}
        onRequestClose={() => setIsDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeadingText}>
                {isEditMode ? "Modify parameters" : "Event Management"}
              </Text>
              <Pressable
                onPress={() => setIsDetailModalVisible(false)}
                style={styles.closeModalCross}
              >
                <Ionicons name="close" size={24} color="#64748b" />
              </Pressable>
            </View>

            {selectedEvent && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                {!isEditMode ? (
                  <View>
                    <View style={styles.statusBadgeRow}>
                      <Text style={styles.modalMainTitle}>
                        {selectedEvent.title}
                      </Text>
                      <View
                        style={[
                          styles.badgeContainer,
                          selectedEvent.status === "upcoming"
                            ? styles.badgeUpcoming
                            : selectedEvent.status === "completed"
                              ? styles.badgeCompleted
                              : styles.badgeCanceled,
                        ]}
                      >
                        <Text style={styles.badgeText}>
                          {selectedEvent.status.toUpperCase()}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.metaDetailItemBox}>
                      <Ionicons name="calendar" size={16} color="#2563eb" />
                      <Text style={styles.metaDetailValueText}>
                        {selectedEvent.date}
                      </Text>
                    </View>

                    <View style={styles.metaDetailItemBox}>
                      <Ionicons name="location" size={16} color="#2563eb" />
                      <Text style={styles.metaDetailValueText}>
                        {selectedEvent.location}
                      </Text>
                    </View>

                    <Text style={styles.modalLabelTitle}>
                      Detailed Description
                    </Text>
                    <Text style={styles.modalDescriptionBody}>
                      {selectedEvent.description}
                    </Text>

                    <View style={styles.actionControlRowContainer}>
                      <View style={styles.flexButtonWrapper}>
                        <Pressable
                          style={[styles.actionBtnBlock, styles.editActionBtn]}
                          onPress={() => setIsEditMode(true)}
                        >
                          <Ionicons
                            name="create-outline"
                            size={14}
                            color="#ffffff"
                            style={styles.buttonIconGap}
                          />
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={styles.actionBtnBlockText}
                          >
                            Modify
                          </Text>
                        </Pressable>
                      </View>

                      {selectedEvent.status === "upcoming" && (
                        <View style={styles.flexButtonWrapper}>
                          <Pressable
                            style={[
                              styles.actionBtnBlock,
                              styles.cancelActionBtn,
                            ]}
                            onPress={handleCancelEvent}
                          >
                            <Ionicons
                              name="ban-outline"
                              size={14}
                              color="#ffffff"
                              style={styles.buttonIconGap}
                            />
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              style={styles.actionBtnBlockText}
                            >
                              Cancel
                            </Text>
                          </Pressable>
                        </View>
                      )}

                      <View style={styles.flexButtonWrapper}>
                        <Pressable
                          style={[
                            styles.actionBtnBlock,
                            styles.deleteActionBtn,
                          ]}
                          onPress={handleDeleteEvent}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={14}
                            color="#ffffff"
                            style={styles.buttonIconGap}
                          />
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={styles.actionBtnBlockText}
                          >
                            Delete
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                ) : (
                  <View>
                    <Text style={styles.editFormLabel}>Edit Title</Text>
                    <TextInput
                      style={styles.editFormInput}
                      value={editTitle}
                      onChangeText={setEditTitle}
                    />

                    <Text style={styles.editFormLabel}>Edit Date & Timing</Text>
                    <Pressable
                      style={styles.datePickerTriggerField}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text style={styles.datePickerTriggerText}>
                        {editDateObject.toDateString()}
                      </Text>
                      <Ionicons
                        name="calendar-outline"
                        size={18}
                        color="#2563eb"
                      />
                    </Pressable>

                    {(showDatePicker || Platform.OS === "ios") && (
                      <DateTimePicker
                        value={editDateObject}
                        mode="date"
                        display={Platform.OS === "ios" ? "inline" : "default"}
                        onChange={onDateChange}
                      />
                    )}

                    <Text style={styles.editFormLabel}>
                      Modify Location Destination
                    </Text>
                    <View style={styles.pickerWrapperFrame}>
                      <Picker
                        selectedValue={editLocation}
                        onValueChange={(itemValue) =>
                          setEditLocation(itemValue)
                        }
                        dropdownIconColor="#2563eb"
                        style={styles.nativeSelectorComponent}
                      >
                        {locationOptions.map((loc, idx) => (
                          <Picker.Item
                            key={idx}
                            label={loc}
                            value={loc}
                            style={styles.pickerTextItem}
                          />
                        ))}
                      </Picker>
                    </View>

                    <Text style={styles.editFormLabel}>
                      Edit Project Overview Description
                    </Text>
                    <TextInput
                      style={[styles.editFormInput, styles.editTextAreaInput]}
                      value={editDescription}
                      onChangeText={setEditDescription}
                      multiline
                      numberOfLines={4}
                    />

                    <View style={styles.actionControlRowContainer}>
                      <View style={styles.flexButtonWrapper}>
                        <Pressable
                          style={[
                            styles.actionBtnBlock,
                            styles.saveChangesActionBtn,
                          ]}
                          onPress={handleSaveChanges}
                          disabled={actionLoading}
                        >
                          {actionLoading ? (
                            <ActivityIndicator color="#ffffff" size="small" />
                          ) : (
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              style={styles.actionBtnBlockText}
                            >
                              Save
                            </Text>
                          )}
                        </Pressable>
                      </View>

                      <View style={styles.flexButtonWrapper}>
                        <Pressable
                          style={[
                            styles.actionBtnBlock,
                            styles.cancelEditActionBtn,
                          ]}
                          onPress={() => setIsEditMode(false)}
                        >
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={[
                              styles.actionBtnBlockText,
                              { color: "#475569" },
                            ]}
                          >
                            Back
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8fafc" },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#f8fafc",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#64748b",
    fontWeight: "600",
  },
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
  logoutBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#fef2f2",
  },
  container: { padding: 24, paddingBottom: 100 },
  welcomeText: { fontSize: 15, color: "#64748b", fontWeight: "500" },
  nameText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 24,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: "#111827", fontSize: 15 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 14,
    marginTop: 10,
  },
  grid: { flexDirection: "row", gap: 16, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 2,
  },
  statLabel: { fontSize: 13, fontWeight: "500", color: "#64748b" },
  horizontalScrollList: { gap: 16, paddingRight: 4, paddingBottom: 10 },
  eventCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    borderRadius: 16,
    padding: 16,
    width: 240,
  },
  eventCardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
  },
  eventCardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 5,
  },
  eventCardText: { fontSize: 13, color: "#64748b", fontWeight: "500" },
  clickHintText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#2563eb",
    marginTop: 8,
  },
  emptyContainer: {
    backgroundColor: "#ffffff",
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    width: "100%",
  },
  emptyText: { color: "#64748b", fontSize: 14, fontWeight: "500" },

  fabButton: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    justifyContent: "flex-end",
  },
  modalContentCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "85%",
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    borderBottomWidth: 1,
    borderColor: "#f1f5f9",
    paddingBottom: 12,
  },
  modalHeadingText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  closeModalCross: { padding: 4 },
  statusBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    gap: 12,
  },
  modalMainTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
    flex: 1,
  },
  badgeContainer: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeUpcoming: { backgroundColor: "#eff6ff" },
  badgeCompleted: { backgroundColor: "#f0fdf4" },
  badgeCanceled: { backgroundColor: "#fef2f2" },
  badgeText: { fontSize: 11, fontWeight: "700", color: "#1e293b" },
  metaDetailItemBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    backgroundColor: "#f8fafc",
    padding: 12,
    borderRadius: 10,
  },
  metaDetailValueText: { fontSize: 14, fontWeight: "600", color: "#334155" },
  modalLabelTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
    marginTop: 14,
    marginBottom: 6,
  },
  modalDescriptionBody: {
    fontSize: 14,
    color: "#64748b",
    lineHeight: 22,
    marginBottom: 24,
  },

  actionControlRowContainer: {
    flexDirection: "row",
    width: "100%",
    gap: 6,
    marginTop: 16,
    justifyContent: "space-between",
    alignItems: "center",
  },
  flexButtonWrapper: {
    flex: 1,
  },
  actionBtnBlock: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    paddingHorizontal: 2,
  },
  buttonIconGap: {
    marginRight: 4,
  },
  actionBtnBlockText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  editActionBtn: { backgroundColor: "#2563eb" },
  cancelActionBtn: { backgroundColor: "#f59e0b" },
  deleteActionBtn: { backgroundColor: "#ef4444" },
  saveChangesActionBtn: { backgroundColor: "#22c55e" },
  cancelEditActionBtn: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },

  editFormLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 6,
    marginTop: 12,
  },
  editFormInput: {
    height: 45,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 14,
    backgroundColor: "#ffffff",
    fontSize: 14,
    color: "#111827",
    width: "100%",
  },
  editTextAreaInput: { height: 80, paddingTop: 10, textAlignVertical: "top" },

  datePickerTriggerField: {
    height: 45,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 14,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  datePickerTriggerText: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "500",
  },
  pickerWrapperFrame: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    backgroundColor: "#ffffff",
    width: "100%",
    overflow: "hidden",
    justifyContent: "center",
  },
  nativeSelectorComponent: {
    width: "100%",
    height: 45,
    color: "#111827",
  },
  pickerTextItem: {
    fontSize: 14,
  },
});
