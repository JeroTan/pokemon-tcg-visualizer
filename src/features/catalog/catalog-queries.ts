import { queryOptions } from "@tanstack/react-query";
import { catalogClient } from "./catalog-client";
export const cardQuery = (id: string) =>
  queryOptions({
    queryKey: ["catalog", "card", id],
    queryFn: () => catalogClient.getCard(id),
  });
export const setsQuery = queryOptions({
  queryKey: ["catalog", "sets"],
  queryFn: () => catalogClient.listSets(),
});

/** Detail records share the normal Card cache; concurrent requests are bounded by the client. */
export const printingsQuery = (
  client: import("@tanstack/react-query").QueryClient,
  name: string,
) =>
  queryOptions({
    queryKey: ["catalog", "printings", name],
    staleTime: 24 * 60 * 60 * 1000,
    queryFn: async () => {
      const ids = await catalogClient.listPrintings(name);
      return Promise.all(
        ids.map((id) =>
          client.fetchQuery({
            ...cardQuery(id),
            staleTime: 24 * 60 * 60 * 1000,
          }),
        ),
      );
    },
  });
