import type { CapacitorConfig } from "@capacitor/cli";

// Set only while preparing a temporary Android test APK that loads the Vercel app.
// Keep this unset for a packaged/local web build.
const androidTestServerUrl = process.env.EDUTEST_ANDROID_TEST_URL;

const config: CapacitorConfig = {
  appId: "id.edutest.student",
  appName: "EduTest Siswa",
  webDir: "capacitor-web",
  ...(androidTestServerUrl ? { server: { url: androidTestServerUrl } } : {}),
};

export default config;
