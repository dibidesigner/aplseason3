import { PageHeader } from "@/components/ui/Display";
import { UserForm } from "@/features/user-management/components/UserForm";

export default function NewUserPage() {
  return <><PageHeader description="Create an account for the APL admin workspace." eyebrow="USER MANAGEMENT" title="Add admin user" /><UserForm /></>;
}
