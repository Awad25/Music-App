import { axiosClient } from "./axiosClient";
import { Track } from "../../types";

export interface DeezerTrackRaw {
  id: number;
  readable: boolean;
  title: string;
  title_short: string;
  title_version?: string;
  link: string;
  duration: number;
  rank: number;
  explicit_lyrics: boolean;
  explicit_content_lyrics: number;
  explicit_content_cover: number;
  preview: string;
  md5_image: string;
  artist: {
    id: number;
    name: string;
    link: string;
    picture: string;
    picture_small: string;
    picture_medium: string;
    picture_big: string;
    picture_xl: string;
    tracklist: string;
    type: string;
  };
  album: {
    id: number;
    title: string;
    cover: string;
    cover_small: string;
    cover_medium: string;
    cover_big: string;
    cover_xl: string;
    md5_image: string;
    tracklist: string;
    type: string;
  };
  type: string;
}

export interface DeezerSearchResponse {
  data: DeezerTrackRaw[];
  total: number;
  next?: string;
}

const forceHttps = (url: string | null | undefined): string => {
  if (!url) return "";
  return url.replace(/^http:\/\//i, "https://");
};

export const mapDeezerTrackToModel = (track: DeezerTrackRaw): Track => {
  const imageUrl =
    track.album?.cover_big ||
    track.album?.cover_medium ||
    track.album?.cover_small ||
    track.album?.cover ||
    "";
  return {
    id: String(track.id),
    name: track.title,
    artist: track.artist?.name || "Unknown Artist",
    album: track.album?.title || "Unknown Album",
    image: forceHttps(imageUrl),
    duration: track.duration * 1000,
    uri: forceHttps(track.preview),
    previewUrl: forceHttps(track.preview),
  };
};

export const searchSongs = async (query: string, offset: number = 0): Promise<Track[]> => {
  const response = await axiosClient.get("/search", {
    params: { q: query, limit: 20, index: offset }
  });
  const data: DeezerSearchResponse = response.data;
  return data.data.map(mapDeezerTrackToModel);
};

export const getRecommendedSongs = async (): Promise<Track[]> => {
  const response = await axiosClient.get("/chart/0/tracks", {
    params: { limit: 20 }
  });
  const data: DeezerSearchResponse = response.data;
  return data.data.map(mapDeezerTrackToModel);
};
