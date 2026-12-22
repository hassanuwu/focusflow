"use client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SubjectDot } from "./SubjectDot";

export type SubjectOption = { id: string; name: string; color: string };
const NONE = "none";

export function SubjectSelect({
  id, subjects, value, onChange,
}: {
  id: string;
  subjects: SubjectOption[];
  value: string | null;
  onChange: (subjectId: string | null) => void;
}) {
  return (
    <Select value={value ?? NONE} onValueChange={(next) => onChange(next === NONE ? null : next)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No subject</SelectItem>
        {subjects.map((subject) => (
          <SelectItem key={subject.id} value={subject.id}>
            <SubjectDot color={subject.color} />
            {subject.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
