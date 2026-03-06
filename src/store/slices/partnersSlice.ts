import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import { getAdminPartners, getAdminPartnerRiders } from "@/app/actions/data";
import type { Partner } from "@/types/partner";
import type { FsPartner, FsPartnerRider } from "@/lib/firestoreDb";
import type { RootState } from "../index";

interface PartnersState {
  partners: Partner[];
  rawPartners: FsPartner[];
  partnerRiders: FsPartnerRider[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: PartnersState = {
  partners: [],
  rawPartners: [],
  partnerRiders: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchPartners = createAsyncThunk(
  "partners/fetch",
  async () => {
    const [partners, partnerRiders] = await Promise.all([
      getAdminPartners(),
      getAdminPartnerRiders(),
    ]);
    return { partners, partnerRiders };
  },
  {
    condition: (_, { getState }) => {
      const { partners } = getState() as RootState;
      if (partners.loaded || partners.loading) return false;
    },
  }
);

const partnersSlice = createSlice({
  name: "partners",
  initialState,
  reducers: {
    setPartners(state, action: PayloadAction<Partner[]>) {
      state.partners = action.payload;
      state.loading = false;
    },
    upsertPartner(state, action: PayloadAction<Partner>) {
      const idx = state.partners.findIndex((p) => p.id === action.payload.id);
      if (idx !== -1) {
        state.partners[idx] = action.payload;
      } else {
        state.partners.unshift(action.payload);
      }
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    invalidatePartners(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPartners.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPartners.fulfilled, (state, action) => {
        state.rawPartners = action.payload.partners;
        state.partnerRiders = action.payload.partnerRiders;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchPartners.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch partners";
      });
  },
});

export const { setPartners, upsertPartner, setLoading, invalidatePartners } = partnersSlice.actions;
export default partnersSlice.reducer;
