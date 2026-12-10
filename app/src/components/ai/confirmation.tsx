import { ShieldAlert, type LucideIcon } from "lucide-react";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ApprovalState = "requested" | "approved" | "denied";

const ConfirmationContext = createContext<ApprovalState>("requested");

export function Confirmation({ className, state, children, ...props }: ComponentProps<"section"> & { state: ApprovalState }) {
  return (
    <ConfirmationContext.Provider value={state}>
      <section
        data-state={state}
        className={cn(
          "group/confirmation relative flex flex-col gap-3 overflow-hidden rounded-xl border border-edge bg-raised/70 p-4 text-body data-[state=requested]:border-[color-mix(in_oklab,var(--approval)_36%,var(--edge))] data-[state=requested]:bg-approval-soft/30",
          className,
        )}
        {...props}
      >
        {children}
      </section>
    </ConfirmationContext.Provider>
  );
}

export function ConfirmationTitle({ className, children, icon: Icon = ShieldAlert, ...props }: ComponentProps<"div"> & { icon?: LucideIcon }) {
  return (
    <div className={cn("flex items-center gap-2.5 text-ink", className)} {...props}>
      <span className="flex size-5 shrink-0 items-center justify-center text-approval group-data-[state=approved]/confirmation:text-done group-data-[state=denied]/confirmation:text-failed">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function When({ state, children }: { state: ApprovalState; children?: ReactNode }) {
  return useContext(ConfirmationContext) === state ? children : null;
}

export const ConfirmationRequest = ({ children }: { children?: ReactNode }) => <When state="requested">{children}</When>;
export const ConfirmationAccepted = ({ children }: { children?: ReactNode }) => <When state="approved">{children}</When>;
export const ConfirmationRejected = ({ children }: { children?: ReactNode }) => <When state="denied">{children}</When>;

export function ConfirmationActions({ className, ...props }: ComponentProps<"div">) {
  if (useContext(ConfirmationContext) !== "requested") return null;
  return <div className={cn("flex items-center justify-end gap-2 self-end", className)} {...props} />;
}

export function ConfirmationAction({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button size="default" className={cn("gap-2 px-4", className)} {...props} />;
}
