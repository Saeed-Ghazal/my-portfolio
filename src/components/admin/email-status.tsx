export type EmailStatusValue = "pending" | "sent" | "failed";

const labels = {
  pending: "Email not confirmed",
  sent: "Email sent",
  failed: "Email failed",
} as const;

/** Whether the owner was also told by email. The message is here either way. */
export function EmailStatus({ status }: { status: EmailStatusValue }) {
  return (
    <span className={status === "failed" ? "font-medium text-error" : ""}>
      {labels[status]}
    </span>
  );
}
