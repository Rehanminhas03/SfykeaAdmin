import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminWashPrices } from "@/app/actions/data";
import type { FsWashPrice } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface WashPricesState {
  items: Array<{ category: string; items: FsWashPrice[] }>;
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: WashPricesState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchWashPrices = createAsyncThunk(
  "washPrices/fetch",
  async () => getAdminWashPrices(),
  {
    condition: (_, { getState }) => {
      const { washPrices } = getState() as RootState;
      if (washPrices.loaded || washPrices.loading) return false;
    },
  }
);

const washPricesSlice = createSlice({
  name: "washPrices",
  initialState,
  reducers: {
    invalidateWashPrices(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWashPrices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWashPrices.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchWashPrices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch wash prices";
      });
  },
});

export const { invalidateWashPrices } = washPricesSlice.actions;
export default washPricesSlice.reducer;
