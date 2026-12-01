import { useId, useRef, useState, type SubmitEvent } from "react";
import { ArrowRight, CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";
import {
  ProfileNameError,
  type Profile,
  type ProfileStore,
} from "./profile-store";

export function CreateProfileForm({
  store,
  onCreated,
}: {
  store: ProfileStore;
  onCreated: (profile: Profile) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      onCreated(await store.create(name));
    } catch (cause) {
      setError(
        cause instanceof ProfileNameError
          ? cause.message
          : "Your profile could not be saved. Check that browser storage is available, then try again.",
      );
      requestAnimationFrame(() => input.current?.focus());
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-name`} className="label">
          Profile name (required)
        </label>
        <Input
          ref={input}
          id={`${id}-name`}
          name="profileName"
          required
          autoComplete="nickname"
          enterKeyHint="done"
          value={name}
          autoFocus
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
        />
        <p id={`${id}-hint`} className="text-body text-ink-muted">
          Choose a unique name. Up to 40 characters.
        </p>
        {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      </div>
      <Button
        type="submit"
        variant="primary"
        disabled={busy}
        className="self-start"
        aria-busy={busy}
      >
        Create profile{" "}
        {busy ? (
          <CircleNotch className="spinner" size={24} aria-hidden="true" />
        ) : (
          <ArrowRight size={24} aria-hidden="true" />
        )}
      </Button>
    </form>
  );
}
