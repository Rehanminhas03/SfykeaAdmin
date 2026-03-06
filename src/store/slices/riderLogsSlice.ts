import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminRiderLogs } from "@/app/actions/data";
import type { FsRiderLog } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface RiderLogsState {
  items: FsRiderLog[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: RiderLogsState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchRiderLogs = createAsyncThunk(
  "riderLogs/fetch",
  async () => getAdminRiderLogs(),
  {
    condition: (_, { getState }) => {
      const { riderLogs } = getState() as RootState;
      if (riderLogs.loaded || riderLogs.loading) return false;
    },
  }
);

const riderLogsSlice = createSlice({
  name: "riderLogs",
  initialState,
  reducers: {
    invalidateRiderLogs(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRiderLogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRiderLogs.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchRiderLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch rider logs";
      });
  },
});

export const { invalidateRiderLogs } = riderLogsSlice.actions;
export default riderLogsSlice.reducer;
