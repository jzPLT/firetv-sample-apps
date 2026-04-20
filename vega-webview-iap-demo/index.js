import {AppRegistry, LogBox} from 'react-native';
import App from './src/App';
import {name} from './app.json';

LogBox.ignoreAllLogs(true);

AppRegistry.registerComponent(name, () => App);
