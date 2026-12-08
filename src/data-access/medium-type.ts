import { apiUrl } from "@/lib/api-url";
import { MediumType } from "@/types/medium-type.type";

export const getMediumTypes = async (): Promise<MediumType[]> => {
  const response = await fetch(await apiUrl("/MediumType"));

  if (!response.ok) {
    throw new Error("Failed to fetch medium types");
  }

  return response.json();
};
