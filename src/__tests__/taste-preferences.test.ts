/**
 * Property-based tests for taste preference persistence
 * Feature: farsan-hunter, Property 2: Taste preference persistence
 * Validates: Requirements 1.3
 */

import fc from 'fast-check';
import { TasteProfileService, TastePreferences } from '@/lib/taste-profile';

// Mock user object for testing
const createMockUser = (tasteProfile?: TastePreferences) => ({
  id: 'test-user-id',
  publicMetadata: tasteProfile ? { tasteProfile } : {},
  privateMetadata: {},
});

// Helper to generate valid dates
const validDateArbitrary = () => fc.integer({ min: 1577836800000, max: 1924992000000 }).map(timestamp => new Date(timestamp).toISOString());

describe('Taste Preference Persistence Property Tests', () => {
  
  // Property 2: Taste preference persistence
  test('Property 2: All valid taste preferences should be correctly stored and retrieved', () => {
    fc.assert(
      fc.property(
        // Generate valid taste preferences
        fc.record({
          spiceLevel: fc.constantFrom('mild', 'medium', 'spicy', 'extra-spicy'),
          texturePreference: fc.constantFrom('crunchy', 'soft', 'mixed'),
          dietaryRestrictions: fc.array(
            fc.constantFrom('vegetarian', 'vegan', 'jain', 'no-onion-garlic', 'gluten-free', 'none'),
            { minLength: 0, maxLength: 6 }
          ),
          favoriteCategories: fc.array(
            fc.constantFrom('dhokla', 'fafda-jalebi', 'thali', 'street-chaat', 'sweets', 'snacks'),
            { minLength: 0, maxLength: 6 }
          ),
          completedAt: validDateArbitrary()
        }),
        (preferences) => {
          // Create a mock user with the taste profile
          const mockUser = createMockUser(preferences);
          
          // Test that we can retrieve the exact same preferences
          const retrievedProfile = TasteProfileService.getTasteProfile(mockUser);
          
          // Should not be null
          expect(retrievedProfile).not.toBeNull();
          
          if (retrievedProfile) {
            // All properties should match exactly
            expect(retrievedProfile.spiceLevel).toBe(preferences.spiceLevel);
            expect(retrievedProfile.texturePreference).toBe(preferences.texturePreference);
            expect(retrievedProfile.dietaryRestrictions).toEqual(preferences.dietaryRestrictions);
            expect(retrievedProfile.favoriteCategories).toEqual(preferences.favoriteCategories);
            expect(retrievedProfile.completedAt).toBe(preferences.completedAt);
          }
          
          return true;
        }
      ),
      { 
        numRuns: 100,
        verbose: true
      }
    );
  });

  // Property 3: Empty or null metadata should return null profile
  test('Property 3: Users without taste profile metadata should return null', () => {
    fc.assert(
      fc.property(
        // Generate various empty/null metadata scenarios
        fc.oneof(
          fc.constant(null),
          fc.constant(undefined),
          fc.constant({}),
          fc.constant({ publicMetadata: {} }),
          fc.constant({ publicMetadata: null }),
          fc.constant({ privateMetadata: {} })
        ),
        (userData) => {
          const mockUser = userData || {};
          const retrievedProfile = TasteProfileService.getTasteProfile(mockUser);
          
          // Should always return null for users without taste profile
          expect(retrievedProfile).toBeNull();
          
          // hasTasteProfile should return false
          expect(TasteProfileService.hasTasteProfile(mockUser)).toBe(false);
          
          return true;
        }
      ),
      { 
        numRuns: 50
      }
    );
  });

  // Property 4: Recommendations should be consistent for same preferences
  test('Property 4: Same taste preferences should generate consistent recommendations', () => {
    fc.assert(
      fc.property(
        fc.record({
          spiceLevel: fc.constantFrom('mild', 'medium', 'spicy', 'extra-spicy'),
          texturePreference: fc.constantFrom('crunchy', 'soft', 'mixed'),
          dietaryRestrictions: fc.array(
            fc.constantFrom('vegetarian', 'vegan', 'jain', 'no-onion-garlic', 'gluten-free', 'none'),
            { minLength: 0, maxLength: 3 }
          ),
          favoriteCategories: fc.array(
            fc.constantFrom('dhokla', 'fafda-jalebi', 'thali', 'street-chaat', 'sweets', 'snacks'),
            { minLength: 1, maxLength: 4 }
          ),
          completedAt: validDateArbitrary()
        }),
        (preferences) => {
          // Get recommendations multiple times
          const recommendations1 = TasteProfileService.getRecommendations(preferences);
          const recommendations2 = TasteProfileService.getRecommendations(preferences);
          const recommendations3 = TasteProfileService.getRecommendations(preferences);
          
          // Should be consistent (same recommendations each time)
          expect(recommendations1).toEqual(recommendations2);
          expect(recommendations2).toEqual(recommendations3);
          
          // Should return an array
          expect(Array.isArray(recommendations1)).toBe(true);
          
          // Should have at least one recommendation for valid preferences
          expect(recommendations1.length).toBeGreaterThan(0);
          
          // All recommendations should be strings
          recommendations1.forEach(rec => {
            expect(typeof rec).toBe('string');
            expect(rec.length).toBeGreaterThan(0);
          });
          
          return true;
        }
      ),
      { 
        numRuns: 75
      }
    );
  });

  // Property 5: Dietary filters should correctly extract non-none restrictions
  test('Property 5: Dietary filters should exclude "none" and return valid restrictions', () => {
    fc.assert(
      fc.property(
        fc.record({
          spiceLevel: fc.constantFrom('mild', 'medium', 'spicy', 'extra-spicy'),
          texturePreference: fc.constantFrom('crunchy', 'soft', 'mixed'),
          dietaryRestrictions: fc.array(
            fc.constantFrom('vegetarian', 'vegan', 'jain', 'no-onion-garlic', 'gluten-free', 'none'),
            { minLength: 0, maxLength: 6 }
          ),
          favoriteCategories: fc.array(fc.string(), { minLength: 0, maxLength: 3 }),
          completedAt: validDateArbitrary()
        }),
        (preferences) => {
          const filters = TasteProfileService.getDietaryFilters(preferences);
          
          // Should be an array
          expect(Array.isArray(filters)).toBe(true);
          
          // Should not contain "none"
          expect(filters).not.toContain('none');
          
          // Should only contain valid dietary restrictions (excluding "none")
          const validRestrictions = preferences.dietaryRestrictions.filter(r => r !== 'none');
          expect(filters).toEqual(validRestrictions);
          
          // All items should be strings
          filters.forEach(filter => {
            expect(typeof filter).toBe('string');
          });
          
          return true;
        }
      ),
      { 
        numRuns: 100
      }
    );
  });

  // Property 6: Profile completeness check should be accurate
  test('Property 6: hasTasteProfile should accurately detect complete profiles', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // Complete profile
          fc.record({
            spiceLevel: fc.constantFrom('mild', 'medium', 'spicy', 'extra-spicy'),
            texturePreference: fc.constantFrom('crunchy', 'soft', 'mixed'),
            dietaryRestrictions: fc.array(fc.string()),
            favoriteCategories: fc.array(fc.string()),
            completedAt: validDateArbitrary()
          }),
          // Incomplete profile (missing completedAt)
          fc.record({
            spiceLevel: fc.constantFrom('mild', 'medium', 'spicy', 'extra-spicy'),
            texturePreference: fc.constantFrom('crunchy', 'soft', 'mixed'),
            dietaryRestrictions: fc.array(fc.string()),
            favoriteCategories: fc.array(fc.string())
          })
        ),
        (profileData) => {
          const hasCompletedAt = 'completedAt' in profileData;
          const mockUser = createMockUser(profileData as TastePreferences);
          
          const hasProfile = TasteProfileService.hasTasteProfile(mockUser);
          
          // Should return true only if completedAt is present
          expect(hasProfile).toBe(hasCompletedAt);
          
          return true;
        }
      ),
      { 
        numRuns: 100
      }
    );
  });
});