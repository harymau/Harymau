import type { BirthProfileForm } from "@/lib/validation/birth";
import type { BirthFormValues } from "@/components/forms/birth-form";

export const formToValues = (f: BirthProfileForm): Partial<BirthFormValues> => ({
  label: f.label, fullName: f.fullName, preferredName: f.preferredName ?? "", previousName: f.previousName ?? "", arabicName: f.arabicName ?? "", hebrewName: f.hebrewName ?? "",
  date: f.date, time: f.time ?? "", timeAccuracy: f.timeAccuracy, sex: f.sex ?? "", country: f.country ?? "", region: f.region ?? "", city: f.city ?? "",
  placeId: f.placeId ?? "", formattedAddress: f.formattedAddress ?? "", latitude: f.latitude?.toString() ?? "", longitude: f.longitude?.toString() ?? "",
  coordinatesSource: f.coordinatesSource ?? "", timezone: f.timezone, currentResidence: f.currentResidence ?? "", interests: f.interests, preferredLanguage: f.preferredLanguage, reportDepth: f.reportDepth,
});
