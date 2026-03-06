import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminBookings } from "@/app/actions/data";
import type { FsBooking } from "@/types";
import type { RootState } from "../index";

interface BookingsState {
  items: FsBooking[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: BookingsState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchBookings = createAsyncThunk(
  "bookings/fetch",
  async () => getAdminBookings(),
  {
    condition: (_, { getState }) => {
      const { bookings } = getState() as RootState;
      if (bookings.loaded || bookings.loading) return false;
    },
  }
);

const bookingsSlice = createSlice({
  name: "bookings",
  initialState,
  reducers: {
    invalidateBookings(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBookings.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch bookings";
      });
  },
});

export const { invalidateBookings } = bookingsSlice.actions;
export default bookingsSlice.reducer;
