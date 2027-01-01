import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { CodeForm } from "@/components/admin/code-form";
import { DeviceList } from "@/components/admin/device-list";
import { DeviceSetup } from "@/components/admin/device-setup";
import { SubmitButton } from "@/components/admin/fields";
import { PasswordForm } from "@/components/admin/password-form";
import { SignInCard } from "@/components/admin/sign-in-card";
import { requirePassword } from "@/lib/auth";

export const instant = false;

/**
 * The second factor: connecting the first device, the code of a sign-in, or,
 * for an admin who passed both steps, the devices and the password.
 */
export default async function SecondFactorPage() {
  const { user, devices, hasSecondFactor } = await requirePassword();

  if (devices.length === 0)
    return (
      <SignInCard title="Protect your account">
        <p className="mt-4 text-muted">
          Signing in needs a code from your phone as well as the password.
          Connect an authenticator app to continue.
        </p>
        <DeviceSetup suggestedName="Phone" />
        <SignOut />
      </SignInCard>
    );

  if (!hasSecondFactor)
    return (
      <SignInCard title="Enter your code">
        <p className="mt-4 text-muted">
          Open the authenticator app on one of your devices.
        </p>
        <CodeForm />
        <SignOut />
      </SignInCard>
    );

  return (
    <SignInCard title="Your devices">
      <p className="mt-4 text-muted">
        {devices.length === 1
          ? "Connect a second device. If you lose your only one, you cannot sign in."
          : "Each of these can give the code for signing in."}
      </p>
      <DeviceList
        devices={devices.map(({ id, friendly_name }) => ({
          id,
          name: friendly_name ?? "Unnamed device",
        }))}
      />
      <h2 className="mt-9 text-xl font-semibold">Add a device</h2>
      {/* The key starts the form again after a device was added. */}
      <DeviceSetup key={devices.length} suggestedName="" />
      <h2 className="mt-9 border-t border-line pt-8 text-xl font-semibold">
        Change your password
      </h2>
      <PasswordForm email={user.email ?? ""} />
      <p className="mt-9">
        <Link
          href="/admin"
          className="font-semibold text-accent-text underline underline-offset-4"
        >
          Back to the dashboard
        </Link>
      </p>
    </SignInCard>
  );
}

function SignOut() {
  return (
    <form action={signOut} className="mt-8 border-t border-line pt-6">
      <SubmitButton plain>Sign out</SubmitButton>
    </form>
  );
}
