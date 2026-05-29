$base = 'c:\Users\ganesh.r1\todo\dotrack'

# Helper
function Write-File($path, $content) {
  $full = "$base\$path"
  New-Item -ItemType File -Force -Path $full | Out-Null
  Set-Content -Path $full -Value $content -Encoding UTF8
}

# ── Web page stubs ──────────────────────────────────────────────────────────
Write-File 'apps\web\src\pages\Dashboard\index.tsx' @'
export default function Dashboard() { return <div>Dashboard</div>; }
'@

Write-File 'apps\web\src\pages\MyTodos\index.tsx' @'
export default function MyTodos() { return <div>My Todos</div>; }
'@

Write-File 'apps\web\src\pages\MyTodos\ActiveTodos.tsx' @'
export default function ActiveTodos() { return <div>Active Todos</div>; }
'@

Write-File 'apps\web\src\pages\MyTodos\CompletedTodos.tsx' @'
export default function CompletedTodos() { return <div>Completed</div>; }
'@

Write-File 'apps\web\src\pages\MyTodos\ArchivedTodos.tsx' @'
export default function ArchivedTodos() { return <div>Archived</div>; }
'@

Write-File 'apps\web\src\pages\TodoDetail\index.tsx' @'
export default function TodoDetail() { return <div>Todo Detail</div>; }
'@

Write-File 'apps\web\src\pages\TodoDetail\DayPlanView.tsx' @'
export default function DayPlanView() { return <div>Day Plan</div>; }
'@

Write-File 'apps\web\src\pages\TodoDetail\SubTodoView.tsx' @'
export default function SubTodoView() { return <div>Sub Todos</div>; }
'@

Write-File 'apps\web\src\pages\TodoDetail\CheckInView.tsx' @'
export default function CheckInView() { return <div>Check In</div>; }
'@

Write-File 'apps\web\src\pages\TodoDetail\ProgressView.tsx' @'
export default function ProgressView() { return <div>Progress</div>; }
'@

Write-File 'apps\web\src\pages\Analytics\index.tsx' @'
export default function Analytics() { return <div>Analytics</div>; }
'@

Write-File 'apps\web\src\pages\Analytics\TodoAnalytics.tsx' @'
export default function TodoAnalytics() { return <div>Todo Analytics</div>; }
'@

Write-File 'apps\web\src\pages\History\index.tsx' @'
export default function History() { return <div>History</div>; }
'@

Write-File 'apps\web\src\pages\History\TodoHistory.tsx' @'
export default function TodoHistory() { return <div>Todo History</div>; }
'@

Write-File 'apps\web\src\pages\Settings\index.tsx' @'
export default function Settings() { return <div>Settings</div>; }
'@

Write-File 'apps\web\src\pages\Settings\ProfileSettings.tsx' @'
export default function ProfileSettings() { return <div>Profile</div>; }
'@

Write-File 'apps\web\src\pages\Settings\NotificationSettings.tsx' @'
export default function NotificationSettings() { return <div>Notifications</div>; }
'@

Write-File 'apps\web\src\pages\Settings\AppearanceSettings.tsx' @'
export default function AppearanceSettings() { return <div>Appearance</div>; }
'@

Write-File 'apps\web\src\pages\Settings\DataPrivacySettings.tsx' @'
export default function DataPrivacySettings() { return <div>Data & Privacy</div>; }
'@

Write-File 'apps\web\src\pages\Settings\AccountSettings.tsx' @'
export default function AccountSettings() { return <div>Account</div>; }
'@

Write-File 'apps\web\src\pages\Auth\Login.tsx' @'
export default function Login() { return <div>Login</div>; }
'@

Write-File 'apps\web\src\pages\Auth\Signup.tsx' @'
export default function Signup() { return <div>Signup</div>; }
'@

Write-File 'apps\web\src\pages\Auth\ForgotPassword.tsx' @'
export default function ForgotPassword() { return <div>Forgot Password</div>; }
'@

Write-File 'apps\web\src\pages\Auth\ResetPassword.tsx' @'
export default function ResetPassword() { return <div>Reset Password</div>; }
'@

Write-File 'apps\web\src\pages\Onboarding\index.tsx' @'
export default function Onboarding() { return <div>Onboarding</div>; }
'@

Write-File 'apps\web\src\pages\Onboarding\WelcomeStep.tsx' @'
export default function WelcomeStep() { return <div>Welcome</div>; }
'@

Write-File 'apps\web\src\pages\Onboarding\GoalTypeStep.tsx' @'
export default function GoalTypeStep() { return <div>Goal Types</div>; }
'@

Write-File 'apps\web\src\pages\Onboarding\TimezoneStep.tsx' @'
export default function TimezoneStep() { return <div>Timezone</div>; }
'@

