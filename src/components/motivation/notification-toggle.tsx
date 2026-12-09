"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { setNotifications } from "@/app/(app)/settings/actions";

export function NotificationToggle({ enabled, reminderTime }: { enabled: boolean; reminderTime: string | null }) {
  const [on, setOn] = useState(enabled);
  const [permission, setPermission] = useState<string>("default");
  const [pending, start] = useTransition();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read browser-only API after mount
    setPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);

  async function toggle(next: boolean) {
    if (next && typeof Notification !== "undefined" && Notification.permission === "default") {
      const p = await Notification.requestPermission();
      setPermission(p);
      if (p === "denied") toast.info("Browser notifications are blocked, so reminders will appear inside the app instead.");
    }
    setOn(next);
    start(async () => {
      const r = await setNotifications(next);
      if (!r.ok) { setOn(!next); toast.error(r.error); }
      else toast.success(next ? `Reminders on${reminderTime ? ` for ${reminderTime.slice(0, 5)}` : ""}` : "Reminders off");
    });
  }

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor="notif-toggle" className="font-medium">Daily motivational reminder</label>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {reminderTime ? `At ${reminderTime.slice(0, 5)} each day` : "Set a reminder time in Settings"}, while Jyo Analytics is open in your browser or installed app.
          {permission === "denied" && " Browser notifications are blocked; you will see an in-app message instead."}
          {permission === "unsupported" && " This browser does not support notifications; you will see an in-app message instead."}
        </p>
      </div>
      <Switch id="notif-toggle" checked={on} onCheckedChange={toggle} disabled={pending} />
    </div>
  );
}
