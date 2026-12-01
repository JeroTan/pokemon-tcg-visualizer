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