Write-File 'apps\web\src\pages\Onboarding\NotificationStep.tsx' @'
export default function NotificationStep() { return <div>Notifications</div>; }
'@

# ── Web styles ──────────────────────────────────────────────────────────────
Write-File 'apps\web\src\styles\globals.css' @'
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); }
'@

Write-File 'apps\web\src\styles\themes\light.ts' @'
export const light = { bg: "#ffffff", text: "#111111", primary: "#6366f1", surface: "#f9fafb" };
'@

Write-File 'apps\web\src\styles\themes\dark.ts' @'
export const dark = { bg: "#0f172a", text: "#f1f5f9", primary: "#818cf8", surface: "#1e293b" };
'@

Write-File 'apps\web\src\styles\tokens.ts' @'
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 4, md: 8, lg: 16, full: 9999 } as const;
'@

# ── Web public files ─────────────────────────────────────────────────────────
Write-File 'apps\web\public\index.html' @'
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DoTrack</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
'@

Write-File 'apps\web\public\manifest.json' @'
{
  "name": "DoTrack",
  "short_name": "DoTrack",
  "start_url": "/",
  "display": "standalone",
  "theme_color": "#6366f1",
  "background_color": "#ffffff",
  "icons": [{ "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" }]
}
'@

# ── Mobile config files ─────────────────────────────────────────────────────
Write-File 'apps\mobile\package.json' @'
{
  "name": "@dotrack/mobile",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "expo start",
    "android": "expo run:android",
    "ios": "expo run:ios",
    "build": "expo export"
  },
  "dependencies": {
    "@dotrack/shared": "*",
    "react": "18.2.0",
    "react-native": "0.74.0",
    "expo": "~51.0.0",
    "@react-navigation/native": "^6.1.0",
    "@react-navigation/bottom-tabs": "^6.5.0",
    "@react-navigation/native-stack": "^6.9.0",
    "@reduxjs/toolkit": "^2.2.0",
    "react-redux": "^9.1.0",
    "redux-persist": "^6.0.0",
    "@react-native-async-storage/async-storage": "^1.23.0",
    "axios": "^1.7.0",
    "date-fns": "^3.6.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-native": "^0.73.0",
    "typescript": "^5.4.0"
  }
}
'@

Write-File 'apps\mobile\tsconfig.json' @'
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": { "@dotrack/shared": ["../../packages/shared/src/index.ts"] }
  }
}
'@

Write-File 'apps\mobile\app.json' @'
{
  "expo": {
    "name": "DoTrack",
    "slug": "dotrack",
    "version": "1.0.0",
    "platforms": ["ios", "android"],
    "ios": { "bundleIdentifier": "com.dotrack.app", "supportsTablet": true },
    "android": { "package": "com.dotrack.app" },
    "plugins": ["expo-notifications"]
  }
}
'@

Write-File 'apps\mobile\.env.example' @'
API_URL=http://localhost:4000/api/v1
WS_URL=ws://localhost:4000/ws
'@

Write-File 'apps\mobile\src\App.tsx' @'
import { NavigationContainer } from "@react-navigation/native";
import { Provider } from "react-redux";
import { store } from "./store";
import RootNavigator from "./navigation/RootNavigator";

export default function App() {
  return (
    <Provider store={store}>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </Provider>
  );
}
'@

Write-File 'apps\mobile\src\navigation\RootNavigator.tsx' @'
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AuthNavigator from "./AuthNavigator";
import BottomTabNavigator from "./BottomTabNavigator";
import { useAppSelector } from "../store";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const token = useAppSelector((s) => s.auth.accessToken);
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token ? (
        <Stack.Screen name="Main" component={BottomTabNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
}
'@

Write-File 'apps\mobile\src\navigation\BottomTabNavigator.tsx' @'
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Dashboard from "../screens/Dashboard";
import MyTodos from "../screens/MyTodos";
import Analytics from "../screens/Analytics";
import History from "../screens/History";
import Settings from "../screens/Settings";

const Tab = createBottomTabNavigator();

export default function BottomTabNavigator() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Home" component={Dashboard} />
      <Tab.Screen name="My Todos" component={MyTodos} />
      <Tab.Screen name="Analytics" component={Analytics} />
      <Tab.Screen name="History" component={History} />
      <Tab.Screen name="Settings" component={Settings} />
    </Tab.Navigator>
  );
}
'@

Write-File 'apps\mobile\src\navigation\AuthNavigator.tsx' @'
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Login from "../screens/Auth/Login";
import Signup from "../screens/Auth/Signup";

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Signup" component={Signup} />
    </Stack.Navigator>
  );
}
'@

