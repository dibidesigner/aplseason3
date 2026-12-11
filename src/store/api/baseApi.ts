import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: typeof window === "undefined" ? "http://localhost/api" : "/api", credentials: "same-origin" }),
  tagTypes: ["Tournaments", "Teams", "Players"],
  endpoints: () => ({}),
});
