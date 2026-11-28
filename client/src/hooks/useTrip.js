import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";

export function useTrip(tripId) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["trip", tripId],
    queryFn: () => api.getTrip(tripId),
  });

  return {
    trip: query.data?.trip,
    isLoading: query.isLoading,
    error: query.error,
    reload: () => queryClient.invalidateQueries({ queryKey: ["trip", tripId] }),
  };
}
