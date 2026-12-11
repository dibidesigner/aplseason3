import { Menu } from "lucide-react";
import { IconButton } from "@/components/ui/Button";

interface AdminMobileNavigationProps {
  isOpen: boolean;
  onOpen: () => void;
}

export function AdminMobileNavigation({ isOpen, onOpen }: AdminMobileNavigationProps) {
  return (
    <IconButton
      aria-expanded={isOpen}
      className="admin-menu-button"
      icon={<Menu size={19} />}
      label="Open admin navigation"
      onClick={onOpen}
    />
  );
}
