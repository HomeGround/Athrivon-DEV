"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { logout } from "@/app/dashboard/actions";

export function LogoutButton() {
  const router = useRouter();

  async function handleClick() {
    await logout();
    router.push("/sign-up");
    router.refresh();
  }

  return (
    <Button variant="outline" onClick={handleClick}>
      Log Out
    </Button>
  );
}
