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
