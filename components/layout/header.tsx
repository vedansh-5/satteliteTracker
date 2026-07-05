"use client";

import { Menu, Satellite } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Header({ onOpenMenu }: { onOpenMenu?: () => void }) {
  return (
    <header className="glass-panel pointer-events-auto flex items-center gap-2 rounded-xl px-3 py-2">
      {onOpenMenu && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 md:hidden"
          onClick={onOpenMenu}
        >
          <Menu className="h-4 w-4" />
        </Button>
      )}
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 text-primary">
        <Satellite className="h-4 w-4" />
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold tracking-wide">ORBIT</p>
        <p className="text-[10px] text-muted-foreground">Real-time satellite tracker</p>
      </div>
    </header>
  );
}
