import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminBanners } from "@/app/actions/data";
import type { FsBanner } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface BannersState {
  items: FsBanner[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: BannersState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchBanners = createAsyncThunk(
  "banners/fetch",
  async () => getAdminBanners(),
  {
    condition: (_, { getState }) => {
      const { banners } = getState() as RootState;
      if (banners.loaded || banners.loading) return false;
    },
  }
);

const bannersSlice = createSlice({
  name: "banners",
  initialState,
  reducers: {
    invalidateBanners(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBanners.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBanners.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchBanners.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch banners";
      });
  },
});

export const { invalidateBanners } = bannersSlice.actions;
export default bannersSlice.reducer;
