import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-[color,background-color,border-color,box-shadow,transform] duration-150 motion-reduce:transition-none active:translate-y-px active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border border-primary/30 bg-primary button-primary-surface text-primary-foreground shadow-control hover:-translate-y-px hover:shadow-control-hover",
        destructive: "border border-destructive/30 bg-destructive text-destructive-foreground shadow-control hover:-translate-y-px hover:bg-destructive/90 hover:shadow-control-hover",
        income: "border border-income/30 bg-income text-income-foreground shadow-control hover:-translate-y-px hover:bg-income/90 hover:shadow-control-hover",
        expense: "border border-expense/30 bg-expense text-expense-foreground shadow-control hover:-translate-y-px hover:bg-expense/90 hover:shadow-control-hover",
        outline:
          "border border-input bg-card button-outline-surface shadow-control hover:-translate-y-px hover:border-primary/40 hover:bg-accent/70 hover:text-accent-foreground hover:shadow-control-hover",
        secondary: "border border-border/70 bg-secondary button-outline-surface text-secondary-foreground shadow-control hover:-translate-y-px hover:bg-secondary/80 hover:shadow-control-hover",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
