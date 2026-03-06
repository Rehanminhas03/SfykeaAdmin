/** Firestore document types — matching the actual database schema from the SFYKEA app */

export interface FsBooking {
  id: string;
  date?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  carNo?: string;
  carModel?: string;
  carType?: string;
  area?: string;
  completeAddress?: string;
  washType?: string;
  packageType?: string;
  total?: string;
  carWashPrice?: string;
  status?: string;
  bookingStatus?: string;
  statusAlpha?: string;
  statusBeta?: string;
  statusQue?: string;
  model?: string;
  riderId?: string;
  name?: string;
  email?: string;
  riderBoy?: { email?: string; name?: string; phone?: string; [key: string]: unknown };
  cashStatus?: string;
  rating?: string;
  feedback?: string;
  timeStamp?: string;
  userId?: string;
  onTheWayTime?: string;
  arrivedTime?: string;
  washStartedTime?: string;
  washTime?: string;
  cancelTime?: string;
  cancelledBy?: string;
  chosenTime?: string;
  waxAdded?: string;
  wallet?: string;
  transfer?: string;
  previousRider?: string;
  bookingId?: string;
  [key: string]: unknown;
}

export interface FsUser {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  wallet?: string;
  userId?: string;
  userRegTime?: string;
  new?: string;
  [key: string]: unknown;
}

export interface FsRider {
  id: string;
  email?: string;
  riderName?: string;
  mobile?: string;
  status?: string;
  uid?: string;
  imageUrl?: string;
  password?: string;
  washStarted?: string;
  collectionAmount?: string;
  assignedAreas?: string[];
  town?: string;
  city?: string;
  address?: string;
  [key: string]: unknown;
}

export interface FsCar {
  id: string;
  no?: string;
  model?: string;
  type?: string;
  userId?: string;
  docId?: string;
  [key: string]: unknown;
}

export interface DbStats {
  totalBookings: number;
  totalUsers: number;
  totalRiders: number;
  totalCars: number;
}
