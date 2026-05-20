import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAccentColor, useThemeColor } from "../../hooks/use-theme-color";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "../../components/ScreenHeader";

interface ContactOptionProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  onPress: () => void;
}

const ContactOption = ({ icon, title, subtitle, onPress }: ContactOptionProps) => {
  const textColor = useThemeColor({}, "text");
  const surfaceColor = useThemeColor({}, "surface");
  const accentColor = useAccentColor();
  return (
    <TouchableOpacity 
      style={[styles.optionCard, { backgroundColor: surfaceColor }]} 
      onPress={onPress}
    >
      <View style={styles.optionIcon}>
        <Ionicons name={icon} size={28} color={accentColor} />
      </View>
      <View style={styles.optionText}>
        <Text style={[styles.optionTitle, { color: textColor }]}>{title}</Text>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
    </TouchableOpacity>
  );
};

export default function ContactScreen() {
  const navigation = useNavigation<any>();
  const backgroundColor = useThemeColor({}, "background");
  const textColor = useThemeColor({}, "text");
  const accentColor = useAccentColor();
  const insets = useSafeAreaInsets();

  const handleEmail = () => {
    Linking.openURL('mailto:xdev.eslam@gmail.com');
  };

  const handleGithub = (url: string) => {
    Linking.openURL(url);
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScreenHeader screenTitle="Contact Us" />

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 85 }]}>
        <View style={styles.heroSection}>
          <View style={[styles.heroIconCircle, { backgroundColor: accentColor, shadowColor: accentColor }]}>
            <Ionicons name="code-slash-outline" size={50} color="#fff" />
          </View>
          <Text style={[styles.heroTitle, { color: textColor }]}>The Creators</Text>
          <Text style={styles.heroSubtitle}>GiG Player was developed with passion. Connect with the authors below.</Text>
        </View>

        <View style={styles.optionsSection}>
          <ContactOption 
            icon="logo-github" 
            title="Eslam" 
            subtitle="Principal Developer"
            onPress={() => handleGithub('https://github.com/DevEslam1')}
          />
          <ContactOption 
            icon="logo-github" 
            title="Karima Mahmoud" 
            subtitle="Developer & Designer"
            onPress={() => handleGithub('https://github.com/KarimaMahmoud626')}
          />
          <ContactOption 
            icon="mail-outline" 
            title="Email us" 
            subtitle="For inquiries and support"
            onPress={handleEmail}
          />
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: "center",
    marginVertical: 32,
  },
  heroIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
    paddingHorizontal: 40,
  },
  optionsSection: {
    marginBottom: 32,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "rgba(148, 163, 184, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  optionSubtitle: {
    fontSize: 13,
    color: "#94A3B8",
  },
});
