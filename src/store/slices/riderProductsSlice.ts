import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminRiderProducts } from "@/app/actions/data";
import type { FsRiderProduct } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface RiderProductsState {
  items: FsRiderProduct[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: RiderProductsState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchRiderProducts = createAsyncThunk(
  "riderProducts/fetch",
  async () => getAdminRiderProducts(),
  {
    condition: (_, { getState }) => {
      const { riderProducts } = getState() as RootState;
      if (riderProducts.loaded || riderProducts.loading) return false;
    },
  }
);

const riderProductsSlice = createSlice({
  name: "riderProducts",
  initialState,
  reducers: {
    invalidateRiderProducts(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRiderProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRiderProducts.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchRiderProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch rider products";
      });
  },
});

export const { invalidateRiderProducts } = riderProductsSlice.actions;
export default riderProductsSlice.reducer;
