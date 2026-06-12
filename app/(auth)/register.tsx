import { Link, useRouter } from "expo-router";
import { useState, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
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
// Import Ionicons for the native look eye icons
import { Ionicons } from "@expo/vector-icons";

// Import your Firebase instances
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../../firebase/config";

export default function RegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // States to toggle password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Focus references for smooth keyboard progression
  const emailInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);
  const confirmPasswordInputRef = useRef<TextInput>(null);

  const handleRegister = async () => {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      Alert.alert("Registration required", "Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        "Password mismatch",
        "Password and confirm password must match.",
      );
      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        createdAt: new Date().toISOString(),
      });

      Alert.alert("Registration successful", `Welcome, ${fullName}!`);
      router.replace("/(auth)/login");
    } catch (error: any) {
      console.error(error);
      let errorMessage = "Something went wrong. Please try again.";
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "That email address is already in use!";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "That email address is invalid!";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "The password is too weak (min 6 characters).";
      }
      Alert.alert("Registration Failed", errorMessage);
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
        >
          {/* Top Section */}
          <View style={styles.welcomeSection}>
            <Text style={styles.brandTitle}>ManageEvent</Text>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>
              Register to access the event app
            </Text>
          </View>

          {/* Form Fields Stack */}
          <View style={styles.formContainer}>
            <TextInput
              placeholder="Full Name"
              value={fullName}
              onChangeText={setFullName}
              style={styles.input}
              autoCapitalize="words"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => emailInputRef.current?.focus()}
              blurOnSubmit={false}
            />

            <TextInput
              ref={emailInputRef}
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

            {/* Password Input Container */}
            <View style={styles.passwordContainer}>
              <TextInput
                ref={passwordInputRef}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                style={styles.passwordInput}
                autoCapitalize="none"
                secureTextEntry={!showPassword} // Managed by state
                editable={!loading}
                returnKeyType="next"
                onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
                blurOnSubmit={false}
              />
              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={12} // Extends touch target size out into padding safely
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="#6b7280"
                />
              </Pressable>
            </View>

            {/* Confirm Password Input Container */}
            <View style={styles.passwordContainer}>
              <TextInput
                ref={confirmPasswordInputRef}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                style={styles.passwordInput}
                autoCapitalize="none"
                secureTextEntry={!showConfirmPassword} // Managed by state
                editable={!loading}
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={12}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color="#6b7280"
                />
              </Pressable>
            </View>

            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Register</Text>
              )}
            </Pressable>
          </View>

          {/* Navigation switch zone */}
          <View style={styles.footer}>
            <View style={styles.dividerRow}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.line} />
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account?</Text>
              <Link href="/(auth)/login" style={styles.footerLink}>
                Login
              </Link>
            </View>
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
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  welcomeSection: {
    marginTop: 30,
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
    marginVertical: 24,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 14,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#f9fafb",
  },
  // Row wrapper to place input text and absolute icon inside the same container frame
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    marginBottom: 14,
    backgroundColor: "#f9fafb",
    height: 54,
    position: "relative",
  },
  passwordInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 16,
    fontSize: 16,
    color: "#111827",
  },
  eyeButton: {
    position: "absolute",
    right: 16,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 16,
    height: 54,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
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
    marginTop: 12,
  },
  footerText: { color: "#6b7280", fontSize: 15 },
  footerLink: { color: "#2563eb", fontWeight: "700", fontSize: 15 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  line: { flex: 1, height: 1, backgroundColor: "#e5e7eb" },
  dividerText: {
    color: "#9ca3af",
    paddingHorizontal: 10,
    fontSize: 14,
  },
});
