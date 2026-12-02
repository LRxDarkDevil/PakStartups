import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Container({
  className,
  children,
  size = "lg",
}: {
  className?: string;
  children: ReactNode;
  size?: "md" | "lg" | "xl";
}) {
  const max = size === "md" ? "max-w-3xl" : size === "xl" ? "max-w-7xl" : "max-w-6xl";
  return <div className={cn("mx-auto w-full px-5 sm:px-8", max, className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  children,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("border-b border-line", className)}>
      <Container className="flex flex-col gap-5 py-10 sm:py-14 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-2 text-sm font-semibold text-emerald">{eyebrow}</p>}
          <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-[2.6rem]">{title}</h1>
          {children && <div className="mt-3 text-base leading-relaxed text-ink-soft sm:text-lg">{children}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </Container>
    </header>
  );
}
