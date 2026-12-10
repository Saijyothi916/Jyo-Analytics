import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-md text-center">
        <Logo className="justify-center" />
        <div className="mx-auto mt-10 grid size-14 place-items-center rounded-2xl bg-lavender text-lavender-foreground">
          <Compass className="size-7" aria-hidden />
        </div>
        <h1 className="mt-6 text-3xl font-bold">This page took a career break</h1>
        <p className="mt-2 text-muted-foreground">We could not find what you were looking for. Let&apos;s get you back on track.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild><Link prefetch={false} href="/dashboard">Go to dashboard</Link></Button>
          <Button asChild variant="outline"><Link prefetch={false} href="/">Home</Link></Button>
        </div>
      </div>
    </main>
  );
}
