import { useState } from 'react';
import { Label } from './label';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { Button } from './button';

interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  presetColors?: string[];
}

const DEFAULT_PRESETS = [
  '#FF3BBE', // BetBro Pink
  '#2BFF88', // BetBro Green
  '#8A4DFF', // Unicorn Purple
  '#36E6FF', // Cyan
  '#FF6B35', // Orange
  '#F72585', // Magenta
  '#4CC9F0', // Sky Blue
  '#7209B7', // Purple
  '#3A0CA3', // Indigo
  '#06FFA5', // Mint
  '#FFD60A', // Yellow
  '#FF006E', // Hot Pink
];

export function ColorPicker({ label, value, onChange, presetColors = DEFAULT_PRESETS }: ColorPickerProps) {
  const [inputValue, setInputValue] = useState(value);
  const [isOpen, setIsOpen] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // Validate hex color
    if (/^#[0-9A-Fa-f]{6}$/.test(newValue)) {
      onChange(newValue);
    }
  };

  const handlePresetClick = (color: string) => {
    setInputValue(color);
    onChange(color);
    setIsOpen(false);
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="w-12 h-10 p-0 border-2"
              style={{ backgroundColor: value }}
            >
              <span className="sr-only">Pick color</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">Preset Colors</Label>
                <div className="grid grid-cols-6 gap-2 mt-2">
                  {presetColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="w-8 h-8 rounded border-2 border-border hover:border-primary transition-colors"
                      style={{ backgroundColor: color }}
                      onClick={() => handlePresetClick(color)}
                      title={color}
                    />
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Custom Color</Label>
                <Input
                  type="color"
                  value={value}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    onChange(e.target.value);
                  }}
                  className="w-full h-10 mt-2"
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>
        <Input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder="#FF3BBE"
          className="flex-1 font-mono"
          maxLength={7}
        />
      </div>
      {inputValue && !/^#[0-9A-Fa-f]{6}$/.test(inputValue) && (
        <p className="text-xs text-destructive">Invalid hex color format</p>
      )}
    </div>
  );
}
