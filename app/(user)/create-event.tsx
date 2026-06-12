import { Ionicons } from "@expo/vector-icons";
import { addDoc, collection } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../firebase/config";

// Import the Native Date Picker Engine
import DateTimePicker from "@react-native-community/datetimepicker";

const VENUES = [
  "Movenpick Hotel, Karachi",
  "Serena Hotel, Islamabad",
  "Expo Centre, Karachi",
  "Habib University Auditorium, Karachi",
  "LUMS Complex, Lahore",
  "PC Hotel, Lahore",
  "Jinnah Convention Centre, Islamabad",
  "Expo Centre, Johar Town, Lahore",
  "Marriott Hotel, Islamabad",
];

export default function CreateEventScreen() {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(""); // Stores 'YYYY-MM-DD' string for backend sync
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  // UI States to toggle custom dropdown modal panels
  const [venueModalVisible, setVenueModalVisible] = useState(false);
  const [showNativeCalendar, setShowNativeCalendar] = useState(false);
  const [nativeDateValue, setNativeDateValue] = useState(new Date());

  // Helper to format JavaScript Date objects into clean YYYY-MM-DD strings
  const formatDateString = (dateObj: Date) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Mobile Native Calendar Change Event Handler
  const onNativeDateChange = (event: any, selectedDate?: Date) => {
    // Hide picker overlay immediately on Android
    if (Platform.OS === "android") {
      setShowNativeCalendar(false);
    }

    if (selectedDate) {
      setNativeDateValue(selectedDate);
      setDate(formatDateString(selectedDate)); // Converts to 'YYYY-MM-DD' string format smoothly
    }
  };

  const handleCreateEvent = async () => {
    if (!title.trim() || !date.trim() || !location || !description.trim()) {
      Alert.alert(
        "Fields missing",
        "Please fill out all form inputs to list your event.",
      );
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "events"), {
        title: title.trim(),
        date: date,
        location: location,
        description: description.trim(),
        userId: auth.currentUser?.uid,
        status: "upcoming",
        createdAt: new Date().toISOString(),
      });

      Alert.alert("Success 🎉", "Your event has been successfully scheduled!");
      setTitle("");
      setDate("");
      setLocation("");
      setDescription("");
      setNativeDateValue(new Date());
    } catch (e) {
      console.error(e);
      Alert.alert(
        "Listing Error",
        "Failed to compile listing parameters to Firestore.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Create Event</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Event Title */}
          <Text style={styles.formLabel}>Event Title</Text>
          <TextInput
            placeholder="e.g. Annual Developers Meetup"
            placeholderTextColor="#94a3b8"
            value={title}
            onChangeText={setTitle}
            style={styles.input}
            editable={!loading}
          />

          {/* Date Picker Component */}
          <Text style={styles.formLabel}>Date</Text>
          {Platform.OS === "web" ? (
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={loading}
              style={styles.webDatePicker}
            />
          ) : (
            /* Custom Interactive Native Calendar Trigger Box for Mobile Screens */
            <Pressable
              style={styles.customSelectorButton}
              onPress={() => !loading && setShowNativeCalendar(true)}
            >
              <Text
                style={[
                  styles.selectorButtonText,
                  !date && { color: "#94a3b8" },
                ]}
              >
                {date || "Select event calendar date..."}
              </Text>
              <Ionicons name="calendar-outline" size={18} color="#64748b" />
            </Pressable>
          )}

          {/* Inline Native Picker Render Window for iOS/Android Contexts */}
          {showNativeCalendar && Platform.OS !== "web" && (
            <View>
              {Platform.OS === "ios" && (
                // iOS requires a quick confirmation bar above its inline wheel layout
                <View style={styles.iosBar}>
                  <Pressable
                    onPress={() => setShowNativeCalendar(false)}
                    style={styles.iosDoneBtn}
                  >
                    <Text style={styles.iosDoneText}>Confirm Date</Text>
                  </Pressable>
                </View>
              )}
              <DateTimePicker
                value={nativeDateValue}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                onChange={onNativeDateChange}
                minimumDate={new Date()} // Prevents organizers from booking backdated events
              />
            </View>
          )}

          {/* Location Picker Dropdown */}
          <Text style={styles.formLabel}>Location Venue</Text>
          {Platform.OS === "web" ? (
            <View style={styles.pickerContainer}>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                disabled={loading}
                style={styles.webSelect}
              >
                <option value="">Select a location venue...</option>
                {VENUES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </View>
          ) : (
            <Pressable
              style={styles.customSelectorButton}
              onPress={() => !loading && setVenueModalVisible(true)}
            >
              <Text
                style={[
                  styles.selectorButtonText,
                  !location && { color: "#94a3b8" },
                ]}
              >
                {location || "Select a location venue..."}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#64748b" />
            </Pressable>
          )}

          {/* Description */}
          <Text style={styles.formLabel}>Description</Text>
          <TextInput
            placeholder="Provide complete overview layout guidelines..."
            placeholderTextColor="#94a3b8"
            value={description}
            onChangeText={setDescription}
            style={[styles.input, styles.textArea]}
            multiline
            numberOfLines={4}
            editable={!loading}
          />

          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleCreateEvent}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>List Event</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* MOBILE BOTTOM SHEET MODAL SELECTOR PANEL */}
      <Modal
        visible={venueModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setVenueModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Venue Location</Text>
              <Pressable
                onPress={() => setVenueModalVisible(false)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>

            <FlatList
              data={VENUES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.venueOption,
                    location === item && styles.selectedVenueOption,
                  ]}
                  onPress={() => {
                    setLocation(item);
                    setVenueModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.venueOptionText,
                      location === item && styles.selectedVenueText,
                    ]}
                  >
                    {item}
                  </Text>
                  {location === item && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#2563eb"
                    />
                  )}
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    height: 60,
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  container: { padding: 24 },
  formLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 6,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
    backgroundColor: "#ffffff",
    fontSize: 15,
    color: "#111827",
  },
  textArea: { height: 100, paddingTop: 12, textAlignVertical: "top" },

  customSelectorButton: {
    height: 50,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  selectorButtonText: { fontSize: 15, color: "#111827" },

  pickerContainer: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    marginBottom: 20,
    overflow: "hidden",
  },
  webSelect: {
    height: 50,
    width: "100%",
    paddingHorizontal: 12,
    borderWidth: 0,
    backgroundColor: "transparent",
    color: "#111827",
    fontSize: 15,
  },
  webDatePicker: {
    height: 50,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
    backgroundColor: "#ffffff",
    fontSize: 15,
    fontFamily: "inherit",
    color: "#111827",
    width: "100%",
  },
  button: {
    backgroundColor: "#2563eb",
    height: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
  buttonDisabled: { backgroundColor: "#93c5fd" },
  buttonText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },

  // Native Calendar iOS Helper styles
  iosBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    backgroundColor: "#f1f5f9",
    padding: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  iosDoneBtn: { paddingHorizontal: 12, paddingVertical: 4 },
  iosDoneText: { color: "#2563eb", fontWeight: "700" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderColor: "#f1f5f9",
  },
  modalTitle: { fontSize: 16, fontWeight: "700", color: "#0f172a" },
  closeBtn: { padding: 4 },
  venueOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderColor: "#f8fafc",
  },
  selectedVenueOption: { backgroundColor: "#eff6ff" },
  venueOptionText: { fontSize: 14, color: "#334155", fontWeight: "500" },
  selectedVenueText: { color: "#2563eb", fontWeight: "700" },
});
