import { useState } from "react";
import { CircleNotch, List, Trash, X } from "@phosphor-icons/react";
import { Button, IconButton } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

export function StyleguidePage() {
  const [query, setQuery] = useState("");
  return (
    <div className="space-y-8">
      <h1 id="page-title" tabIndex={-1} className="w-fit max-w-full">
        Styleguide
      </h1>
      <section className="panel space-y-6 bg-surface">
        <h2>Buttons & interactions</h2>
        <div className="flex flex-wrap gap-4">
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="strong">Strong</Button>
          <Button variant="highlight">Highlight</Button>
          <Button variant="destructive">
            <Trash size={24} aria-hidden="true" />
            Delete
          </Button>
          <Button variant="ghost">Ghost</Button>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <Button className="demo-hover">Hover</Button>
          <Button data-demo="pressed">Pressed</Button>
          <Button className="demo-focus">Focus-visible</Button>
          <Button disabled>Disabled</Button>
          <Button disabled aria-busy="true">
            Loading
            <CircleNotch className="spinner" size={24} aria-hidden="true" />
          </Button>
          <Button aria-pressed="true" variant="primary">
            Selected
          </Button>
        </div>
        <h3>Icon buttons</h3>
        <div className="flex flex-wrap gap-6">
          <IconButton aria-label="Menu example">
            <List size={24} aria-hidden="true" />
          </IconButton>
          <IconButton aria-label="Hovered icon example" className="demo-hover">
            <List size={24} aria-hidden="true" />
          </IconButton>
          <IconButton aria-label="Pressed icon example" data-demo="pressed">
            <List size={24} aria-hidden="true" />
          </IconButton>
          <IconButton aria-label="Focused icon example" className="demo-focus">
            <List size={24} aria-hidden="true" />
          </IconButton>
          <IconButton disabled aria-label="Disabled icon example">
            <X size={24} aria-hidden="true" />
          </IconButton>
        </div>
      </section>
      <section className="panel space-y-6 bg-blue-100">
        <h2>Text fields</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label className="label" htmlFor="demo-default">
              Default
            </label>
            <Input id="demo-default" placeholder="A profile name" />
            <p className="text-ink-muted">
              A visible helper, in readable type.
            </p>
          </div>
          <div className="space-y-2">
            <label className="label" htmlFor="demo-focus">
              Focus
            </label>
            <Input
              id="demo-focus"
              className="demo-focus"
              defaultValue="Misty"
            />
          </div>
          <div className="space-y-2">
            <label className="label" htmlFor="demo-error">
              Error
            </label>
            <Input
              id="demo-error"
              aria-invalid="true"
              aria-describedby="demo-error-message"
              defaultValue="Ash"
            />
            <FieldError id="demo-error-message">
              A profile with this name already exists.
            </FieldError>
          </div>
          <div className="space-y-2">
            <label className="label" htmlFor="demo-disabled">
              Disabled
            </label>
            <Input id="demo-disabled" disabled defaultValue="Unavailable" />
          </div>
        </div>
      </section>
      <section className="panel space-y-6 bg-blue-200">
        <h2>Popovers, search & dialogs</h2>
        <div className="flex flex-wrap gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button>Open combobox</Button>
            </PopoverTrigger>
            <PopoverContent aria-label="Example profile search">
              <Command label="Search profiles">
                <CommandInput
                  value={query}
                  onValueChange={setQuery}
                  onClear={() => setQuery("")}
                />
                <CommandList>
                  <CommandEmpty>No profiles match</CommandEmpty>
                  <CommandItem value="Ash">Ash</CommandItem>
                  <CommandItem value="Misty">Misty</CommandItem>
                  <CommandItem value="Brock" disabled>
                    Brock (disabled)
                  </CommandItem>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle className="pr-12 text-h2 font-bold">
                A little breathing room.
              </DialogTitle>
              <DialogDescription className="mt-4 text-body">
                A labelled dialog with focus containment, a close button and
                Escape to dismiss. Focus returns to the trigger.
              </DialogDescription>
              <label htmlFor="dialog-example" className="label mb-2 mt-6 block">
                Example field
              </label>
              <Input id="dialog-example" />
            </DialogContent>
          </Dialog>
        </div>
        <p>
          Use the keyboard to explore focus, arrow-key selection and dismissal.
        </p>
      </section>
      <section className="panel bg-surface">
        <h2 className="mb-4">Colour tokens</h2>
        <div className="flex flex-wrap gap-3">
          {[
            "bg",
            "bg-subtle",
            "surface",
            "ink",
            "ink-muted",
            "blue-100",
            "blue-200",
            "blue-300",
            "blue-600",
            "blue-700",
            "accent",
            "success",
            "danger",
            "danger-soft",
          ].map((color) => {
            const whiteText =
              color === "ink" ||
              color === "blue-600" ||
              color === "blue-700" ||
              color === "danger";
            return (
              <span
                key={color}
                className="rounded-field border border-ink px-4 py-3 font-bold"
                style={{
                  backgroundColor: `var(--${color})`,
                  color: whiteText ? "var(--surface)" : "var(--ink)",
                }}
              >
                {color}
              </span>
            );
          })}
        </div>
      </section>
    </div>
  );
}
