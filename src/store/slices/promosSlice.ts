import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminPromos } from "@/app/actions/data";
import type { FsPromo } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface PromosState {
  items: FsPromo[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: PromosState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchPromos = createAsyncThunk(
  "promos/fetch",
  async () => getAdminPromos(),
  {
    condition: (_, { getState }) => {
      const { promos } = getState() as RootState;
      if (promos.loaded || promos.loading) return false;
    },
  }
);

const promosSlice = createSlice({
  name: "promos",
  initialState,
  reducers: {
    invalidatePromos(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPromos.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPromos.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchPromos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch promos";
      });
  },
});

export const { invalidatePromos } = promosSlice.actions;
export default promosSlice.reducer;
