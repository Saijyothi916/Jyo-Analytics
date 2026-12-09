"use client";

import { useEffect } from "react";
import { toast } from "sonner";

const SHOWN_KEY = "jyo_reminder_shown";

async function show(title: string, body: string) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return reg.showNotification(title, { body, icon: "/icon-192.png", badge: "/icon-192.png", data: { url: "/dashboard" }, tag: "jyo-daily" });
    new Notification(title, { body, icon: "/icon-192.png" });
  } catch {
    /* notifications unsupported — the in-app toast below still appears */
  }
}

/**
 * Registers the service worker and, while the app is open, shows one gentle
 * reminder per day at the user's chosen time (browser notification if allowed,
 * plus an in-app toast). Closed-app push would need a push server and is not used.
 */
export function Reminders({ enabled, reminderTime, quote }: { enabled: boolean; reminderTime: string | null; quote: string | null }) {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (!enabled || !reminderTime) return;
    const [h, m] = reminderTime.split(":").map(Number);
    const now = new Date();
    const at = new Date();
    at.setHours(h ?? 9, m ?? 0, 0, 0);
    const todayKey = now.toDateString();
    const fire = () => {
      if (localStorage.getItem(SHOWN_KEY) === new Date().toDateString()) return;
      localStorage.setItem(SHOWN_KEY, new Date().toDateString());
      const body = quote ? `“${quote}”` : "Let's take one small step today.";
      toast("Time for today's small step", { description: body, duration: 10000 });
      if (typeof Notification !== "undefined" && Notification.permission === "granted") show("Jyo Analytics", body);
    };
    if (localStorage.getItem(SHOWN_KEY) === todayKey) return;
    const delay = at.getTime() - now.getTime();
    if (delay <= 0) return; // already past today's time; don't nag on every page load
    const id = window.setTimeout(fire, Math.min(delay, 2 ** 31 - 1));
    return () => window.clearTimeout(id);
  }, [enabled, reminderTime, quote]);

  return null;
}
