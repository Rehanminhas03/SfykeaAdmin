import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminPackages } from "@/app/actions/data";
import type { FsPackage } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface PackagesState {
  items: FsPackage[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: PackagesState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchPackages = createAsyncThunk(
  "packages/fetch",
  async () => getAdminPackages(),
  {
    condition: (_, { getState }) => {
      const { packages } = getState() as RootState;
      if (packages.loaded || packages.loading) return false;
    },
  }
);

const packagesSlice = createSlice({
  name: "packages",
  initialState,
  reducers: {
    invalidatePackages(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPackages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPackages.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchPackages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch packages";
      });
  },
});

export const { invalidatePackages } = packagesSlice.actions;
export default packagesSlice.reducer;
