module.exports = {
  expo: {
    name: "Sportivo",
    slug: "mobile",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "mobile",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#1B4D3E",
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: "com.sportivo.app",
    },
    android: {
      package: "com.sportivo.app",
    },
    web: {
      favicon: "./assets/images/icon.png",
    },
    plugins: [
      [
        "expo-router",
        {
          origin: "https://replit.com/",
        },
      ],
      "expo-font",
      "expo-web-browser",
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      mapboxToken: process.env.MAPBOX_PUBLIC_KEY || process.env.EXPO_PUBLIC_MAPBOX_TOKEN || "",
    },
  },
};
