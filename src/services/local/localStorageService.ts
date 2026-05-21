import AsyncStorage from "@react-native-async-storage/async-storage";
import { PlaylistSummary, Track } from "../../types";

const LIKED_SONGS_KEY = "@liked_songs";
const PLAYLISTS_KEY = "@playlists";
const HISTORY_KEY = "@play_history";
const USER_PROFILE_KEY = "@user_profile";
const RECENT_SEARCHES_KEY = "@recent_searches";

export interface LocalUserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: number;
}

export const LocalStorageService = {
  likedSongs: {
    fetch: async (): Promise<Track[]> => {
      try {
        const stored = await AsyncStorage.getItem(LIKED_SONGS_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        console.warn("Failed to fetch liked songs:", e);
        return [];
      }
    },

    toggleLike: async (track: Track): Promise<boolean> => {
      try {
        const liked = await LocalStorageService.likedSongs.fetch();
        const isAlreadyLiked = liked.some((t) => t.id === track.id);

        let updated: Track[];
        if (isAlreadyLiked) {
          updated = liked.filter((t) => t.id !== track.id);
        } else {
          updated = [...liked, track];
        }

        await AsyncStorage.setItem(LIKED_SONGS_KEY, JSON.stringify(updated));
        return !isAlreadyLiked;
      } catch (e) {
        console.warn("Failed to toggle like:", e);
        throw e;
      }
    },

    isLiked: async (trackId: string): Promise<boolean> => {
      try {
        const liked = await LocalStorageService.likedSongs.fetch();
        return liked.some((t) => t.id === trackId);
      } catch (e) {
        return false;
      }
    },
  },

  playlists: {
    fetch: async (): Promise<PlaylistSummary[]> => {
      try {
        const stored = await AsyncStorage.getItem(PLAYLISTS_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        console.warn("Failed to fetch playlists:", e);
        return [];
      }
    },

    fetchDetail: async (playlistId: string): Promise<PlaylistSummary & { tracks: Track[] }> => {
      try {
        const playlists = await LocalStorageService.playlists.fetch();
        const playlist = playlists.find((p) => p.id === playlistId);
        if (!playlist) throw new Error("Playlist not found");
        return playlist as PlaylistSummary & { tracks: Track[] };
      } catch (e) {
        console.warn("Failed to fetch playlist detail:", e);
        throw e;
      }
    },

    create: async (name: string, description?: string): Promise<PlaylistSummary> => {
      try {
        const playlists = await LocalStorageService.playlists.fetch();
        const newPlaylist: PlaylistSummary & { tracks: Track[] } = {
          id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name,
          description: description || null,
          track_count: 0,
          tracks: [],
        };

        const updated = [...playlists, newPlaylist];
        await AsyncStorage.setItem(PLAYLISTS_KEY, JSON.stringify(updated));
        return newPlaylist;
      } catch (e) {
        console.warn("Failed to create playlist:", e);
        throw e;
      }
    },

    delete: async (playlistId: string): Promise<void> => {
      try {
        const playlists = await LocalStorageService.playlists.fetch();
        const updated = playlists.filter((p) => p.id !== playlistId);
        await AsyncStorage.setItem(PLAYLISTS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to delete playlist:", e);
        throw e;
      }
    },

    addTrack: async (playlistId: string, track: Track): Promise<void> => {
      try {
        const playlists = await LocalStorageService.playlists.fetch();
        const updated = playlists.map((p) => {
          if (p.id === playlistId) {
            const tracks = (p as any).tracks || [];
            const alreadyExists = tracks.some((t: Track) => t.id === track.id);
            if (alreadyExists) return p;
            return {
              ...p,
              tracks: [...tracks, track],
              track_count: tracks.length + 1,
            };
          }
          return p;
        });

        await AsyncStorage.setItem(PLAYLISTS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to add track to playlist:", e);
        throw e;
      }
    },

    removeTrack: async (playlistId: string, trackId: string): Promise<void> => {
      try {
        const playlists = await LocalStorageService.playlists.fetch();
        const updated = playlists.map((p) => {
          if (p.id === playlistId) {
            const tracks = (p as any).tracks || [];
            return {
              ...p,
              tracks: tracks.filter((t: Track) => t.id !== trackId),
              track_count: Math.max(0, tracks.length - 1),
            };
          }
          return p;
        });

        await AsyncStorage.setItem(PLAYLISTS_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to remove track from playlist:", e);
        throw e;
      }
    },
  },

  history: {
    fetch: async (): Promise<Track[]> => {
      try {
        const stored = await AsyncStorage.getItem(HISTORY_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        console.warn("Failed to fetch history:", e);
        return [];
      }
    },

    logPlay: async (track: Track): Promise<void> => {
      try {
        const history = await LocalStorageService.history.fetch();
        const updated = [
          { ...track, lastPlayedAt: Date.now() },
          ...history.filter((t) => t.id !== track.id),
        ].slice(0, 100);

        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to log play:", e);
      }
    },
  },

  userProfile: {
    save: async (profile: LocalUserProfile): Promise<void> => {
      try {
        await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
      } catch (e) {
        console.warn("Failed to save user profile:", e);
        throw e;
      }
    },

    fetch: async (): Promise<LocalUserProfile | null> => {
      try {
        const stored = await AsyncStorage.getItem(USER_PROFILE_KEY);
        return stored ? JSON.parse(stored) : null;
      } catch (e) {
        console.warn("Failed to fetch user profile:", e);
        return null;
      }
    },

    clear: async (): Promise<void> => {
      try {
        await AsyncStorage.removeItem(USER_PROFILE_KEY);
      } catch (e) {
        console.warn("Failed to clear user profile:", e);
      }
    },
  },

  recentSearches: {
    fetch: async (): Promise<Track[]> => {
      try {
        const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        console.warn("Failed to fetch recent searches:", e);
        return [];
      }
    },

    save: async (searches: Track[]): Promise<void> => {
      try {
        await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
      } catch (e) {
        console.warn("Failed to save recent searches:", e);
      }
    },

    add: async (track: Track): Promise<Track[]> => {
      try {
        const searches = await LocalStorageService.recentSearches.fetch();
        const filtered = searches.filter((t) => t.id !== track.id);
        const updated = [track, ...filtered].slice(0, 5);
        await LocalStorageService.recentSearches.save(updated);
        return updated;
      } catch (e) {
        console.warn("Failed to add recent search:", e);
        return [];
      }
    },

    clear: async (): Promise<void> => {
      try {
        await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
      } catch (e) {
        console.warn("Failed to clear recent searches:", e);
      }
    },
  },
};
