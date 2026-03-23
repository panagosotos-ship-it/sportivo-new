import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  useColorScheme, KeyboardAvoidingView, Platform, ScrollView,
  Alert, ActivityIndicator, Image,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

const logo = require("../../assets/images/logo.png");

export default function LoginScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t("common_error"), t("auth_fill_fields"));
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismiss();
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t("common_error"), err.message || t("auth_wrong_credentials"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity onPress={() => router.back()}>
            <Feather name="x" size={24} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.logo}>
          <Image source={logo} style={styles.logoImage} resizeMode="contain" />
          <Text style={[styles.logoSub, { color: theme.textMuted }]}>{t("auth_login_subtitle")}</Text>
        </View>

        <Text style={[styles.heading, { color: theme.text }]}>{t("auth_login_title")}</Text>

        <View style={styles.form}>
          <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Feather name="mail" size={18} color={theme.textMuted} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder="Email"
              placeholderTextColor={theme.textMuted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="next"
            />
          </View>

          <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Feather name="lock" size={18} color={theme.textMuted} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder={t("auth_password")}
              placeholderTextColor={theme.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
              <Feather name={showPass ? "eye-off" : "eye"} size={18} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: Colors.primary }, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>{t("auth_login_btn")}</Text>
            )}
          </TouchableOpacity>

          <View style={[styles.demoBlock, { backgroundColor: Colors.accent + "15" }]}>
            <Text style={[styles.demoTitle, { color: theme.textMuted }]}>{t("auth_demo_accounts")}</Text>
            <TouchableOpacity onPress={() => { setEmail("player@sportivo.gr"); setPassword("password123"); }}>
              <Text style={[styles.demoLink, { color: Colors.primary }]}>player@sportivo.gr</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setEmail("owner@sportivo.gr"); setPassword("password123"); }}>
              <Text style={[styles.demoLink, { color: Colors.primary }]}>owner@sportivo.gr {t("auth_owner_label")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>{t("auth_no_account")}</Text>
          <TouchableOpacity onPress={() => router.replace("/(auth)/register" as any)}>
            <Text style={[styles.footerLink, { color: Colors.primary }]}>{t("auth_register_btn")}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  topBar: { marginBottom: 20 },
  logo: { alignItems: "center", gap: 6, marginBottom: 32 },
  logoImage: { width: 200, height: 60 },
  logoSub: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  heading: { fontSize: 26, fontFamily: "Nunito_800ExtraBold", marginBottom: 24 },
  form: { gap: 14 },
  inputGroup: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Nunito_400Regular" },
  btn: { paddingVertical: 16, borderRadius: 14, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
  demoBlock: { padding: 14, borderRadius: 12, gap: 5 },
  demoTitle: { fontSize: 12, fontFamily: "Nunito_600SemiBold" },
  demoLink: { fontSize: 12, fontFamily: "Nunito_400Regular", textDecorationLine: "underline" },
  footer: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 32 },
  footerText: { fontSize: 14, fontFamily: "Nunito_400Regular" },
  footerLink: { fontSize: 14, fontFamily: "Nunito_700Bold" },
});
