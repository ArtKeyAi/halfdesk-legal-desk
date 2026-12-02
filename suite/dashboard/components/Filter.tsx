// A filter above a table: one choice field, with "Any …" to clear it.
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@halfdesk/dashboard';

export function Filter({ label, value, onChange, options, className = 'w-40' }: { label: string; value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }>; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{`Any ${label.toLowerCase()}`}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
