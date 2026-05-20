import axios from "axios";

export const DEEZER_BASE_URL = "https://api.deezer.com";

export const axiosClient = axios.create({
  baseURL: DEEZER_BASE_URL,
  timeout: 10000,
});
