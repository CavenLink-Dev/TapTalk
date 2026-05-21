import { Bell, Sun, Moon, Search } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function TopBar({ title, subtitle }) {
  const { theme, toggleTheme } = useTheme();
  const [alerts] = useState(2);

  return (
    <header className="h-14 border-b border-border bg-card/80 backdrop-blur-sm flex items-center justify-between px-6 sticky top-0 z-40">
      <div>
        <h1 className="text-base font-semibold text-foreground leading-tight">{title}</h1>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input placeholder="Search participants..." className="pl-8 h-8 w-56 text-xs bg-muted border-none" />
        </div>

        <Button variant="ghost" size="icon" className="relative h-8 w-8" onClick={() => {}}>
          <Bell className="w-4 h-4" />
          {alerts > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
              {alerts}
            </span>
          )}
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
      </div>
    </header>
  );
}