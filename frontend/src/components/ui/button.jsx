import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button-variants';

// asChild renders the button styles on the child element instead, for example a router <Link>.
function Button({ className, variant = 'default', size = 'default', asChild = false, ...props }) {
  const Component = asChild ? Slot.Root : 'button';

  return (
    <Component
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button };
