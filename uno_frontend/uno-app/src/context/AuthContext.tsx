import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { BackendContext } from "../App.js";

interface User {
  id: string;
  username?: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  isAuthenticated: boolean;

  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Decode the JWT payload.
 *
 * This is ONLY used to read information such as
 * subject/username and expiry for the frontend.
 *
 * The frontend never uses this to decide whether
 * a request is actually authorized.
 */
function decodeToken(token: string): Record<string, any> | null {
  try {
    const payload = token.split(".")[1];

    if (!payload) {
      return null;
    }

    const decoded = atob(
      payload.replace(/-/g, "+").replace(/_/g, "/")
    );

    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function getUserFromToken(token: string): User | null {
  const payload = decodeToken(token);

  if (!payload) {
    return null;
  }

  if (!payload.sub) {
    return null;
  }

  return {
    id: String(payload.sub),
    username: payload.username
      ? String(payload.username)
      : undefined,
  };
}

function getTokenExpiry(token: string): number | null {
  const payload = decodeToken(token);

  if (!payload?.exp) {
    return null;
  }

  // JWT exp is in seconds.
  return payload.exp * 1000;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const backendUrl = useContext(BackendContext);

  const API_BASE_URL = backendUrl ? `${backendUrl}/api` : import.meta.env.VITE_API_URL + "/api";

  const [accessToken, setAccessToken] = useState<string | null>(
    () => localStorage.getItem(ACCESS_TOKEN_KEY)
  );

  const [refreshToken, setRefreshToken] = useState<string | null>(
    () => localStorage.getItem(REFRESH_TOKEN_KEY)
  );

  const [user, setUser] = useState<User | null>(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);

    if (!token) {
      return null;
    }

    return getUserFromToken(token);
  });

  const [loading, setLoading] = useState(true);

  const isAuthenticated =
    accessToken !== null && refreshToken !== null;

  async function fetchCurrentUser(
  token: string
  ): Promise<User> {
    const response = await fetch(
      `${API_BASE_URL}/auth/me`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch user");
    }

    return await response.json();
  }

  /*
   * Store both tokens everywhere we need them.
   *
   * Important:
   * refresh token rotation means the refresh token
   * returned by /refresh replaces the previous one.
   */
  function saveTokens(response: AuthResponse) {
    localStorage.setItem(
      ACCESS_TOKEN_KEY,
      response.accessToken
    );

    localStorage.setItem(
      REFRESH_TOKEN_KEY,
      response.refreshToken
    );

    setAccessToken(response.accessToken);
    setRefreshToken(response.refreshToken);
  }

  function clearAuth() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);

    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
  }

  /*
   * Login
   */
  async function login(
    username: string,
    password: string
  ): Promise<void> {
    const response = await fetch(
      `${API_BASE_URL}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Invalid username or password");
    }

    const data: AuthResponse = await response.json();

    saveTokens(data);

    const currentUser = await fetchCurrentUser(
      data.accessToken
    );

    setUser(currentUser);
  }

 /*
   * Registration will simply create user and calls login().
   *
   * Backend returns:
   * {
   *   userData,
   * }
*/
  async function register(
  username: string,
  password: string
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/auth/register`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
      }),
    }
  );

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data?.error ?? "Some error occured");
  }

  await login(username, password);
}

  /*
   * Refresh access token.
   *
   * Backend returns:
   *
   * {
   *   accessToken,
   *   refreshToken
   * }
   *
   * The new refresh token replaces the old one.
   */
  async function refresh(): Promise<boolean> {
  const currentRefreshToken =
    localStorage.getItem(REFRESH_TOKEN_KEY);

  console.log("REFRESH CALLED");
  console.log("refresh token exists:", !!currentRefreshToken);
  console.log("refresh URL:", `${API_BASE_URL}/auth/refresh`);

  if (!currentRefreshToken) {
    console.log("NO REFRESH TOKEN");
    return false;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/auth/refresh`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refreshToken: currentRefreshToken,
        }),
      }
    );

    console.log("REFRESH STATUS:", response.status);

    if (!response.ok) {
      console.log("REFRESH FAILED");
      clearAuth();
      return false;
    }

    const data: AuthResponse = await response.json();

    console.log("REFRESH SUCCESS");

    saveTokens(data);

    return true;
  } catch (error) {
    console.log("REFRESH ERROR:", error);
    clearAuth();
    return false;
  }
}

  /*
   * Initial authentication restoration.
   *
   * When the browser is refreshed, React state disappears,
   * but localStorage survives.
   *
   * We restore the tokens from localStorage.
   */
  useEffect(() => {
    async function restoreAuthentication() {
  const storedAccessToken =
    localStorage.getItem(ACCESS_TOKEN_KEY);

  const storedRefreshToken =
    localStorage.getItem(REFRESH_TOKEN_KEY);

  console.log("RESTORE:");
  console.log("access token exists:", !!storedAccessToken);
  console.log("refresh token exists:", !!storedRefreshToken);
  console.log("API URL:", API_BASE_URL);

  if (!storedAccessToken || !storedRefreshToken) {
    console.log("NO TOKENS");
    setLoading(false);
    return;
  }

  const expiry = getTokenExpiry(storedAccessToken);

  console.log("TOKEN EXPIRY:", expiry);
  console.log("NOW:", Date.now());

  if (expiry) {
    if (expiry > Date.now()) {
      try {
        console.log("ACCESS TOKEN STILL VALID");

        setAccessToken(storedAccessToken);
        setRefreshToken(storedRefreshToken);

        const currentUser = await fetchCurrentUser(
          storedAccessToken
        );

        console.log("AUTH/ME SUCCESS:", currentUser);

        setUser(currentUser);
      } catch (error) {
        console.log("AUTH/ME FAILED:", error);
        console.log("TRYING REFRESH TOKEN");

        await refresh();
      }

      setLoading(false);
      return;
    }
  }

  console.log("ACCESS TOKEN EXPIRED");
  console.log("TRYING REFRESH TOKEN");

  await refresh();

  setLoading(false);
}

    restoreAuthentication();
  }, []);

  /*
   * Automatic access-token refresh.
   *
   * We don't wait for the token to expire.
   *
   * We schedule the refresh 1 minute before expiry.
   */
  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const expiry = getTokenExpiry(accessToken);

    if (!expiry) {
      return;
    }

    const REFRESH_BUFFER = 60 * 1000;

    const delay = Math.max(
      expiry - Date.now() - REFRESH_BUFFER,
      0
    );

    const timer = window.setTimeout(() => {
      refresh();
    }, delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [accessToken]);

  /*
   * Logout clears ref token and cookies
   */
async function logout() {
    const currentRefreshToken =
        localStorage.getItem(REFRESH_TOKEN_KEY);

    try {
        if (currentRefreshToken) {
            await fetch(`${API_BASE_URL}/auth/logout`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    refreshToken: currentRefreshToken,
                }),
            });
        }
    } finally {
        clearAuth();
    }
}

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider"
    );
  }

  return context;
}