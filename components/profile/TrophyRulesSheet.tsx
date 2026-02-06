import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Info, Trophy, Lightbulb } from 'lucide-react';

export function TrophyRulesSheet() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground">
          <Info className="w-3 h-3 mr-1" />
          How trophies work
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[80vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl gradient-text">Trophy System</SheetTitle>
          <SheetDescription>
            Earn trophies by taking risks and winning difficult bets
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Roller Trophies */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-secondary" />
              <h3 className="text-xl font-bold text-secondary">Roller Trophies (Risk-Based)</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Bigger bets = more trophies. Reward for taking financial risks.
            </p>
            <div className="bg-card border border-border rounded-lg p-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-muted-foreground">Money Bet</th>
                    <th className="text-right py-2 text-muted-foreground">Trophies</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="py-2">Any bet</td>
                    <td className="text-right font-medium text-secondary">+1</td>
                  </tr>
                  <tr>
                    <td className="py-2">$10+</td>
                    <td className="text-right font-medium text-secondary">+3</td>
                  </tr>
                  <tr>
                    <td className="py-2">$25+</td>
                    <td className="text-right font-medium text-secondary">+5</td>
                  </tr>
                  <tr>
                    <td className="py-2">$50+</td>
                    <td className="text-right font-medium text-secondary">+8</td>
                  </tr>
                  <tr>
                    <td className="py-2">$100+</td>
                    <td className="text-right font-medium text-secondary">+12</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Sharp Trophies */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-bold text-primary">Sharp Trophies (Odds-Based)</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Harder odds = more trophies. Reward for winning difficult bets.
            </p>
            <div className="bg-card border border-border rounded-lg p-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-muted-foreground">Win Probability</th>
                    <th className="text-right py-2 text-muted-foreground">Trophies</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="py-2">1% odds</td>
                    <td className="text-right font-medium text-primary">+15</td>
                  </tr>
                  <tr>
                    <td className="py-2">2% odds</td>
                    <td className="text-right font-medium text-primary">+12</td>
                  </tr>
                  <tr>
                    <td className="py-2">5% odds</td>
                    <td className="text-right font-medium text-primary">+8</td>
                  </tr>
                  <tr>
                    <td className="py-2">10% odds</td>
                    <td className="text-right font-medium text-primary">+5</td>
                  </tr>
                  <tr>
                    <td className="py-2">20% odds</td>
                    <td className="text-right font-medium text-primary">+3</td>
                  </tr>
                  <tr>
                    <td className="py-2">50%+ odds</td>
                    <td className="text-right font-medium text-primary">+1</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* How it Works */}
          <div className="bg-muted/50 border border-border rounded-lg p-4 space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-muted-foreground" />
              How It Works
            </h4>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              <li>Roller trophies are awarded when you place a bet (based on amount)</li>
              <li>Sharp trophies are awarded when you WIN a bet (based on difficulty)</li>
              <li>Both trophy types contribute to your overall ranking</li>
              <li>Higher Broameter score unlocks better deals in the Shop</li>
            </ul>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
