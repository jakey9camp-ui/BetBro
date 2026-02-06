import type { ValidationType } from '@/types';

// Resolver provider interface
export interface ResolverProvider {
  name: string;
  type: 'sports' | 'weather' | 'other';
  description: string;
  reliability: 'high' | 'medium' | 'low';
  dataMethod: 'api' | 'web';
  supports: (validationType: ValidationType, eventData: any) => boolean;
  getResolverConfig: (eventData: any) => ResolverConfig;
}

export interface ResolverConfig {
  source_name: string;
  source_type: 'api' | 'web' | 'manual';
  description: string;
  reliability_rating: 'high' | 'medium' | 'low';
  data_method: string;
  endpoint_url?: string;
  config?: Record<string, any>;
}

// Sports resolver provider
export class SportsResolverProvider implements ResolverProvider {
  name = 'Sportradar';
  type: 'sports' = 'sports';
  description = 'Official sports data API';
  reliability: 'high' = 'high';
  dataMethod: 'api' = 'api';

  supports(validationType: ValidationType, eventData: any): boolean {
    return validationType === 'sports' && eventData?.league;
  }

  getResolverConfig(eventData: any): ResolverConfig {
    const league = eventData.league?.toUpperCase();
    return {
      source_name: `Sportradar ${league}`,
      source_type: 'api',
      description: `${league} official game data and final scores`,
      reliability_rating: 'high',
      data_method: 'API',
      endpoint_url: `https://api.sportradar.com/${league.toLowerCase()}/`,
      config: {
        league,
        external_id: eventData.external_id,
        game_id: eventData.game_id
      }
    };
  }
}

// Weather resolver provider - Official reports
export class WeatherOfficialResolverProvider implements ResolverProvider {
  name = 'Official Weather Report';
  type: 'weather' = 'weather';
  description = 'Official weather observation data';
  reliability: 'high' = 'high';
  dataMethod: 'web' = 'web';

  supports(validationType: ValidationType, eventData: any): boolean {
    return validationType === 'weather' && eventData?.location;
  }

  getResolverConfig(eventData: any): ResolverConfig {
    const location = eventData.location;
    return {
      source_name: `${location} Official Weather Report`,
      source_type: 'web',
      description: `Official weather observation data for ${location} (snowfall, temperature, etc.)`,
      reliability_rating: 'high',
      data_method: 'Official Website',
      endpoint_url: eventData.official_url,
      config: {
        location,
        metric: eventData.metric,
        time_window: eventData.time_window
      }
    };
  }
}

// Weather resolver provider - NWS
export class WeatherNWSResolverProvider implements ResolverProvider {
  name = 'National Weather Service';
  type: 'weather' = 'weather';
  description = 'US National Weather Service observation data';
  reliability: 'high' = 'high';
  dataMethod: 'api' = 'api';

  supports(validationType: ValidationType, eventData: any): boolean {
    return validationType === 'weather' && eventData?.location && eventData?.country === 'US';
  }

  getResolverConfig(eventData: any): ResolverConfig {
    return {
      source_name: 'National Weather Service',
      source_type: 'api',
      description: 'US National Weather Service nearby observation station data',
      reliability_rating: 'high',
      data_method: 'API',
      endpoint_url: 'https://api.weather.gov/',
      config: {
        location: eventData.location,
        coordinates: eventData.coordinates,
        metric: eventData.metric,
        time_window: eventData.time_window
      }
    };
  }
}

// Weather resolver provider - Open-Meteo
export class WeatherOpenMeteoResolverProvider implements ResolverProvider {
  name = 'Open-Meteo';
  type: 'weather' = 'weather';
  description = 'Open-source weather data API';
  reliability: 'medium' = 'medium';
  dataMethod: 'api' = 'api';

  supports(validationType: ValidationType, eventData: any): boolean {
    return validationType === 'weather' && eventData?.coordinates;
  }

  getResolverConfig(eventData: any): ResolverConfig {
    return {
      source_name: 'Open-Meteo',
      source_type: 'api',
      description: 'Historical weather data (backup data source)',
      reliability_rating: 'medium',
      data_method: 'API',
      endpoint_url: 'https://api.open-meteo.com/',
      config: {
        coordinates: eventData.coordinates,
        metric: eventData.metric,
        time_window: eventData.time_window
      }
    };
  }
}

// Resolver registry
export class ResolverRegistry {
  private providers: ResolverProvider[] = [];

  constructor() {
    // Register default providers
    this.registerProvider(new SportsResolverProvider());
    this.registerProvider(new WeatherOfficialResolverProvider());
    this.registerProvider(new WeatherNWSResolverProvider());
    this.registerProvider(new WeatherOpenMeteoResolverProvider());
  }

  registerProvider(provider: ResolverProvider): void {
    this.providers.push(provider);
  }

  getResolvers(validationType: ValidationType, eventData: any): ResolverConfig[] {
    return this.providers
      .filter(provider => provider.supports(validationType, eventData))
      .map(provider => provider.getResolverConfig(eventData));
  }

  getPrimaryResolver(validationType: ValidationType, eventData: any): ResolverConfig | null {
    const resolvers = this.getResolvers(validationType, eventData);
    // Return the resolver with highest reliability
    return resolvers.find(r => r.reliability_rating === 'high') || resolvers[0] || null;
  }

  getFallbackResolver(validationType: ValidationType, eventData: any): ResolverConfig | null {
    const resolvers = this.getResolvers(validationType, eventData);
    // Return the second resolver as backup
    return resolvers[1] || null;
  }
}

// Export singleton
export const resolverRegistry = new ResolverRegistry();