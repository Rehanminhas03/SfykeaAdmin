import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import { getAdminRiders } from "@/app/actions/data";
import type { SharedPartnerRider } from "@/types/shared";
import type { FsRider } from "@/types";
import type { RootState } from "../index";

type RiderWithPartner = SharedPartnerRider & { partnerName: string };

interface RidersState {
  riders: RiderWithPartner[];
  rawRiders: FsRider[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: RidersState = {
  riders: [],
  rawRiders: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchRiders = createAsyncThunk(
  "riders/fetch",
  async () => getAdminRiders(),
  {
    condition: (_, { getState }) => {
      const { riders } = getState() as RootState;
      if (riders.loaded || riders.loading) return false;
    },
  }
);

const ridersSlice = createSlice({
  name: "riders",
  initialState,
  reducers: {
    setRiders(state, action: PayloadAction<RiderWithPartner[]>) {
      state.riders = action.payload;
      state.loading = false;
    },
    upsertRider(state, action: PayloadAction<RiderWithPartner>) {
      const idx = state.riders.findIndex((r) => r.id === action.payload.id);
      if (idx !== -1) {
        state.riders[idx] = action.payload;
      } else {
        state.riders.unshift(action.payload);
      }
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    invalidateRiders(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRiders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRiders.fulfilled, (state, action) => {
        state.rawRiders = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchRiders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch riders";
      });
  },
});

export const { setRiders, upsertRider, setLoading, invalidateRiders } = ridersSlice.actions;
export default ridersSlice.reducer;
