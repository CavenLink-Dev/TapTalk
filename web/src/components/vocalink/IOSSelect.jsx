/**
 * IOSSelect — a refined native <select> styled like iOS form pickers.
 * Compact (h-9), rounded-xl, with a chevron indicator.
 */
import { ChevronDown } from 'lucide-react';

export default function IOSSelect({ value, onChange, options, label, className = '', icon: Icon, ...rest }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.08em]">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        )}
        <select
          value={value}
          onChange={onChange}
          className={`
            ios-press w-full h-9 ${Icon ? 'pl-9' : 'pl-3'} pr-8
            rounded-xl border border-input bg-card
            text-foreground text-[13px] font-medium
            appearance-none cursor-pointer
            focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/40
            hover:border-primary/40 transition-colors
          `}
          {...rest}
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
      </div>
    </div>
  );
}