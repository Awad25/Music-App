import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { AuthService } from "../../../services/api/authService";
import { clearAuthTokens, setLoggedIn, isLoggedIn } from "../../../services/auth/session";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface LocalUser {
  id: string;
  name: string;
  email: string;
  createdAt: number;
}

export const fetchProfile = createAsyncThunk<
  LocalUser,
  void,
  { rejectValue: string }
>(
  "auth/fetchProfile",
  async (_, { rejectWithValue }) => {
    try {
      const userData = await AuthService.me();
      return userData;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch profile");
    }
  },
);

export const logoutAction = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>("auth/logout", async (_, { rejectWithValue }) => {
  try {
    await AuthService.logout();
    await clearAuthTokens();
    await setLoggedIn(false);
  } catch (error: any) {
    return rejectWithValue(error.message || "Failed to logout");
  }
});

interface AuthState {
  currentUser: LocalUser | null;
  loading: boolean;
  failed: string | null;
  isLoggedIn: boolean;
  isGuestMode: boolean;
  isFirstLaunch: boolean | null;
}

const initialState: AuthState = {
  currentUser: null,
  loading: false,
  failed: null,
  isLoggedIn: false,
  isGuestMode: false,
  isFirstLaunch: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.failed = null;
    },

    loginFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.failed = action.payload;
    },
    logoutCompleted: (state) => {
      state.isLoggedIn = false;
      state.isGuestMode = false;
      state.currentUser = null;
      state.loading = false;
      AsyncStorage.removeItem("current_user").catch((e) =>
        console.warn("Failed to clear persisted user:", e),
      );
    },
    setGuestMode: (state, action: PayloadAction<boolean>) => {
      state.isGuestMode = action.payload;
    },
    setFirstLaunch: (state, action: PayloadAction<boolean>) => {
      state.isFirstLaunch = action.payload;
    },
    hydrateUser: (state, action: PayloadAction<LocalUser>) => {
      state.currentUser = action.payload;
      state.isLoggedIn = true;
      state.isGuestMode = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.isLoggedIn = true;
        state.currentUser = action.payload;
        AsyncStorage.setItem("current_user", JSON.stringify(action.payload)).catch(
          (e) => console.warn("Failed to persist user:", e),
        );
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.loading = false;
        state.failed = action.payload as string;
      })
      .addCase(logoutAction.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutAction.fulfilled, (state) => {
        state.isLoggedIn = false;
        state.isGuestMode = false;
        state.currentUser = null;
        state.loading = false;
        AsyncStorage.removeItem("current_user").catch((e) =>
          console.warn("Failed to clear persisted user:", e),
        );
      })
      .addCase(logoutAction.rejected, (state, action) => {
        state.loading = false;
        state.failed = action.payload as string;
      });
  },
});

export const {
  loginStart,
  loginFailure,
  logoutCompleted,
  setGuestMode,
  setFirstLaunch,
  hydrateUser,
} = authSlice.actions;
export const selectAuthLoading = (state: any) => state.auth.loading;
export default authSlice.reducer;
