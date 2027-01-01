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
  updateInvoiceChargesAction,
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
  const [transactionId, setTransactionId] = useState("");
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
          transactionId,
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
        <Label htmlFor="transactionId">Transaction ID</Label>
        <Input
          id="transactionId"
          value={transactionId}
          onChange={(event) => setTransactionId(event.target.value)}
          placeholder="Card, cash, or transfer transaction ID"
        />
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

function toLocalInput(value?: string | Date | null) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function InvoiceChargesForm({
  invoiceId,
  odometerOut,
  odometerIn,
  fuelOut,
  fuelIn,
  actualReturnAt,
  abuDhabiAed,
  drivingFinesAed,
  cleaningAed,
  damageAed,
  otherAed,
  otherDescription,
  damageDescription,
}: {
  invoiceId: string;
  odometerOut: number | null;
  odometerIn: number | null;
  fuelOut: number | null;
  fuelIn: number | null;
  actualReturnAt: Date | string | null;
  abuDhabiAed: number;
  drivingFinesAed: number;
  cleaningAed: number;
  damageAed: number;
  otherAed: number;
  otherDescription: string;
  damageDescription: string;
}) {
  const [values, setValues] = useState({
    odometerOut: odometerOut == null ? "" : String(odometerOut),
    odometerIn: odometerIn == null ? "" : String(odometerIn),
    fuelOut: fuelOut == null ? "" : String(fuelOut),
    fuelIn: fuelIn == null ? "" : String(fuelIn),
    actualReturnAt: toLocalInput(actualReturnAt),
    abuDhabiAed: String(abuDhabiAed),
    drivingFinesAed: String(drivingFinesAed),
    cleaningAed: String(cleaningAed),
    damageAed: String(damageAed),
    otherAed: String(otherAed),
    otherDescription,
    damageDescription,
  });
  const { execute, isPending } = useAction(updateInvoiceChargesAction, {
    onSuccess: () => toast.success("Invoice charges updated.", { richColors: true }),
    onError: ({ error }) =>
      toast.error(error.serverError?.error || "Could not update the invoice charges.", {
        richColors: true,
      }),
  });

  const setField = (key: keyof typeof values, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        const optional = (value: string) => (value === "" ? null : Number(value));
        execute({
          invoiceId,
          odometerOut: optional(values.odometerOut),
          odometerIn: optional(values.odometerIn),
          fuelOut: optional(values.fuelOut),
          fuelIn: optional(values.fuelIn),
          actualReturnAt: values.actualReturnAt || null,
          abuDhabiAed: Number(values.abuDhabiAed || 0),
          drivingFinesAed: Number(values.drivingFinesAed || 0),
          cleaningAed: Number(values.cleaningAed || 0),
          damageAed: Number(values.damageAed || 0),
          otherAed: Number(values.otherAed || 0),
          otherDescription: values.otherDescription,
          damageDescription: values.damageDescription,
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Odometer at pickup (km)" value={values.odometerOut} onChange={(value) => setField("odometerOut", value)} />
        <Field label="Odometer at return (km)" value={values.odometerIn} onChange={(value) => setField("odometerIn", value)} />
        <Field label="Fuel at pickup (0-8)" value={values.fuelOut} onChange={(value) => setField("fuelOut", value)} />
        <Field label="Fuel at return (0-8)" value={values.fuelIn} onChange={(value) => setField("fuelIn", value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="actual-return">Actual return time</Label>
        <Input
          id="actual-return"
          type="datetime-local"
          value={values.actualReturnAt}
          onChange={(event) => setField("actualReturnAt", event.target.value)}
        />
      </div>
      <Field label="Abu Dhabi tolls (AED)" value={values.abuDhabiAed} onChange={(value) => setField("abuDhabiAed", value)} />
      <Field label="Driving fines (AED)" value={values.drivingFinesAed} onChange={(value) => setField("drivingFinesAed", value)} />
      <Field label="Cleaning (AED)" value={values.cleaningAed} onChange={(value) => setField("cleaningAed", value)} />
      <Field label="Accidents and damage (AED)" value={values.damageAed} onChange={(value) => setField("damageAed", value)} />
      <div className="space-y-1">
        <Label htmlFor="damage-note">Damage note</Label>
        <Input
          id="damage-note"
          value={values.damageDescription}
          onChange={(event) => setField("damageDescription", event.target.value)}
        />
      </div>
      <Field label="Other expenses (AED)" value={values.otherAed} onChange={(value) => setField("otherAed", value)} />
      <div className="space-y-1">
        <Label htmlFor="other-note">Other expenses note</Label>
        <Input
          id="other-note"
          value={values.otherDescription}
          onChange={(event) => setField("otherDescription", event.target.value)}
        />
      </div>
      <Button type="submit" disabled={isPending}>
        Post charges to invoice
      </Button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input type="number" min="0" step="0.01" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      className="text-sm text-primary hover:underline"
      onClick={() => window.print()}
    >
      Print invoice
    </button>
  );
}