Write-File 'apps\mobile\src\navigation\linking.ts' @'
// Deep link config — maps notification taps to screens (NOTIF-06)
export const linking = {
  prefixes: ["dotrack://"],
  config: {
    screens: {
      Main: {
        screens: {
          "My Todos": {
            screens: {
              TodoDetail: "todo/:id",
              CheckIn: "todo/:id/checkin",
              Overdue: "todo/:id/overdue",
            },
          },
        },
      },
    },
  },
};
'@

Write-File 'apps\mobile\src\store\index.ts' @'
import { configureStore } from "@reduxjs/toolkit";
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from "redux-persist";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useDispatch, useSelector } from "react-redux";
import authReducer from "../../apps/web/src/store/slices/authSlice";

const persistConfig = { key: "root", storage: AsyncStorage };

export const store = configureStore({
  reducer: { auth: persistReducer(persistConfig, authReducer) },
  middleware: (getDefault) =>
    getDefault({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
});

export const persistor = persistStore(store);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppSelector = <T>(sel: (s: RootState) => T) => useSelector(sel);
export const useAppDispatch = () => useDispatch<AppDispatch>();
'@

# ── Mobile screen stubs ────────────────────────────────────────────────────
$screens = @('Dashboard','MyTodos','Analytics','History','Settings')
foreach ($s in $screens) {
  Write-File "apps\mobile\src\screens\$s\index.tsx" @"
import { View, Text } from 'react-native';
export default function $s() { return <View><Text>$s</Text></View>; }
"@
}

Write-File 'apps\mobile\src\screens\Auth\Login.tsx' @'
import { View, Text } from "react-native";
export default function Login() { return <View><Text>Login</Text></View>; }
'@

Write-File 'apps\mobile\src\screens\Auth\Signup.tsx' @'
import { View, Text } from "react-native";
export default function Signup() { return <View><Text>Signup</Text></View>; }
'@

Write-File 'apps\mobile\src\services\api.ts' @'
import axios from "axios";
const api = axios.create({ baseURL: process.env.API_URL });
api.interceptors.request.use((c) => {
  // Token injected via AsyncStorage in real implementation
  return c;
});
export default api;
'@

Write-File 'apps\mobile\src\hooks\usePushNotifications.ts' @'
// FCM + APNs token registration
// TODO: integrate expo-notifications for token retrieval and registration
export function usePushNotifications() {
  return { registerToken: async () => {} };
}
'@

Write-File 'apps\mobile\src\hooks\useOfflineSync.ts' @'
// Queues write operations when offline and replays on reconnect (NFR-06, ERR-05)
import { useEffect } from "react";
import NetInfo from "@react-native-community/netinfo";
export function useOfflineSync() {
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        // TODO: flush offline queue
      }
    });
    return unsub;
  }, []);
}
'@

# ── API nodemon config ────────────────────────────────────────────────────────
Write-File 'apps\api\nodemon.json' @'
{
  "watch": ["src"],
  "ext": "ts",
  "ignore": ["src/**/*.test.ts"],
  "exec": "ts-node src/server.ts"
}
'@

# ── API db seed ──────────────────────────────────────────────────────────────
Write-File 'apps\api\src\db\seeds\001_sample_todo.ts' @'
import type { Knex } from "knex";
// ONB-02: Sample todo pre-loaded for new users during onboarding
export async function seed(knex: Knex): Promise<void> {
  // Seeded via onboarding service, not directly here — placeholder for dev fixtures
}
'@

Write-File 'apps\api\src\db\knexfile.ts' @'
import type { Knex } from "knex";
import "dotenv/config";

const config: Knex.Config = {
  client: "pg",
  connection: process.env.DATABASE_URL,
  migrations: { directory: "./migrations", extension: "ts" },
  seeds: { directory: "./seeds", extension: "ts" },
};

export default config;
'@

Write-File 'apps\api\src\utils\timezone.ts' @'
import { getTodayInTimezone } from "@dotrack/shared";
export { getTodayInTimezone };

export function getLocalHour(timezone: string): number {
  return parseInt(
    new Intl.DateTimeFormat("en", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date())
  );
}
'@

Write-File 'apps\api\src\utils\progressCalc.ts' @'
// Re-exports shared formula with API-layer convenience wrapper
export { calculateCompletionPct, calculateSubTodoRollup } from "@dotrack/shared";
'@

Write-File 'apps\api\src\utils\logger.ts' @'
export const logger = {
  info: (...args: unknown[]) => console.log("[INFO]", ...args),
  warn: (...args: unknown[]) => console.warn("[WARN]", ...args),
  error: (...args: unknown[]) => console.error("[ERROR]", ...args),
};
'@

Write-File 'apps\api\src\config\s3.ts' @'
import AWS from "aws-sdk";
import { env } from "./env";

export const s3 = new AWS.S3({
  accessKeyId: env.AWS_ACCESS_KEY_ID,
  secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  region: env.AWS_REGION,
});
'@

Write-Host "All remaining files written."
