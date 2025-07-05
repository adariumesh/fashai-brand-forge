import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MapPin, Navigation, Check } from 'lucide-react';

interface AddressSuggestion {
  id: string;
  display_name: string;
  address: {
    house_number?: string;
    road?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
  lat: string;
  lon: string;
}

interface AddressAutocompleteProps {
  onAddressSelect: (address: {
    address1: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  }) => void;
  placeholder?: string;
  initialValue?: string;
}

export const AddressAutocomplete = ({ 
  onAddressSelect, 
  placeholder = "Start typing your address...",
  initialValue = ""
}: AddressAutocompleteProps) => {
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);
  
  const debounceRef = useRef<NodeJS.Timeout>();
  const inputRef = useRef<HTMLInputElement>(null);

  // Detect user's location
  const handleUseCurrentLocation = () => {
    setUseCurrentLocation(true);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            setIsLoading(true);
            
            // Use Nominatim reverse geocoding (free OpenStreetMap service)
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`
            );
            
            if (response.ok) {
              const data = await response.json();
              
              if (data.address) {
                const address = {
                  address1: `${data.address.house_number || ''} ${data.address.road || ''}`.trim(),
                  city: data.address.city || data.address.town || data.address.village || '',
                  state: data.address.state || '',
                  zipCode: data.address.postcode || '',
                  country: data.address.country_code?.toUpperCase() || 'US'
                };
                
                setQuery(data.display_name);
                onAddressSelect(address);
              }
            }
          } catch (error) {
            console.error('Reverse geocoding failed:', error);
          } finally {
            setIsLoading(false);
            setUseCurrentLocation(false);
          }
        },
        (error) => {
          console.error('Geolocation failed:', error);
          setUseCurrentLocation(false);
        }
      );
    }
  };

  // Debounced address search
  useEffect(() => {
    if (query.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      try {
        setIsLoading(true);
        
        // Use Nominatim geocoding API (free)
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`
        );
        
        if (response.ok) {
          const data: AddressSuggestion[] = await response.json();
          
          // Filter for US addresses and format properly
          const usAddresses = data.filter(item => 
            item.address?.country?.toLowerCase().includes('united states') ||
            item.address?.country_code === 'us'
          );
          
          setSuggestions(usAddresses.slice(0, 5));
          setShowSuggestions(true);
          setSelectedIndex(-1);
        }
      } catch (error) {
        console.error('Address search failed:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  const handleSuggestionSelect = (suggestion: AddressSuggestion) => {
    const address = {
      address1: `${suggestion.address.house_number || ''} ${suggestion.address.road || ''}`.trim(),
      city: suggestion.address.city || suggestion.address.town || suggestion.address.village || '',
      state: suggestion.address.state || '',
      zipCode: suggestion.address.postcode || '',
      country: 'US'
    };

    setQuery(suggestion.display_name);
    onAddressSelect(address);
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          handleSuggestionSelect(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  return (
    <div className="relative">
      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              type="text"
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              className="bg-white pl-10"
            />
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-promptheos-muted-blue" />
          </div>
          
          <Button
            type="button"
            variant="outline"
            onClick={handleUseCurrentLocation}
            disabled={useCurrentLocation || isLoading}
            className="px-3 flex-shrink-0"
            title="Use current location"
          >
            {useCurrentLocation ? (
              <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-promptheos-charcoal"></div>
            ) : (
              <Navigation className="w-4 h-4" />
            )}
          </Button>
        </div>

        {isLoading && !useCurrentLocation && (
          <div className="text-xs text-promptheos-muted-blue flex items-center gap-1">
            <div className="animate-spin rounded-full h-3 w-3 border-t border-b border-promptheos-gold"></div>
            Searching addresses...
          </div>
        )}
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto border-promptheos-gold/20">
          <div className="p-2">
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion.id || index}
                type="button"
                onClick={() => handleSuggestionSelect(suggestion)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  index === selectedIndex
                    ? 'bg-promptheos-gold/10 border border-promptheos-gold/30'
                    : 'hover:bg-promptheos-gold/5'
                }`}
              >
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-promptheos-gold flex-shrink-0 mt-1" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-promptheos-charcoal truncate">
                      {suggestion.address.house_number} {suggestion.address.road}
                    </div>
                    <div className="text-xs text-promptheos-muted-blue truncate">
                      {suggestion.address.city}, {suggestion.address.state} {suggestion.address.postcode}
                    </div>
                  </div>
                  {index === selectedIndex && (
                    <Check className="w-4 h-4 text-promptheos-gold flex-shrink-0" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* No suggestions message */}
      {showSuggestions && suggestions.length === 0 && query.length >= 3 && !isLoading && (
        <Card className="absolute top-full left-0 right-0 z-50 mt-1 border-promptheos-gold/20">
          <div className="p-4 text-center text-sm text-promptheos-muted-blue">
            No addresses found. Try a different search or use current location.
          </div>
        </Card>
      )}
    </div>
  );
};
