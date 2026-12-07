"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  recordPaymentAction,
  refundPaymentAction,
  syncChargesAction,
  updateDepositAction,
} from "@/app/dashboard/finance/actions";

export function RecordPaymentForm({
  invoiceId,
  balance,
}: {
  invoiceId: string;
  balance: number;
}) {
  const [amount, setAmount] = useState(balance > 0 ? String(balance) : "");
  const [method, setMethod] = useState("card");
  const [reference, setReference] = useState("");
  const { execute, isPending } = useAction(recordPaymentAction, {
    onSuccess: () => toast.success("Payment recorded.", { richColors: true }),
    onError: ({ error }) =>
      toast.error(error.serverError?.error || "Could not record the payment.", {
        richColors: true,
      }),
  });

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        execute({
          invoiceId,
          amountAed: Number(amount),
          method: method as "cash" | "card" | "bank_transfer",
          reference,
        });
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="amount">Amount (AED)</Label>
        <Input
          id="amount"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="method">Method</Label>
        <select
          id="method"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        >
          <option value="card">Card</option>
          <option value="cash">Cash</option>
          <option value="bank_transfer">Bank transfer</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="reference">Reference</Label>
        <Input
          id="reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          placeholder="Receipt or transfer reference"
        />
      </div>
      <Button type="submit" disabled={isPending || balance <= 0}>
        Record payment
      </Button>
    </form>
  );
}

export function DepositActions({ invoiceId }: { invoiceId: string }) {
  const { execute, isPending } = useAction(updateDepositAction, {
    onSuccess: () => toast.success("Deposit updated.", { richColors: true }),
    onError: ({ error }) =>
      toast.error(error.serverError?.error || "Could not update the deposit.", {
        richColors: true,
      }),
  });

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => execute({ invoiceId, action: "release" })}
      >
        Release deposit
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={isPending}
        onClick={() => execute({ invoiceId, action: "capture" })}
      >
        Capture deposit
      </Button>
    </div>
  );
}

export function RefundForm({
  paymentId,
  invoiceId,
  maxAmount,
}: {
  paymentId: string;
  invoiceId: string;
  maxAmount: number;
}) {
  const [amount, setAmount] = useState(String(maxAmount));
  const [reason, setReason] = useState("");
  const { execute, isPending } = useAction(refundPaymentAction, {
    onSuccess: () => toast.success("Refund recorded.", { richColors: true }),
    onError: ({ error }) =>
      toast.error(error.serverError?.error || "Could not record the refund.", {
        richColors: true,
      }),
  });

  return (
    <form
      className="mt-2 grid gap-2 sm:grid-cols-[8rem_1fr_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        execute({ paymentId, invoiceId, amountAed: Number(amount), reason });
      }}
    >
      <Input
        type="number"
        min="0.01"
        step="0.01"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        aria-label="Refund amount"
      />
      <Input
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Reason"
        aria-label="Refund reason"
      />
      <Button type="submit" variant="outline" disabled={isPending}>
        Refund
      </Button>
    </form>
  );
}

export function ChargeSyncForm({
  invoiceId,
  contractDid,
  vehicleDid,
}: {
  invoiceId: string;
  contractDid: string;
  vehicleDid: string;
}) {
  const [contract, setContract] = useState(contractDid);
  const [vehicle, setVehicle] = useState(vehicleDid);
  const { execute, isPending } = useAction(syncChargesAction, {
    onSuccess: ({ data }) => toast.success(data?.message || "Charges updated.", { richColors: true }),
    onError: ({ error }) =>
      toast.error(error.serverError?.error || "Could not read the TARS charges.", { richColors: true }),
  });

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        execute({ invoiceId, contractDid: contract, vehicleDid: vehicle });
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="tars-contract">TARS contract id</Label>
        <Input id="tars-contract" value={contract} onChange={(event) => setContract(event.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="tars-vehicle">TARS vehicle id</Label>
        <Input id="tars-vehicle" value={vehicle} onChange={(event) => setVehicle(event.target.value)} />
      </div>
      <Button type="submit" variant="outline" disabled={isPending}>
        Update Salik and RTA charges
      </Button>
    </form>
  );
}
