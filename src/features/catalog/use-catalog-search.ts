import { useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { catalogClient, type CardFilters } from "./catalog-client";

export function useCatalogSearch(filters: CardFilters, enabled = true) {
  const unfiltered =
    !filters.name &&
    !filters.category &&
    !filters.types?.length &&
    !filters.setId;
  const newest = useQuery({
    // Session-only: do not persist an image-readiness decision across reloads.
    queryKey: ["catalog-session", "image-ready-set"],
    queryFn: () => catalogClient.newestReleasedSet(),
    enabled: enabled && unfiltered,
  });
  const result = useInfiniteQuery({
    queryKey: [
      "catalog",
      "search",
      filters,
      unfiltered ? newest.data?.id : null,
    ],
    enabled: enabled && (!unfiltered || newest.isSuccess),
    queryFn: async ({ pageParam }) => {
      const latest = unfiltered ? newest.data : undefined;
      const firstPages = latest ? Math.ceil(latest.total / 48) : 0;
      if (latest && pageParam <= firstPages) {
        const page = await catalogClient.searchCards({
          setId: latest.id,
          page: pageParam,
          pageSize: 48,
        });
        return { ...page, nextPage: pageParam + 1 };
      }
      const page = await catalogClient.searchCards({
        ...filters,
        page: pageParam - firstPages,
        pageSize: 48,
        excludeSetId: latest?.id,
      });
      return {
        ...page,
        nextPage: page.nextPage ? page.nextPage + firstPages : undefined,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (page) => page.nextPage,
  });
  const cards = useMemo(() => {
    const unique = new Map(
      result.data?.pages
        .flatMap((page) => page.cards)
        .map((card) => [card.id, card]),
    );
    return [...unique.values()];
  }, [result.data]);
  return { result, cards, newest, unfiltered };
}
