import { configureStore, type Reducer, type UnknownAction } from "@reduxjs/toolkit";
import { baseApi } from "@/store/api/baseApi";

type ApiState = ReturnType<typeof baseApi.reducer>;
interface AppState {
  [baseApi.reducerPath]: ApiState;
}

const rootReducer: Reducer<AppState, UnknownAction> = (state, action) => ({
  [baseApi.reducerPath]: baseApi.reducer(state?.[baseApi.reducerPath], action),
});

export function makeStore() {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
