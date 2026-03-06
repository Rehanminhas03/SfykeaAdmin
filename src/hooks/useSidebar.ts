"use client";

import { useState, useCallback } from "react";

interface UseSidebarResult {
  isOpen: boolean;
  toggle: () => void;
  open: () => void;
  close: () => void;
}

export default function useSidebar(defaultOpen = true): UseSidebarResult {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  return { isOpen, toggle, open, close };
}
