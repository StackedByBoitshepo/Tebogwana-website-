import { GoogleButton } from "@/components/google-button";
import { googleEnabled } from "@/lib/google";

export function SharedAccountForm({ enabled }: { enabled: boolean }) {
  return (
    <div className="community-form">
      <h2>First, tell us who you are.</h2>
      {enabled && googleEnabled() ? (
        <>
          <p>
            Continue with a Google account, then enter the code from the school
            office. Signing in does not open school records on its own. Parent
            or guardian authorisation is required where applicable.
          </p>
          <GoogleButton />
        </>
      ) : (
        <p>
          Online requests are not open yet. Please take your code to the school
          office and they will set up your access.
        </p>
      )}
    </div>
  );
}
