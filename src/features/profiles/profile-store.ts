import Dexie, { type Table } from "dexie";

export interface Profile {
  id: string;
  name: string;
  createdAt: number;
}
export class ProfileNameError extends Error {}

interface Setting {
  key: string;
  value: string;
}

export function createProfileStore(databaseName = "pokemon-tcg-visualizer") {
  const db = new Dexie(databaseName);
  db.version(1).stores({ profiles: "id, name, createdAt", settings: "key" });
  const profiles: Table<Profile, string> = db.table("profiles");
  const settings: Table<Setting, string> = db.table("settings");

  return {
    async create(rawName: string): Promise<Profile> {
      const name = rawName.trim();
      if (!name) throw new ProfileNameError("Enter a profile name.");
      if ([...name].length > 40)
        throw new ProfileNameError("Use 40 characters or fewer.");
      const profile = { id: crypto.randomUUID(), name, createdAt: Date.now() };
      await db.transaction("rw", profiles, settings, async () => {
        if (
          await profiles
            .filter((p) => p.name.toLowerCase() === name.toLowerCase())
            .count()
        ) {
          throw new ProfileNameError(
            "A profile with this name already exists. Choose another name.",
          );
        }
        await profiles.add(profile);
        await settings.put({ key: "activeProfileId", value: profile.id });
      });
      return profile;
    },
    async list(): Promise<Profile[]> {
      return (await profiles.toArray()).sort(
        (a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name),
      );
    },
    async search(query: string): Promise<Profile[]> {
      const term = query.trim().toLowerCase();
      return profiles
        .orderBy("createdAt")
        .filter((p) => p.name.toLowerCase().includes(term))
        .toArray();
    },
    async setActive(id: string): Promise<Profile> {
      return db.transaction("rw", profiles, settings, async () => {
        const profile = await profiles.get(id);
        if (!profile)
          throw new Error(
            "This profile no longer exists. Choose another profile.",
          );
        await settings.put({ key: "activeProfileId", value: id });
        return profile;
      });
    },
    async getActive(): Promise<Profile | undefined> {
      return db.transaction("rw", profiles, settings, async () => {
        const setting = await settings.get("activeProfileId");
        const saved = setting ? await profiles.get(setting.value) : undefined;
        if (saved) return saved;
        const first = (await this.list())[0];
        if (first)
          await settings.put({ key: "activeProfileId", value: first.id });
        else await settings.delete("activeProfileId");
        return first;
      });
    },
  };
}

export type ProfileStore = ReturnType<typeof createProfileStore>;
export const profileStore = createProfileStore();
