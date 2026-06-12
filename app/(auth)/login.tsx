import { Link, useRouter } from "expo-router";
import { useState, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase/config";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Focus ref for seamless keyboard progression
  const passwordInputRef = useRef<TextInput>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Login required", "Please enter both email and password.");
      return;
    }

    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace("/(user)/dashboard");
    } catch (error: any) {
      console.error(error);
      let errorMessage = "Invalid email or password. Please try again.";
      if (error.code === "auth/invalid-email") {
        errorMessage = "The email address format is invalid.";
      } else if (
        error.code === "auth/user-not-found" ||
        error.code === "auth/wrong-password"
      ) {
        errorMessage = "Incorrect email or password.";
      }
      Alert.alert("Login Failed", errorMessage);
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
        <View style={styles.innerContainer}>
          {/* Header has been brought inside the main container layout */}
          <View style={styles.welcomeSection}>
            <Text style={styles.brandTitle}>ManageEvent</Text>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Login to continue</Text>
          </View>

          <View style={styles.formContainer}>
            <TextInput
              placeholder="Email"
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
              onSubmitEditing={handleLogin}
            />

            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Login</Text>
              )}
            </Pressable>
          </View>

          {/* Actionable items brought to the bottom thumb zone */}
          <View style={styles.footer}>
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Don't have an account?</Text>
              <Link href="/(auth)/register" style={styles.footerLink}>
                Sign up
              </Link>
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.line} />
            </View>

            <Link href="/(auth)/admin-login" asChild>
              <Pressable style={styles.adminButton} disabled={loading}>
                <Text style={styles.adminButtonText}>Access Admin Portal</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#ffffff" },
  container: { flex: 1 },
  innerContainer: {
    flex: 1,
    justifyContent: "space-between", // Pushes header to top, form to middle, footer to bottom
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  welcomeSection: {
    marginTop: 40,
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#2563eb",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  title: { fontSize: 32, fontWeight: "700", marginBottom: 6, color: "#111827" },
  subtitle: { fontSize: 16, color: "#6b7280" },
  formContainer: {
    flex: 1,
    justifyContent: "center",
    marginVertical: 20,
  },
  input: {
    height: 54, // Slightly enlarged for even better thumb-target clearance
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
    backgroundColor: "#2563eb",
    borderRadius: 16,
    height: 54,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#2563eb",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  buttonDisabled: { backgroundColor: "#93c5fd" },
  buttonText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  footer: {
    marginBottom: 20,
    alignItems: "center",
  },
  footerRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 16,
  },
  footerText: { color: "#6b7280", fontSize: 15 },
  footerLink: { color: "#2563eb", fontWeight: "700", fontSize: 15 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginVertical: 12,
  },
  line: { flex: 1, height: 1, backgroundColor: "#e5e7eb" },
  dividerText: {
    color: "#9ca3af",
    paddingHorizontal: 10,
    fontSize: 14,
  },
  adminButton: {
    width: "100%",
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  adminButtonText: { color: "#4b5563", fontWeight: "600", fontSize: 15 },
});
