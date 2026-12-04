import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import cartReducer from './slices/cartSlice';
import filterReducer from './slices/filterSlice';

// The cart and the login are kept in localStorage, so a page refresh does
// not empty the cart or log the user out.
const STORAGE_KEY = 'react-pizza';

function loadSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved) return undefined;
    return {
      auth: { user: saved.auth?.user ?? null, token: saved.auth?.token ?? null },
      cart: { items: Array.isArray(saved.cart?.items) ? saved.cart.items : [] },
    };
  } catch {
    return undefined; // corrupted storage: start fresh
  }
}

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    filter: filterReducer,
  },
  preloadedState: loadSavedState(),
});

store.subscribe(() => {
  const { auth, cart } = store.getState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ auth, cart }));
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
