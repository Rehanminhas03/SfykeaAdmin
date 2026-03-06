import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type NotificationType =
  | "partner-created"
  | "partner-approved"
  | "partner-rejected"
  | "rider-created"
  | "rider-approved"
  | "rider-rejected"
  | "booking-created"
  | "booking-status-changed"
  | "complaint-created"
  | "issue-created"
  | "rider-complaint-created"
  | "leave-requested"
  | "customer-registered";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  entityId?: string;
}

interface NotificationsState {
  items: AppNotification[];
}

const initialState: NotificationsState = { items: [] };

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    addNotification(state, action: PayloadAction<AppNotification>) {
      // Prepend so newest is first; cap at 50
      state.items.unshift(action.payload);
      if (state.items.length > 50) state.items.length = 50;
    },
    markRead(state, action: PayloadAction<string>) {
      const n = state.items.find((i) => i.id === action.payload);
      if (n) n.read = true;
    },
    markAllRead(state) {
      state.items.forEach((i) => { i.read = true; });
    },
    clearAll(state) {
      state.items = [];
    },
  },
});

export const { addNotification, markRead, markAllRead, clearAll } = notificationsSlice.actions;
export default notificationsSlice.reducer;
