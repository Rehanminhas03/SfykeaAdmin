"use server";

import {
  fetchBookings,
  fetchUsers,
  fetchRiders,
  fetchPartners,
  fetchPartnerRiders,
  fetchPromos,
  fetchPackages,
  fetchBanners,
  fetchLeaves,
  fetchRiderLogs,
  fetchRiderProducts,
  fetchRidersTransactions,
  fetchSecurityLogs,
  fetchAppDataCollection,
  fetchComplaints,
  fetchIssues,
  fetchRiderComplaints,
  fetchAllWashPrices,
  fetchAllAreas,
} from "@/lib/firestoreDb";
import { getCustomAreas } from "@/lib/db";

export async function getAdminBookings() {
  return fetchBookings();
}

export async function getAdminUsers() {
  return fetchUsers();
}

export async function getAdminRiders() {
  return fetchRiders();
}

export async function getAdminPartners() {
  return fetchPartners();
}

export async function getAdminPartnerRiders() {
  return fetchPartnerRiders();
}

export async function getAdminPromos() {
  return fetchPromos();
}

export async function getAdminPackages() {
  return fetchPackages();
}

export async function getAdminBanners() {
  return fetchBanners();
}

export async function getAdminLeaves() {
  return fetchLeaves();
}

export async function getAdminRiderLogs() {
  return fetchRiderLogs();
}

export async function getAdminRiderProducts() {
  return fetchRiderProducts();
}

export async function getAdminRiderTransactions() {
  return fetchRidersTransactions();
}

export async function getAdminSecurityLogs() {
  return fetchSecurityLogs();
}

export async function getAdminAppData() {
  return fetchAppDataCollection();
}

export async function getAdminComplaints() {
  return fetchComplaints();
}

export async function getAdminIssues() {
  return fetchIssues();
}

export async function getAdminRiderComplaints() {
  return fetchRiderComplaints();
}

export async function getAdminWashPrices() {
  return fetchAllWashPrices();
}

export async function getAdminAllAreas() {
  return fetchAllAreas();
}

export async function getAdminCustomAreas() {
  return getCustomAreas();
}
