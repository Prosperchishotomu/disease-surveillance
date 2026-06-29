import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import appJson from './app.json';

const appName = appJson.expo ? appJson.expo.name : appJson.name;
AppRegistry.registerComponent(appName, () => App);