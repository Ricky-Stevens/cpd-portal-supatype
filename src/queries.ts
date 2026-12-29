import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  type ActivityFilter,
  fetchActivities,
  fetchActivity,
  fetchActivityTitles,
  fetchGoals,
  PAGE_SIZE,
} from "./data";

export const useGoals = () => useQuery({ queryKey: ["goals"], queryFn: fetchGoals });

export const useActivities = (filter: ActivityFilter) =>
  useInfiniteQuery({
    queryKey: ["activities", filter],
    queryFn: ({ pageParam }) => fetchActivities(filter, pageParam),
    initialPageParam: 0,
    getNextPageParam: (page, _pages, offset) =>
      page.length === PAGE_SIZE ? offset + PAGE_SIZE : undefined,
    select: (data) => data.pages.flat(),
  });

export const useActivity = (id: string | null) =>
  useQuery({
    queryKey: ["activity", id],
    queryFn: () => (id ? fetchActivity(id) : null),
    enabled: id !== null,
  });

export const useActivityTitles = () =>
  useQuery({ queryKey: ["activity-titles"], queryFn: fetchActivityTitles });
