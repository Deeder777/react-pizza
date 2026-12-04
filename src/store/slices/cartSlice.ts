import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { CartItem } from '../../types/cart';

type CartState = {
  items: CartItem[];
};

const initialState: CartState = {
  items: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItems(state, action: PayloadAction<CartItem>) {
      const existing = state.items.find((item) => item.id === action.payload.id);
      if (existing) {
        existing.count += 1;
      } else {
        state.items.push(action.payload);
      }
    },
    removeItem(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    decrementItem(state, action: PayloadAction<string>) {
      const existing = state.items.find((item) => item.id === action.payload);
      if (!existing) return;

      if (existing.count > 1) {
        existing.count -= 1;
      } else {
        state.items = state.items.filter((item) => item.id !== action.payload);
      }
    },
    incrementItem(state, action: PayloadAction<string>) {
      const existing = state.items.find((item) => item.id === action.payload);
      // The API accepts at most 50 of one pizza per order.
      if (!existing || existing.count >= 50) return;
      existing.count += 1;
    },
    clearItems(state) {
      state.items = [];
    },
  },
});

export const { addItems, removeItem, decrementItem, incrementItem, clearItems } = cartSlice.actions;
export default cartSlice.reducer;
