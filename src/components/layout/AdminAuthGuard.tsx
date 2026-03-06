"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Sibling auth checker — renders nothing.
 * Redirects to /login if no adminAuth found in localStorage.
 * Uses the sibling pattern (not a wrapper) to avoid RSC serialization
 * stack overflow when the admin dashboard fetches large datasets.
 */
export default function AdminAuthGuard() {
  const router = useRouter();

  useEffect(() => {
    const auth = localStorage.getItem("adminAuth");
    if (!auth) {
      router.replace("/login");
    }
  }, [router]);

  return null;
}
