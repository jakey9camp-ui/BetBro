-- Create deals table for shop
CREATE TYPE deal_category AS ENUM ('sporting_events', 'flights', 'hotels', 'airbnb', 'entertainment', 'dining', 'lifestyle');

CREATE TABLE deals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  category deal_category NOT NULL,
  image_url TEXT,
  original_price NUMERIC NOT NULL,
  discounted_price NUMERIC NOT NULL,
  discount_percentage INTEGER,
  min_bro_meter INTEGER DEFAULT 0 CHECK (min_bro_meter >= 0 AND min_bro_meter <= 1000),
  partner_name TEXT,
  partner_logo_url TEXT,
  redemption_url TEXT,
  terms TEXT,
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  stock_available INTEGER,
  times_redeemed INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deal redemptions table
CREATE TABLE deal_redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ DEFAULT NOW(),
  redemption_code TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'used', 'expired')),
  UNIQUE(deal_id, user_id)
);

-- Indexes
CREATE INDEX idx_deals_category ON deals(category);
CREATE INDEX idx_deals_min_bro_meter ON deals(min_bro_meter);
CREATE INDEX idx_deals_active ON deals(is_active);
CREATE INDEX idx_deal_redemptions_user ON deal_redemptions(user_id);
CREATE INDEX idx_deal_redemptions_deal ON deal_redemptions(deal_id);

-- RLS Policies
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active deals" ON deals
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage deals" ON deals
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view own redemptions" ON deal_redemptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can redeem deals" ON deal_redemptions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_deals_updated_at BEFORE UPDATE ON deals FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Insert sample deals
INSERT INTO deals (title, description, category, image_url, original_price, discounted_price, discount_percentage, min_bro_meter, partner_name, redemption_url, valid_until, stock_available) VALUES
  ('NBA Finals Tickets', 'Premium seats for NBA Finals Game 5. Experience the championship live!', 'sporting_events', 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800', 500, 350, 30, 750, 'NBA Official', 'https://nba.com', NOW() + INTERVAL '30 days', 50),
  ('Super Bowl LVIII Package', 'All-inclusive Super Bowl experience with hotel and pre-game party', 'sporting_events', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800', 2500, 1750, 30, 850, 'NFL Events', 'https://nfl.com', NOW() + INTERVAL '60 days', 20),
  ('Round Trip to Tokyo', 'Business class flights to Tokyo with lounge access', 'flights', 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800', 3000, 2100, 30, 700, 'SkyMiles', 'https://skymiles.com', NOW() + INTERVAL '90 days', 100),
  ('European Getaway', 'Round trip to Paris, Rome, or Barcelona', 'flights', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800', 1200, 840, 30, 600, 'AirTravel', 'https://airtravel.com', NOW() + INTERVAL '90 days', 150),
  ('Luxury Resort Stay', '5-night stay at 5-star beach resort in Maldives', 'hotels', 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800', 4000, 2800, 30, 800, 'Luxury Resorts', 'https://luxuryresorts.com', NOW() + INTERVAL '120 days', 30),
  ('City Hotel Package', '3 nights in premium downtown hotel with breakfast', 'hotels', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', 600, 420, 30, 500, 'CityStay', 'https://citystay.com', NOW() + INTERVAL '90 days', 200),
  ('Beachfront Villa', 'Entire beachfront villa for 7 nights, sleeps 8', 'airbnb', 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800', 3500, 2450, 30, 750, 'Airbnb Luxe', 'https://airbnb.com', NOW() + INTERVAL '120 days', 15),
  ('Mountain Cabin Retreat', 'Cozy cabin in the mountains, perfect for skiing', 'airbnb', 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?w=800', 1500, 1050, 30, 600, 'Airbnb', 'https://airbnb.com', NOW() + INTERVAL '90 days', 40),
  ('UFC Fight Night VIP', 'VIP tickets to UFC Fight Night with meet & greet', 'sporting_events', 'https://images.unsplash.com/photo-1555597673-b21d5c935865?w=800', 800, 560, 30, 700, 'UFC', 'https://ufc.com', NOW() + INTERVAL '45 days', 60),
  ('Concert Festival Pass', '3-day pass to major music festival with backstage access', 'entertainment', 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800', 450, 315, 30, 650, 'LiveNation', 'https://livenation.com', NOW() + INTERVAL '60 days', 100),
  ('Fine Dining Experience', 'Michelin-star restaurant tasting menu for two', 'dining', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800', 400, 280, 30, 550, 'OpenTable', 'https://opentable.com', NOW() + INTERVAL '60 days', 80),
  ('Spa Day Package', 'Full day spa treatment with massage and facial', 'lifestyle', 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800', 300, 210, 30, 500, 'Spa Luxe', 'https://spaluxe.com', NOW() + INTERVAL '90 days', 120);
