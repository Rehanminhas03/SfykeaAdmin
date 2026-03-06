"use client";

import { useEffect, useRef } from "react";
import { useAppDispatch } from "@/store/hooks";
import { addNotification } from "@/store/slices/notificationsSlice";
import { upsertPartner } from "@/store/slices/partnersSlice";
import { upsertRider } from "@/store/slices/ridersSlice";
import type { Partner } from "@/types/partner";
import type { SharedPartnerRider } from "@/types/shared";
import { avatarColor } from "@/lib/transforms";
import { getRealtimeFirestore, collection, collectionGroup, onSnapshot } from "@/lib/firebase/realtime";

function makeInitials(name = ""): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function useAdminEvents() {
  const dispatch = useAppDispatch();
  const partnersInitialized = useRef(false);
  const ridersInitialized = useRef(false);
  const bookingsInitialized = useRef(false);
  const complaintsInitialized = useRef(false);
  const issuesInitialized = useRef(false);
  const riderComplaintsInitialized = useRef(false);
  const leavesInitialized = useRef(false);
  const customersInitialized = useRef(false);
  const seenPartners = useRef(new Set<string>());
  const seenRiders = useRef(new Set<string>());
  const seenBookings = useRef(new Set<string>());
  const seenComplaints = useRef(new Set<string>());
  const seenIssues = useRef(new Set<string>());
  const seenRiderComplaints = useRef(new Set<string>());
  const seenLeaves = useRef(new Set<string>());
  const seenCustomers = useRef(new Set<string>());

  useEffect(() => {
    const db = getRealtimeFirestore();
    if (!db) return;

    const unsubs: (() => void)[] = [];

    // Partners collection listener
    unsubs.push(
      onSnapshot(collection(db, "partners"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!partnersInitialized.current) {
            seenPartners.current.add(docId);
            continue;
          }

          const timestamp = new Date().toISOString();
          const notifId = `partner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

          if (change.type === "added" && !seenPartners.current.has(docId)) {
            seenPartners.current.add(docId);
            const name = String(data.businessName || "Unknown");
            const partner: Partner = {
              id: docId,
              name,
              contactPerson: String(data.contactPerson || ""),
              areas: Array.isArray(data.areas) ? (data.areas as string[]) : [],
              riderCount: 0,
              bookingCount: 0,
              revenue: "PKR 0",
              commission: data.commissionRate ? `${data.commissionRate}%` : "PKR 0",
              status: ((data.status as string) || "pending") as Partner["status"],
              initials: makeInitials(name),
              avatarColor: avatarColor(name),
              isSharedPartner: true,
              email: String(data.email || ""),
              phone: String(data.phone || ""),
            };
            dispatch(upsertPartner(partner));
            dispatch(
              addNotification({
                id: notifId,
                type: "partner-created",
                title: "New Partner Application",
                message: `${name} has applied to become a partner.`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          } else if (change.type === "modified") {
            const status = String(data.status || "");
            if (status === "approved" || status === "rejected") {
              dispatch(
                addNotification({
                  id: notifId,
                  type: status === "approved" ? "partner-approved" : "partner-rejected",
                  title: status === "approved" ? "Partner Approved" : "Partner Rejected",
                  message: `${data.businessName || "A partner"} was ${status}.`,
                  timestamp,
                  read: false,
                  entityId: docId,
                })
              );
            }
          }
        }
        if (!partnersInitialized.current) {
          partnersInitialized.current = true;
        }
      })
    );

    // PartnerRiders collection listener
    unsubs.push(
      onSnapshot(collection(db, "partnerRiders"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!ridersInitialized.current) {
            seenRiders.current.add(docId);
            continue;
          }

          const timestamp = new Date().toISOString();
          const notifId = `rider-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

          if (change.type === "added" && !seenRiders.current.has(docId)) {
            seenRiders.current.add(docId);
            const rider: SharedPartnerRider & { partnerName: string } = {
              id: docId,
              partnerId: String(data.partnerId || ""),
              partnerName: String(data.partnerName || ""),
              name: String(data.name || ""),
              email: String(data.email || ""),
              phone: String(data.phone || ""),
              cnic: String(data.cnic || ""),
              vehicleType: String(data.vehicleType || ""),
              vehiclePlate: String(data.vehiclePlate || ""),
              areas: Array.isArray(data.areas) ? (data.areas as string[]) : [],
              status: (data.status as SharedPartnerRider["status"]) || "pending",
              rejectionReason: String(data.rejectionReason || ""),
              submittedAt: String(data.submittedAt || timestamp),
              reviewedAt: "",
              reviewedBy: "",
            };
            dispatch(upsertRider(rider));
            dispatch(
              addNotification({
                id: notifId,
                type: "rider-created",
                title: "New Rider Application",
                message: `${rider.name} (${rider.partnerName}) submitted a rider application.`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          } else if (change.type === "modified") {
            const status = String(data.status || "");
            if (status === "approved" || status === "rejected") {
              dispatch(
                addNotification({
                  id: notifId,
                  type: status === "approved" ? "rider-approved" : "rider-rejected",
                  title: status === "approved" ? "Rider Approved" : "Rider Rejected",
                  message: `${data.name || "A rider"} was ${status}.`,
                  timestamp,
                  read: false,
                  entityId: docId,
                })
              );
            }
          }
        }
        if (!ridersInitialized.current) {
          ridersInitialized.current = true;
        }
      })
    );

    // Bookings collection listener
    unsubs.push(
      onSnapshot(collection(db, "Bookings"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!bookingsInitialized.current) {
            seenBookings.current.add(docId);
            continue;
          }

          const timestamp = new Date().toISOString();
          const notifId = `booking-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

          if (change.type === "added" && !seenBookings.current.has(docId)) {
            seenBookings.current.add(docId);
            dispatch(
              addNotification({
                id: notifId,
                type: "booking-created",
                title: "New Booking",
                message: `New booking from ${data.customerName || data.phone || "a customer"} — ${data.serviceType || "Wash Service"}`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          } else if (change.type === "modified") {
            const status = String(data.status || "").toLowerCase();
            if (status === "completed" || status === "cancelled" || status === "canceled") {
              dispatch(
                addNotification({
                  id: notifId,
                  type: "booking-status-changed",
                  title: `Booking ${status === "completed" ? "Completed" : "Cancelled"}`,
                  message: `Booking for ${data.customerName || "customer"} is now ${status}.`,
                  timestamp,
                  read: false,
                  entityId: docId,
                })
              );
            }
          }
        }
        if (!bookingsInitialized.current) {
          bookingsInitialized.current = true;
        }
      })
    );

    // Complaints collection listener
    unsubs.push(
      onSnapshot(collection(db, "complaints"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!complaintsInitialized.current) {
            seenComplaints.current.add(docId);
            continue;
          }

          if (change.type === "added" && !seenComplaints.current.has(docId)) {
            seenComplaints.current.add(docId);
            const timestamp = new Date().toISOString();
            dispatch(
              addNotification({
                id: `complaint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: "complaint-created",
                title: "New Complaint",
                message: `Complaint from ${data.firstName || "Customer"}${data.subject ? `: ${data.subject}` : ""}`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          }
        }
        if (!complaintsInitialized.current) complaintsInitialized.current = true;
      })
    );

    // Issues collection listener
    unsubs.push(
      onSnapshot(collection(db, "issues"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!issuesInitialized.current) {
            seenIssues.current.add(docId);
            continue;
          }

          if (change.type === "added" && !seenIssues.current.has(docId)) {
            seenIssues.current.add(docId);
            const timestamp = new Date().toISOString();
            dispatch(
              addNotification({
                id: `issue-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: "issue-created",
                title: "New Issue Reported",
                message: `Issue from ${data.firstName || "Customer"}${data.subject ? `: ${data.subject}` : ""}`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          }
        }
        if (!issuesInitialized.current) issuesInitialized.current = true;
      })
    );

    // Rider Complaints collection listener
    unsubs.push(
      onSnapshot(collection(db, "riderComplaints"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!riderComplaintsInitialized.current) {
            seenRiderComplaints.current.add(docId);
            continue;
          }

          if (change.type === "added" && !seenRiderComplaints.current.has(docId)) {
            seenRiderComplaints.current.add(docId);
            const timestamp = new Date().toISOString();
            dispatch(
              addNotification({
                id: `rcomplaint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: "rider-complaint-created",
                title: "Rider Complaint",
                message: `Rider complaint from ${data.firstName || "Rider"}${data.subject ? `: ${data.subject}` : ""}`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          }
        }
        if (!riderComplaintsInitialized.current) riderComplaintsInitialized.current = true;
      })
    );

    // Leaves collection listener (sub-collection under riders)
    unsubs.push(
      onSnapshot(collectionGroup(db, "leaves"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!leavesInitialized.current) {
            seenLeaves.current.add(docId);
            continue;
          }

          if (change.type === "added" && !seenLeaves.current.has(docId)) {
            seenLeaves.current.add(docId);
            const timestamp = new Date().toISOString();
            const days = data.days || "few";
            dispatch(
              addNotification({
                id: `leave-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: "leave-requested",
                title: "Leave Request",
                message: `${data.riderName || "A rider"} requested ${days} day(s) ${data.type || ""} leave`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          }
        }
        if (!leavesInitialized.current) leavesInitialized.current = true;
      })
    );

    // Users (Customers) collection listener
    unsubs.push(
      onSnapshot(collection(db, "Users"), (snapshot) => {
        for (const change of snapshot.docChanges()) {
          const data = change.doc.data();
          const docId = change.doc.id;

          if (!customersInitialized.current) {
            seenCustomers.current.add(docId);
            continue;
          }

          if (change.type === "added" && !seenCustomers.current.has(docId)) {
            seenCustomers.current.add(docId);
            const timestamp = new Date().toISOString();
            const name = [data.firstName, data.lastName].filter(Boolean).join(" ") || "Unknown";
            dispatch(
              addNotification({
                id: `customer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: "customer-registered",
                title: "New Customer",
                message: `New customer registered: ${name}`,
                timestamp,
                read: false,
                entityId: docId,
              })
            );
          }
        }
        if (!customersInitialized.current) customersInitialized.current = true;
      })
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [dispatch]);
}
