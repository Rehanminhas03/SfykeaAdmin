import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminUsers } from "@/app/actions/data";
import type { FsUser } from "@/types";
import type { RootState } from "../index";

interface UsersState {
  items: FsUser[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initialState: UsersState = {
  items: [],
  loading: false,
  loaded: false,
  error: null,
};

export const fetchUsers = createAsyncThunk(
  "users/fetch",
  async () => getAdminUsers(),
  {
    condition: (_, { getState }) => {
      const { users } = getState() as RootState;
      if (users.loaded || users.loading) return false;
    },
  }
);

const usersSlice = createSlice({
  name: "users",
  initialState,
  reducers: {
    invalidateUsers(state) {
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.loaded = true;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch users";
      });
  },
});

export const { invalidateUsers } = usersSlice.actions;
export default usersSlice.reducer;
