"use client";

import { SignInCard } from "@/components/admin/sign-in-card";

export default function AdminError() {
  return (
    <SignInCard title="The dashboard is not available">
      <p className="mt-4">
        Its database could not be reached. The public page keeps working.
      </p>
      <p className="mt-3 text-muted">
        If this lasts, open the project in Supabase. A free project is paused
        after a week with little use, and can be resumed there.
      </p>
      {/* A full load, so that the session is checked again. */}
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-7 rounded-full glass glass-violet px-6 py-3 font-semibold"
      >
        Try again
      </button>
    </SignInCard>
  );
}
