import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminComplaints, getAdminIssues, getAdminRiderComplaints } from "@/app/actions/data";
import type { FsComplaint, FsIssue, FsRiderComplaint } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface SupportState {
  complaints: FsComplaint[];
  issues: FsIssue[];
  riderComplaints: FsRiderComplaint[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: SupportState = {
  complaints: [],
  issues: [],
  riderComplaints: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchSupport = createAsyncThunk(
  "support/fetch",
  async () => {
    const [complaints, issues, riderComplaints] = await Promise.all([
      getAdminComplaints(),
      getAdminIssues(),
      getAdminRiderComplaints(),
    ]);
    return { complaints, issues, riderComplaints };
  },
  {
    condition: (_, { getState }) => {
      const { support } = getState() as RootState;
      if (support.loaded || support.loading) return false;
    },
  }
);

const supportSlice = createSlice({
  name: "support",
  initialState,
  reducers: {
    invalidateSupport(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSupport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSupport.fulfilled, (state, action) => {
        state.complaints = action.payload.complaints;
        state.issues = action.payload.issues;
        state.riderComplaints = action.payload.riderComplaints;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchSupport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch support data";
      });
  },
});

export const { invalidateSupport } = supportSlice.actions;
export default supportSlice.reducer;
