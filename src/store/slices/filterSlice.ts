import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SortProperty } from '../../api/pizzas';

// The menu filters live in Redux so they survive going to the cart and back.
type FilterState = {
  categoryId: number | null; // null = all categories
  sort: SortProperty;
  search: string;
};

const initialState: FilterState = {
  categoryId: null,
  sort: 'rating',
  search: '',
};

const filterSlice = createSlice({
  name: 'filter',
  initialState,
  reducers: {
    setCategory(state, action: PayloadAction<number | null>) {
      state.categoryId = action.payload;
    },
    setSort(state, action: PayloadAction<SortProperty>) {
      state.sort = action.payload;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
  },
});

export const { setCategory, setSort, setSearch } = filterSlice.actions;
export default filterSlice.reducer;
