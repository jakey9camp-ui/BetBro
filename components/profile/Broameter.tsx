interface BroameterProps {
  score: number;
  maxScore?: number;
}

export function Broameter({ score, maxScore = 1000 }: BroameterProps) {
  const percentage = Math.min((score / maxScore) * 100, 100);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-semibold">Broameter</span>
        <span className="text-sm font-bold text-primary">{score}</span>
      </div>
      <div className="relative h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
