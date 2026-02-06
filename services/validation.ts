import { supabase } from '@/db/supabase';
import type { ValidationEvent, ValidationResolver, ValidationType } from '@/types';

// Search validation events (sports, weather, etc.)
export async function searchValidationEvents(
  query: string,
  validationType: ValidationType
): Promise<{ data: any[] | null; error: any }> {
  try {
    const { data, error } = await supabase.functions.invoke('search-validation-events', {
      body: { query, validation_type: validationType }
    });

    if (error) throw error;
    return { data: data?.matches || [], error: null };
  } catch (error) {
    console.error('Failed to search validation events:', error);
    return { data: null, error };
  }
}

// Verify event match
export async function verifyEventMatch(
  eventData: any,
  validationType: ValidationType
): Promise<{ data: any | null; error: any }> {
  try {
    const { data, error } = await supabase.functions.invoke('verify-event-match', {
      body: { event_data: eventData, validation_type: validationType }
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Failed to verify event match:', error);
    return { data: null, error };
  }
}

// Fetch resolver sources
export async function fetchResolverSources(
  eventId: string,
  validationType: ValidationType
): Promise<{ data: ValidationResolver[] | null; error: any }> {
  try {
    const { data, error } = await supabase.functions.invoke('fetch-resolver-sources', {
      body: { event_id: eventId, validation_type: validationType }
    });

    if (error) throw error;
    return { data: data?.resolvers || [], error: null };
  } catch (error) {
    console.error('Failed to fetch resolver sources:', error);
    return { data: null, error };
  }
}

// Create validation event
export async function createValidationEvent(
  eventData: Partial<ValidationEvent>
): Promise<{ data: ValidationEvent | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from('validation_events')
      .insert(eventData as any)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Failed to create validation event:', error);
    return { data: null, error };
  }
}

// Create validation resolver
export async function createValidationResolver(
  resolverData: Partial<ValidationResolver>
): Promise<{ data: ValidationResolver | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from('validation_resolvers')
      .insert(resolverData as any)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Failed to create validation resolver:', error);
    return { data: null, error };
  }
}

// Get validation event with resolvers
export async function getValidationEventWithResolvers(
  eventId: string
): Promise<{ data: any | null; error: any }> {
  try {
    const { data, error } = await supabase.rpc('get_validation_event_with_resolvers', {
      p_event_id: eventId
    } as any);

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Failed to get validation event:', error);
    return { data: null, error };
  }
}

// Check duplicate validation event
export async function checkDuplicateValidationEvent(
  externalId: string,
  source: string,
  scheduledTime: string
): Promise<{ data: boolean; error: any }> {
  try {
    const { data, error } = await supabase.rpc('check_duplicate_validation_event', {
      p_external_id: externalId,
      p_source: source,
      p_scheduled_time: scheduledTime
    } as any);

    if (error) throw error;
    return { data: data || false, error: null };
  } catch (error) {
    console.error('Failed to check duplicate validation event:', error);
    return { data: false, error };
  }
}

// Create validation log
export async function createValidationLog(
  logData: {
    bet_id: string;
    validation_event_id?: string;
    action: string;
    status: 'success' | 'failure' | 'warning';
    message?: string;
    details?: Record<string, any>;
  }
): Promise<{ error: any }> {
  try {
    const { error } = await supabase
      .from('validation_logs')
      .insert(logData as any);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Failed to create validation log:', error);
    return { error };
  }
}