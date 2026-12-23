"use client";
import { cn } from "@/lib/utils";
import { valueText } from "./Line";

const words = (part: string) => part.replaceAll("_", " ");

/** "America/New_York" goes under America as "New York". Zones without a region go under Other. */
function byRegion(timezones: string[]): [string, { zone: string; place: string }[]][] {
  const regions = new Map<string, { zone: string; place: string }[]>();
  for (const zone of timezones) {
    const [region, ...rest] = zone.split("/");
    const name = rest.length > 0 ? region : "Other";
    const place = rest.length > 0 ? rest.reverse().map(words).join(", ") : zone;
    regions.set(name, [...(regions.get(name) ?? []), { zone, place }]);
  }
  return [...regions];
}

/** The browser's own list: 400 places, and typing the first letters jumps to one. */
export function TimezoneSelect({
  timezones, value, onChange, ...control
}: {
  timezones: string[];
  value: string;
  onChange: (zone: string) => void;
} & Omit<React.ComponentProps<"select">, "onChange" | "value">) {
  return (
    <select
      {...control}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={cn(valueText, "field-sizing-content max-w-full cursor-pointer appearance-none truncate [text-align-last:right] [&_*]:bg-popover [&_*]:text-base")}
    >
      {byRegion(timezones).map(([region, places]) => (
        <optgroup key={region} label={region}>
          {places.map(({ zone, place }) => (
            <option key={zone} value={zone}>
              {place}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
