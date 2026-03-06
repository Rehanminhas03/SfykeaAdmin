import { configureStore } from "@reduxjs/toolkit";
import notificationsReducer from "./slices/notificationsSlice";
import partnersReducer from "./slices/partnersSlice";
import ridersReducer from "./slices/ridersSlice";
import bookingsReducer from "./slices/bookingsSlice";
import usersReducer from "./slices/usersSlice";
import promosReducer from "./slices/promosSlice";
import packagesReducer from "./slices/packagesSlice";
import bannersReducer from "./slices/bannersSlice";
import leavesReducer from "./slices/leavesSlice";
import riderLogsReducer from "./slices/riderLogsSlice";
import riderProductsReducer from "./slices/riderProductsSlice";
import salaryReducer from "./slices/salarySlice";
import securityReducer from "./slices/securitySlice";
import appDataReducer from "./slices/appDataSlice";
import supportReducer from "./slices/supportSlice";
import washPricesReducer from "./slices/washPricesSlice";

export const store = configureStore({
  reducer: {
    notifications: notificationsReducer,
    partners: partnersReducer,
    riders: ridersReducer,
    bookings: bookingsReducer,
    users: usersReducer,
    promos: promosReducer,
    packages: packagesReducer,
    banners: bannersReducer,
    leaves: leavesReducer,
    riderLogs: riderLogsReducer,
    riderProducts: riderProductsReducer,
    salary: salaryReducer,
    security: securityReducer,
    appData: appDataReducer,
    support: supportReducer,
    washPrices: washPricesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
