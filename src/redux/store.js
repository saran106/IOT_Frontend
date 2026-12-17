
import { configureStore, combineReducers } from "@reduxjs/toolkit";

import {
  persistReducer,
  persistStore,
} from "redux-persist";

import authReducer from "./authSlice";

// Session Storage Adapter
const storageSession = {
  getItem: (key) => {
    return Promise.resolve(sessionStorage.getItem(key));
  },

  setItem: (key, value) => {
    sessionStorage.setItem(key, value);
    return Promise.resolve(value);
  },

  removeItem: (key) => {
    sessionStorage.removeItem(key);
    return Promise.resolve();
  },
};

// Combine Reducers
const rootReducer = combineReducers({
  auth: authReducer,
});

// Persist Configuration
const persistConfig = {
  key: "root",
  storage: storageSession,
};

const persistedReducer = persistReducer(
  persistConfig,
  rootReducer
);

// Configure Store
export const store = configureStore({
  reducer: persistedReducer,

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

// Persistor
export const persistor = persistStore(store);
