import AsyncStorage from "@react-native-async-storage/async-storage";

export const IS_LOGGED_IN_KEY = "@is_logged_in";

type UnauthorizedHandler = () => void | Promise<void>;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export async function isLoggedIn(): Promise<boolean> {
  const value = await AsyncStorage.getItem(IS_LOGGED_IN_KEY);
  return value === "true";
}

export async function setLoggedIn(loggedIn: boolean): Promise<void> {
  await AsyncStorage.setItem(IS_LOGGED_IN_KEY, loggedIn ? "true" : "false");
}

export async function clearAuthTokens(): Promise<void> {
  await AsyncStorage.removeItem(IS_LOGGED_IN_KEY);
}

export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  unauthorizedHandler = handler;

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export async function notifyUnauthorized() {
  await unauthorizedHandler?.();
}

export async function getAccessToken(): Promise<string | null> {
  const loggedIn = await isLoggedIn();
  return loggedIn ? "local_session" : null;
}

export async function getRefreshToken(): Promise<string | null> {
  return null;
}

export async function saveAuthTokens(_tokens: {
  access?: string | null;
  refresh?: string | null;
}): Promise<void> {
  await setLoggedIn(true);
}
