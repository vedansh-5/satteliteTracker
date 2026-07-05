import { Suspense } from "react";
import { HomeClient } from "@/components/home/home-client";

export default function Home() {
  return (
    <Suspense fallback={<div className="h-dvh w-full bg-background" />}>
      <HomeClient />
    </Suspense>
  );
}
