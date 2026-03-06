import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminLeaves } from "@/app/actions/data";
import type { FsLeave } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface LeavesState {
  items: FsLeave[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: LeavesState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchLeaves = createAsyncThunk(
  "leaves/fetch",
  async () => getAdminLeaves(),
  {
    condition: (_, { getState }) => {
      const { leaves } = getState() as RootState;
      if (leaves.loaded || leaves.loading) return false;
    },
  }
);

const leavesSlice = createSlice({
  name: "leaves",
  initialState,
  reducers: {
    invalidateLeaves(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaves.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeaves.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchLeaves.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch leaves";
      });
  },
});

export const { invalidateLeaves } = leavesSlice.actions;
export default leavesSlice.reducer;
