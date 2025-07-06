import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-confident focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 interactive",
  {
    variants: {
      variant: {
        // Primary - Confident indigo with subtle hover
        default: "bg-[var(--color-accent-600)] text-white hover:bg-[var(--color-accent-700)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] rounded-[var(--radius-lg)]",
        
        // Destructive - Clear but not aggressive
        destructive: "bg-[var(--color-danger-600)] text-white hover:bg-[var(--color-danger-700)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] rounded-[var(--radius-lg)]",
        
        // Outline - Sophisticated border with subtle fill
        outline: "border border-[var(--color-border)] bg-transparent hover:bg-[var(--color-surface)] text-[var(--color-text-primary)] rounded-[var(--radius-lg)]",
        
        // Secondary - Surface with intelligent contrast
        secondary: "bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-[var(--radius-lg)]",
        
        // Ghost - Minimal presence, maximum impact
        ghost: "hover:bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-[var(--radius-lg)]",
        
        // Link - Understated confidence
        link: "text-[var(--color-accent-600)] underline-offset-4 hover:underline hover:text-[var(--color-accent-700)]",
      },
      size: {
        // Generous, confident sizing
        default: "h-11 px-6 py-3 text-[var(--text-base)]",
        sm: "h-9 px-4 py-2 text-[var(--text-sm)]",
        lg: "h-14 px-8 py-4 text-[var(--text-lg)] font-semibold",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
