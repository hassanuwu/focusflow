"use client";
import { ChevronDown } from "lucide-react";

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
    <span className="relative block">
      <select
        {...control}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none truncate rounded-lg border border-input bg-transparent pr-8 pl-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:h-9 md:text-sm dark:bg-input/30 [&_*]:bg-popover"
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
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </span>
  );
}
