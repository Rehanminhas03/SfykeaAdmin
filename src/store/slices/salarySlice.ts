import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminRiderTransactions } from "@/app/actions/data";
import type { FsRiderTransaction } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface SalaryState {
  items: FsRiderTransaction[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: SalaryState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchSalary = createAsyncThunk(
  "salary/fetch",
  async () => getAdminRiderTransactions(),
  {
    condition: (_, { getState }) => {
      const { salary } = getState() as RootState;
      if (salary.loaded || salary.loading) return false;
    },
  }
);

const salarySlice = createSlice({
  name: "salary",
  initialState,
  reducers: {
    invalidateSalary(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSalary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSalary.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchSalary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch salary data";
      });
  },
});

export const { invalidateSalary } = salarySlice.actions;
export default salarySlice.reducer;
