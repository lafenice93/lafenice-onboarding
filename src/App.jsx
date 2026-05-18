import { useApp, SCREENS } from './context/AppContext.jsx';
import PhoneFrame from './components/PhoneFrame.jsx';
import StatusBar from './components/StatusBar.jsx';
import LoginScreen from './screens/LoginScreen.jsx';
import CameraCaptureScreen from './screens/CameraCaptureScreen.jsx';
import AvatarGenerationScreen from './screens/AvatarGenerationScreen.jsx';
import AvatarResultScreen from './screens/AvatarResultScreen.jsx';

export default function App() {
  const { screen } = useApp();
  const isDark = false; // all screens use dark-text statusbar in this build

  return (
    <div className="studio">
      <PhoneFrame themeDark={isDark}>
        <StatusBar time={clockFor(screen)} />

        <div className={`scr ${screen === SCREENS.LOGIN    ? 'active' : ''}`}><LoginScreen /></div>
        <div className={`scr ${screen === SCREENS.CAMERA   ? 'active' : ''}`}><CameraCaptureScreen /></div>
        <div className={`scr ${screen === SCREENS.GENERATE ? 'active' : ''}`}><AvatarGenerationScreen /></div>
        <div className={`scr ${screen === SCREENS.RESULT   ? 'active' : ''}`}><AvatarResultScreen /></div>
      </PhoneFrame>
    </div>
  );
}

function clockFor(screen) {
  switch (screen) {
    case SCREENS.CAMERA:   return '20:50';
    case SCREENS.GENERATE: return '20:51';
    case SCREENS.RESULT:   return '20:52';
    default:               return '9:16';
  }
}
