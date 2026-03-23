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

export default function RegisterScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const { t } = useLanguage();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"USER" | "OWNER">("USER");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !password) {
      Alert.alert(t("common_error"), t("auth_fill_required"));
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert(t("common_error"), t("auth_passwords_match"));
      return;
    }
    if (password.length < 8) {
      Alert.alert(t("common_error"), t("auth_password_length"));
      return;
    }

    setLoading(true);
    try {
      await register({ firstName, lastName, email: email.trim().toLowerCase(), password, phone: phone || undefined, role });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismiss();
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t("common_error"), err.message || t("auth_register_error"));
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

        <Image source={logo} style={styles.logoImage} resizeMode="contain" />
        <Text style={[styles.heading, { color: theme.text }]}>{t("auth_register_title")}</Text>
        <Text style={[styles.subHeading, { color: theme.textMuted }]}>{t("auth_register_subtitle")}</Text>

        <View style={styles.form}>
          <View style={styles.row}>
            <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card, flex: 1 }]}>
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder={t("auth_first_name")}
                placeholderTextColor={theme.textMuted}
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>
            <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card, flex: 1 }]}>
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder={t("auth_last_name")}
                placeholderTextColor={theme.textMuted}
                value={lastName}
                onChangeText={setLastName}
              />
            </View>
          </View>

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
            />
          </View>

          <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Feather name="phone" size={18} color={theme.textMuted} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder={t("auth_phone")}
              placeholderTextColor={theme.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Feather name="lock" size={18} color={theme.textMuted} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder={t("auth_password_hint")}
              placeholderTextColor={theme.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
              <Feather name={showPass ? "eye-off" : "eye"} size={18} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Feather name="lock" size={18} color={theme.textMuted} />
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder={t("auth_confirm_password")}
              placeholderTextColor={theme.textMuted}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPass}
            />
          </View>

          {/* Role Selection */}
          <View>
            <Text style={[styles.roleLabel, { color: theme.textSecondary }]}>{t("auth_register_as")}</Text>
            <View style={styles.roleOptions}>
              <TouchableOpacity
                style={[
                  styles.roleOption,
                  { borderColor: theme.border, backgroundColor: theme.card },
                  role === "USER" && { borderColor: Colors.primary, backgroundColor: Colors.primary + "10" },
                ]}
                onPress={() => setRole("USER")}
              >
                <Feather name="user" size={24} color={role === "USER" ? Colors.primary : theme.textMuted} />
                <Text style={[styles.roleOptionText, { color: role === "USER" ? Colors.primary : theme.textSecondary }]}>
                  {t("auth_role_player")}
                </Text>
                <Text style={[styles.roleOptionSub, { color: theme.textMuted }]}>
                  {t("auth_role_player_sub")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.roleOption,
                  { borderColor: theme.border, backgroundColor: theme.card },
                  role === "OWNER" && { borderColor: Colors.primary, backgroundColor: Colors.primary + "10" },
                ]}
                onPress={() => setRole("OWNER")}
              >
                <Feather name="home" size={24} color={role === "OWNER" ? Colors.primary : theme.textMuted} />
                <Text style={[styles.roleOptionText, { color: role === "OWNER" ? Colors.primary : theme.textSecondary }]}>
                  {t("auth_role_owner")}
                </Text>
                <Text style={[styles.roleOptionSub, { color: theme.textMuted }]}>
                  {t("auth_role_owner_sub")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: Colors.primary }, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>{t("auth_register_btn")}</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>{t("auth_have_account")}</Text>
          <TouchableOpacity onPress={() => router.replace("/(auth)/login" as any)}>
            <Text style={[styles.footerLink, { color: Colors.primary }]}>{t("common_login")}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  topBar: { marginBottom: 12 },
  logoImage: { width: 160, height: 46, marginBottom: 16 },
  heading: { fontSize: 28, fontFamily: "Nunito_800ExtraBold", marginBottom: 6 },
  subHeading: { fontSize: 14, fontFamily: "Nunito_400Regular", marginBottom: 28 },
  form: { gap: 14 },
  row: { flexDirection: "row", gap: 10 },
  inputGroup: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Nunito_400Regular" },
  roleLabel: { fontSize: 14, fontFamily: "Nunito_600SemiBold", marginBottom: 10 },
  roleOptions: { flexDirection: "row", gap: 10 },
  roleOption: {
    flex: 1, borderWidth: 2, borderRadius: 12, padding: 14, alignItems: "center", gap: 6,
  },
  roleOptionText: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  roleOptionSub: { fontSize: 11, fontFamily: "Nunito_400Regular", textAlign: "center" },
  btn: { paddingVertical: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
  footer: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 24 },
  footerText: { fontSize: 14, fontFamily: "Nunito_400Regular" },
  footerLink: { fontSize: 14, fontFamily: "Nunito_700Bold" },
});
