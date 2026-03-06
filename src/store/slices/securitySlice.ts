import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminSecurityLogs } from "@/app/actions/data";
import type { FsSecurityLog } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface SecurityState {
  items: FsSecurityLog[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: SecurityState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchSecurityLogs = createAsyncThunk(
  "security/fetch",
  async () => getAdminSecurityLogs(),
  {
    condition: (_, { getState }) => {
      const { security } = getState() as RootState;
      if (security.loaded || security.loading) return false;
    },
  }
);

const securitySlice = createSlice({
  name: "security",
  initialState,
  reducers: {
    invalidateSecurity(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSecurityLogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSecurityLogs.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchSecurityLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch security logs";
      });
  },
});

export const { invalidateSecurity } = securitySlice.actions;
export default securitySlice.reducer;
