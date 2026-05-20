import { LocalStorageService, LocalUserProfile } from "../local/localStorageService";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
  username?: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export const AuthService = {
  login: async (credentials: LoginCredentials) => {
    const { email, password } = credentials;
    
    if (!email || !password) {
      throw new Error("Email and password are required");
    }

    const profile: LocalUserProfile = {
      id: `user_${Date.now()}`,
      name: email.split("@")[0],
      email,
      createdAt: Date.now(),
    };

    await LocalStorageService.userProfile.save(profile);
    return profile;
  },

  register: async (userData: RegisterPayload) => {
    const { email, name } = userData;
    
    if (!email || !userData.password) {
      throw new Error("Email and password are required");
    }

    const profile: LocalUserProfile = {
      id: `user_${Date.now()}`,
      name: name || email.split("@")[0],
      email,
      createdAt: Date.now(),
    };

    await LocalStorageService.userProfile.save(profile);
    return profile;
  },

  me: async () => {
    const profile = await LocalStorageService.userProfile.fetch();
    if (!profile) {
      throw new Error("No user profile found");
    }
    return profile;
  },

  logout: async () => {
    await LocalStorageService.userProfile.clear();
  },
};
