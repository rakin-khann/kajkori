import React from "react";
import { Tabs } from "expo-router";
import { colors } from "../../constants/theme";
import { IcHome, IcSearch, IcPlus, IcChat, IcUser } from "../../components/icons";

/** Familiar bottom navigation: Home · Discover · Create · Messages · Profile. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
          borderTopColor: colors.border,
          backgroundColor: "#fff",
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "হোম",
          tabBarIcon: ({ color, size }) => <IcHome size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: "খুঁজুন",
          tabBarIcon: ({ color, size }) => <IcSearch size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "পোস্ট",
          tabBarIcon: ({ color, size }) => <IcPlus size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "মেসেজ",
          tabBarIcon: ({ color, size }) => <IcChat size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "প্রোফাইল",
          tabBarIcon: ({ color, size }) => <IcUser size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
