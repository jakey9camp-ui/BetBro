import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * GlassCard
 * - Tweak blur strength, overlay opacity, and corner radius in `src/index.css` under `.glass-card`.
 * - Corner radius for this component is set by the `rounded-[28px]` class below.
 * - Keep content crisp by applying blur only to the background (via backdrop-filter).
 */
function GlassCard({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="glass-card"
      className={cn(
        "glass-card text-card-foreground flex flex-col gap-6 rounded-[28px] border py-6",
        className
      )}
      {...props}
    />
  );
}

function GlassCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="glass-card-content" className={cn("px-6", className)} {...props} />
  );
}

export { GlassCard, GlassCardContent };
