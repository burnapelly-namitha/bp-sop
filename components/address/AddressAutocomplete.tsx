"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import usePlacesAutocomplete, {
  getGeocode,
  getLatLng,
} from "use-places-autocomplete";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MapPin, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface AddressResult {
  address: string;
  city: string;
  state: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  formattedAddress: string;
}

interface AddressAutocompleteProps {
  onAddressSelect: (result: AddressResult) => void;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// Parse address components from Google Places result
function parseAddressComponents(
  addressComponents: google.maps.GeocoderAddressComponent[]
): { address: string; city: string; state: string; country: string } {
  let streetNumber = "";
  let route = "";
  let city = "";
  let state = "";
  let country = "";

  for (const component of addressComponents) {
    const types = component.types;

    if (types.includes("street_number")) {
      streetNumber = component.long_name;
    }
    if (types.includes("route")) {
      route = component.long_name;
    }
    if (types.includes("locality")) {
      city = component.long_name;
    }
    if (types.includes("administrative_area_level_1")) {
      state = component.short_name;
    }
    if (types.includes("country")) {
      country = component.long_name;
    }
  }

  const address = streetNumber ? `${streetNumber} ${route}` : route;

  return { address, city, state, country };
}

export function AddressAutocomplete({
  onAddressSelect,
  defaultValue = "",
  placeholder = "Enter address...",
  disabled = false,
  className,
}: AddressAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    ready,
    value,
    suggestions: { status, data },
    setValue,
    clearSuggestions,
  } = usePlacesAutocomplete({
    requestOptions: {
      types: ["address"],
    },
    debounce: 300,
    defaultValue,
  });

  // Determine if the API is available
  const isApiAvailable = ready;

  const handleSelect = useCallback(
    async (description: string, placeId: string) => {
      setIsLoadingDetails(true);
      setValue(description, false);
      clearSuggestions();
      setOpen(false);

      try {
        const results = await getGeocode({ placeId });
        const { lat, lng } = await getLatLng(results[0]);
        const components = parseAddressComponents(results[0].address_components);

        onAddressSelect({
          ...components,
          coordinates: { lat, lng },
          formattedAddress: description,
        });
      } catch (error) {
        console.error("Error getting place details:", error);
      } finally {
        setIsLoadingDetails(false);
      }
    },
    [setValue, clearSuggestions, onAddressSelect]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setValue(e.target.value);
      if (e.target.value.length > 0) {
        setOpen(true);
      }
    },
    [setValue]
  );

  const handleClear = useCallback(() => {
    setValue("");
    clearSuggestions();
    inputRef.current?.focus();
  }, [setValue, clearSuggestions]);

  // If Google Maps API is not available, show a simple input
  if (!isApiAvailable) {
    return (
      <div className={cn("relative", className)}>
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="pl-9 pr-9"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          No autocomplete
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <Popover open={open && data.length > 0} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={value}
              onChange={handleInputChange}
              onFocus={() => data.length > 0 && setOpen(true)}
              placeholder={placeholder}
              disabled={disabled || isLoadingDetails}
              className="pl-9 pr-9"
            />
            {isLoadingDetails ? (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
            ) : value ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                onClick={handleClear}
              >
                <X className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 w-[var(--radix-popover-trigger-width)]"
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <Command>
            <CommandList>
              {status === "OK" && data.length > 0 ? (
                <CommandGroup>
                  {data.map((suggestion) => (
                    <CommandItem
                      key={suggestion.place_id}
                      value={suggestion.description}
                      onSelect={() =>
                        handleSelect(
                          suggestion.description,
                          suggestion.place_id
                        )
                      }
                      className="cursor-pointer"
                    >
                      <MapPin className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {suggestion.structured_formatting.main_text}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {suggestion.structured_formatting.secondary_text}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : status === "ZERO_RESULTS" ? (
                <CommandEmpty>No addresses found</CommandEmpty>
              ) : null}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
