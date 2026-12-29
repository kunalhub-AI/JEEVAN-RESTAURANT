import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.jeevanrestaurant.rms.admin",
  appName: "Jeevan RMS Admin",
  webDir: "dist",
  android: {
    path: "../rms-android",
    allowMixedContent: false,
    backgroundColor: "#0B0B12",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
