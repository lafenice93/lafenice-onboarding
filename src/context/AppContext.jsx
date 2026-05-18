import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';

const AppContext = createContext(null);

const SCREENS = {
  LOGIN:    'login',
  CAMERA:   'camera',
  GENERATE: 'generate',
  RESULT:   'result',
};

function initialScreen() {
  if (typeof window === 'undefined') return SCREENS.LOGIN;
  const p = new URLSearchParams(window.location.search).get('screen');
  if (p && Object.values(SCREENS).includes(p)) return p;
  return SCREENS.LOGIN;
}

export function AppProvider({ children }) {
  const [screen,  setScreen]  = useState(initialScreen);
  const [user,    setUser]    = useState(null);
  const [capture, setCapture] = useState(null);
  const [avatar,  setAvatar]  = useState(null);
  const [error,   setError]   = useState(null);

  // dev preview: ?screen=result needs a fake avatar so the screen renders
  useEffect(() => {
    if (screen === SCREENS.RESULT && !avatar) {
      setAvatar({
        imageDataUrl: null,
        identityScore: 0.78,
        placeholder: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo  = useCallback((next) => setScreen(next), []);
  const reset = useCallback(() => {
    setScreen(SCREENS.LOGIN);
    setUser(null); setCapture(null); setAvatar(null); setError(null);
  }, []);

  const value = useMemo(() => ({
    SCREENS, screen, goTo,
    user, setUser,
    capture, setCapture,
    avatar, setAvatar,
    error, setError,
    reset,
  }), [screen, user, capture, avatar, error, goTo, reset]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}

export { SCREENS };
