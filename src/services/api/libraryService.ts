import { PlaylistSummary, Track } from "../../types";
import { LocalStorageService } from "../local/localStorageService";

export const LibraryService = {
  fetchLikedSongs: async (): Promise<Track[]> => {
    return await LocalStorageService.likedSongs.fetch();
  },

  toggleLike: async (track: Track): Promise<boolean> => {
    return await LocalStorageService.likedSongs.toggleLike(track);
  },

  isLiked: async (trackId: string): Promise<boolean> => {
    return await LocalStorageService.likedSongs.isLiked(trackId);
  },

  fetchPlaylists: async (): Promise<PlaylistSummary[]> => {
    return await LocalStorageService.playlists.fetch();
  },

  fetchPlaylistDetail: async (
    playlistId: string,
  ): Promise<PlaylistSummary & { tracks: Track[] }> => {
    return await LocalStorageService.playlists.fetchDetail(playlistId);
  },

  createPlaylist: async (
    name: string,
    description?: string,
  ): Promise<PlaylistSummary> => {
    return await LocalStorageService.playlists.create(name, description);
  },

  deletePlaylist: async (playlistId: string): Promise<void> => {
    return await LocalStorageService.playlists.delete(playlistId);
  },

  addTrackToPlaylist: async (playlistId: string, track: Track): Promise<void> => {
    return await LocalStorageService.playlists.addTrack(playlistId, track);
  },

  removeTrackFromPlaylist: async (playlistId: string, trackId: string): Promise<void> => {
    return await LocalStorageService.playlists.removeTrack(playlistId, trackId);
  },

  logPlay: async (track: Track): Promise<void> => {
    return await LocalStorageService.history.logPlay(track);
  },

  fetchHistory: async (): Promise<Track[]> => {
    return await LocalStorageService.history.fetch();
  },
};
