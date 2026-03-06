import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminAppData } from "@/app/actions/data";
import type { FsAppDataDoc } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface AppDataState {
  items: FsAppDataDoc[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: AppDataState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchAppData = createAsyncThunk(
  "appData/fetch",
  async () => getAdminAppData(),
  {
    condition: (_, { getState }) => {
      const { appData } = getState() as RootState;
      if (appData.loaded || appData.loading) return false;
    },
  }
);

const appDataSlice = createSlice({
  name: "appData",
  initialState,
  reducers: {
    invalidateAppData(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAppData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAppData.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchAppData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch app data";
      });
  },
});

export const { invalidateAppData } = appDataSlice.actions;
export default appDataSlice.reducer;
