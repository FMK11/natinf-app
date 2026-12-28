import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-[0.9375rem] font-medium active:scale-[0.97] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-bouton text-bouton-texte hover:bg-bouton-survol",
        or: "bg-or text-or-texte hover:bg-or-survol",
        outline: "border border-(--champ)/50 bg-card hover:border-(--champ) hover:bg-muted",
        ghost: "hover:bg-muted",
        danger: "text-erreur hover:bg-erreur/10",
        destructif: "bg-(--crime) text-(--crime-texte) hover:opacity-90",
      },
      size: { default: "h-12 px-5", sm: "h-10 px-4 text-sm", icon: "size-12" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
Button.displayName = "Button";
