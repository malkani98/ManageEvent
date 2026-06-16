import { Link, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Import Firebase Auth so the admin logs in cleanly to the server environment
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase/config";

export default function AdminLoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Focus ref for seamless keyboard progression
  const passwordInputRef = useRef<TextInput>(null);

  const handleAdminLogin = async () => {
    const formattedEmail = email.trim();

    // 1. Hardcoded credential barrier check
    if (formattedEmail !== "Admin@gmail.com" || password !== "Admin.21") {
      Alert.alert(
        "Access Denied",
        "Incorrect Admin email or password credentials.",
      );
      return;
    }

    setLoading(true);

    type FirebaseError = {
      code: string;
      message: string;
    };

    try {
      // 2. Authenticate session with Firebase
      await signInWithEmailAndPassword(auth, formattedEmail, password);

      // 3. Forward securely to Admin Dashboard layout
      router.replace("/(admin)/dashboard");
    } catch (error: unknown) {
      console.error(error);
      const firebaseError = error as FirebaseError;
      let errorMessage =
        "Firebase authentication failed. Ensure this account exists in your Auth Dashboard.";

      if (firebaseError.code === "auth/network-request-failed") {
        errorMessage = "Network error. Please check your internet connection.";
      }

      Alert.alert("System Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          bounces={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* System Identity brought cleanly inside the mobile viewport canvas */}
          <View style={styles.welcomeSection}>
            {/* Brand Logo & Identity Experience */}
            <View style={styles.welcomeSection}>
              <Image
                source={require("../../assets/images/logo.png")}
                style={styles.logo}
              />
            </View>
            <Text style={styles.title}>Admin Portal</Text>
            <Text style={styles.subtitle}>
              Sign in to manage system metrics
            </Text>
          </View>

          {/* Form container fields */}
          <View style={styles.formContainer}>
            <TextInput
              placeholder="Admin Email"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              blurOnSubmit={false}
            />

            <TextInput
              ref={passwordInputRef}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              autoCapitalize="none"
              secureTextEntry
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={handleAdminLogin}
            />

            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleAdminLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Launch Admin Dashboard</Text>
              )}
            </Pressable>
          </View>

          {/* Core navigation switch brought down to the comfortable thumb zone */}
          <View style={styles.footer}>
            <View style={styles.dividerRow}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>Switch Workspace</Text>
              <View style={styles.line} />
            </View>

            <Link href="/(auth)/login" asChild>
              <Pressable style={styles.userLoginButton} disabled={loading}>
                <Text style={styles.userLoginButtonText}>
                  Return to User Login
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#ffffff" },
  container: { flex: 1 },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "space-between", // Maintain clean vertical spacing distribution
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  welcomeSection: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 20,
  },
  logo: {
    width: 180,
    height: 75,
    resizeMode: "contain",
    marginBottom: 10,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#dc2626", // Retaining system alert red palette for admin context
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  badgeContainer: {
    backgroundColor: "#fef2f2",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#fee2e2",
  },
  badgeText: {
    fontSize: 10,
    color: "#dc2626",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  // logo: {
  //   width: 72,
  //   height: 72,
  //   resizeMode: "contain",
  //   marginBottom: 12,
  // },
  title: { fontSize: 32, fontWeight: "700", marginBottom: 6, color: "#111827" },
  subtitle: { fontSize: 16, color: "#6b7280" },
  formContainer: {
    marginVertical: 20, // Removed flex: 1 to stop layout crushing on keyboard focus
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#f9fafb",
  },
  button: {
    backgroundColor: "#dc2626",
    borderRadius: 16,
    height: 54,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#dc2626",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  buttonDisabled: { backgroundColor: "#fca5a5" },
  buttonText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  footer: {
    marginTop: "auto", // Dynamically pushes the switch workspace button downward
    marginBottom: 20,
    alignItems: "center",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginVertical: 16,
  },
  line: { flex: 1, height: 1, backgroundColor: "#e5e7eb" },
  dividerText: {
    color: "#9ca3af",
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: "500",
  },
  userLoginButton: {
    width: "100%",
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  userLoginButtonText: { color: "#4b5563", fontWeight: "600", fontSize: 15 },
});
