import type { BirthInput } from "@/modules/core/types";

/** Development fixture supplied in the project brief. Never used by production logic. */
export const NUR_HARYANTO: BirthInput = {
  fullName: "Nur Haryanto",
  date: "1998-11-28",
  time: "01:30",
  timeAccuracy: "exact",
  timezone: "Asia/Jakarta",
  // Lebakwangi, Arjasari, Bandung (approximate village centroid; geocoder output should replace this)
  latitude: -7.08,
  longitude: 107.68,
  sex: "male",
};
