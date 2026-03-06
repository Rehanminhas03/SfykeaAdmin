"use client";

import { useAdminEvents } from "@/hooks/useAdminEvents";

/** Mounts the SSE listener for the entire admin session. Renders nothing. */
export default function AdminEventsConnector() {
  useAdminEvents();
  return null;
}
