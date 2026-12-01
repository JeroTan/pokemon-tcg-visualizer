import { useEffect, useRef, useState } from "react";
import { CaretDown, Check, Plus } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CreateProfileForm } from "./create-profile-form";
import type { Profile, ProfileStore } from "./profile-store";

export function ProfileSwitcher({
  active,
  store,
  onActiveChange,
}: {
  active: Profile;
  store: ProfileStore;
  onActiveChange: (profile: Profile) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => searchInput.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let current = true;
    const timeout = setTimeout(
      () => {
        store
          .search(query)
          .then((result) => {
            if (current) setProfiles(result);
          })
          .catch(() => {
            if (current)
              setError("Profiles could not be loaded. Close and try again.");
          });
      },
      query ? 250 : 0,
    );
    return () => {
      current = false;
      clearTimeout(timeout);
    };
  }, [open, query, store]);

  async function switchProfile(profile: Profile) {
    if (busy) return;
    setBusy(true);
    try {
      onActiveChange(await store.setActive(profile.id));
      setOpen(false);
    } catch {
      setError("This profile could not be opened. Close and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          setQuery("");
          setError("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            ref={trigger}
            aria-label={`Active Profile: ${active.name}. Switch profile`}
            className="h-11 min-w-0 max-w-[min(240px,38vw)] gap-2 px-3 py-0"
            aria-haspopup="dialog"
          >
            <span
              className="flex h-[2em] w-[2em] min-h-8 min-w-8 shrink-0 items-center justify-center rounded-pill border border-ink bg-accent leading-none"
              aria-hidden="true"
            >
              {[...active.name][0].toUpperCase()}
            </span>
            <span className="truncate normal-case tracking-normal">
              {active.name}
            </span>
            <CaretDown size={20} className="shrink-0" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose a profile"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchInput.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (!creating && !open) trigger.current?.focus();
          }}
        >
          <Command
            shouldFilter={false}
            defaultValue={active.id}
            label="Search profiles"
          >
            <CommandInput
              ref={searchInput}
              value={query}
              onValueChange={setQuery}
              onClear={() => {
                setQuery("");
                searchInput.current?.focus();
              }}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <CommandList aria-label="Search profiles">
              <CommandEmpty>No profiles match</CommandEmpty>
              <CommandGroup>
                {profiles.map((profile) => (
                  <CommandItem
                    key={profile.id}
                    value={profile.id}
                    disabled={busy}
                    onSelect={() => {
                      void switchProfile(profile);
                    }}
                  >
                    <span className="min-w-0 flex-1 break-all">
                      {profile.name}
                    </span>
                    {profile.id === active.id && (
                      <>
                        <Check
                          size={20}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                        <span className="sr-only">Active Profile</span>
                      </>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
          <div className="border-t border-ink pt-3">
            <Button
              className="w-full"
              onClick={() => {
                setCreating(true);
                setOpen(false);
              }}
            >
              <Plus size={24} aria-hidden="true" />
              Create profile
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-body">
              {error}
            </p>
          )}
        </PopoverContent>
      </Popover>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <DialogTitle className="pr-12 text-h2 font-bold">
            Create profile
          </DialogTitle>
          <DialogDescription className="mb-6 mt-3 text-ink-muted">
            A new name. A fresh place for your Decks.
          </DialogDescription>
          <CreateProfileForm
            store={store}
            onCreated={(profile) => {
              onActiveChange(profile);
              setCreating(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
