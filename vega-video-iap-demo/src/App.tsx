import React from 'react';
import {enableFreeze, enableScreens} from '@amazon-devices/react-native-screens';
import {createNativeStackNavigator} from '@amazon-devices/react-navigation__native-stack';
import {NavigationContainer} from '@amazon-devices/react-navigation__native';
import {HomeScreen} from './screens/HomeScreen';
import {StoreScreen} from './screens/StoreScreen';

enableScreens();
enableFreeze();

type RootStackParamList = {
  Home: undefined;
  Store: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const App = () => (
  <NavigationContainer>
    <Stack.Navigator initialRouteName="Home" screenOptions={{headerShown: false}}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Store" component={StoreScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);

export default App;
