"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signDemoContractAction } from "./actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ContractActions({
  bookingId,
  loggedIn,
  signed,
  isRenter,
  showContract,
  allowDemoSign,
}: {
  bookingId: string;
  loggedIn: boolean;
  signed: boolean;
  isRenter: boolean;
  showContract: boolean;
  allowDemoSign?: boolean;
}) {
  const [loginOpen, setLoginOpen] = useState(false);
  const loginHref = `/login?callbackUrl=${encodeURIComponent(`/rentals/booking/${bookingId}/contract`)}`;

  function requireLogin() {
    setLoginOpen(true);
  }

  return (
    <>
      <div className="flex flex-wrap gap-3 pt-2">
        {signed ? (
          loggedIn ? (
            <Button asChild>
              <Link href={`/rentals/booking/${bookingId}/pay`}>Continue to payment</Link>
            </Button>
          ) : (
            <Button type="button" onClick={requireLogin}>
              Continue to payment
            </Button>
          )
        ) : isRenter || !loggedIn ? (
          <>
            {loggedIn ? (
              <Button asChild className="bg-black text-white hover:bg-neutral-800">
                <a href={`/api/uaepass/sign?bookingId=${bookingId}`}>Sign with UAE PASS</a>
              </Button>
            ) : (
              <Button type="button" className="bg-black text-white hover:bg-neutral-800" onClick={requireLogin}>
                Sign with UAE PASS
              </Button>
            )}
            {allowDemoSign && loggedIn && isRenter ? (
              <form action={signDemoContractAction}>
                <input type="hidden" name="bookingId" value={bookingId} />
                <Button type="submit" variant="outline">
                  Sign and continue
                </Button>
              </form>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground">Waiting for the renter to sign.</p>
        )}
        {showContract ? (
          loggedIn ? (
            <Button variant="outline" asChild>
              <a href={`/api/uaepass/contracts/${bookingId}`} target="_blank" rel="noopener noreferrer">
                View contract
              </a>
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={requireLogin}>
              View contract
            </Button>
          )
        ) : null}
      </div>
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login required</DialogTitle>
            <DialogDescription>You must login first to see the contract.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLoginOpen(false)}>
              Close
            </Button>
            <Button asChild>
              <Link href={loginHref}>Login</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
