import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Loader2 } from 'lucide-react';
import { useSuggestPitStop } from '../hooks/useQueries';
import { toast } from 'sonner';
import { Variant_gasStation_scenicView_restArea_restaurant } from '../backend';

interface PitStopSuggestionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  squadId: string;
  location: { lat: number; lng: number };
}

export default function PitStopSuggestionDialog({
  open,
  onOpenChange,
  squadId,
  location,
}: PitStopSuggestionDialogProps) {
  const [name, setName] = useState('');
  const [stopType, setStopType] = useState<Variant_gasStation_scenicView_restArea_restaurant>(
    Variant_gasStation_scenicView_restArea_restaurant.gasStation
  );
  const [customLat, setCustomLat] = useState(location.lat.toString());
  const [customLng, setCustomLng] = useState(location.lng.toString());
  const suggestMutation = useSuggestPitStop();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter a name for the pit-stop');
      return;
    }

    if (!squadId) {
      toast.error('No squad selected. Please join a squad first.');
      return;
    }

    const lat = parseFloat(customLat);
    const lng = parseFloat(customLng);

    if (isNaN(lat) || isNaN(lng)) {
      toast.error('Invalid coordinates. Please enter valid numbers.');
      return;
    }

    try {
      await suggestMutation.mutateAsync({
        squadId,
        location: { lat, lng },
        details: {
          name: name.trim(),
          stopType,
        },
      });

      toast.success('Pit-stop suggested!', {
        description: 'Your squad members can now vote on this suggestion.',
        duration: 4000,
      });

      // Reset form and close dialog
      setName('');
      setStopType(Variant_gasStation_scenicView_restArea_restaurant.gasStation);
      onOpenChange(false);
    } catch (error: any) {
      console.error('Suggestion error:', error);
      toast.error('Failed to submit suggestion. Please try again.');
    }
  };

  const getStopTypeLabel = (type: Variant_gasStation_scenicView_restArea_restaurant) => {
    switch (type) {
      case Variant_gasStation_scenicView_restArea_restaurant.gasStation:
        return '⛽ Gas Station';
      case Variant_gasStation_scenicView_restArea_restaurant.restaurant:
        return '🍽️ Restaurant';
      case Variant_gasStation_scenicView_restArea_restaurant.restArea:
        return '🅿️ Rest Area';
      case Variant_gasStation_scenicView_restArea_restaurant.scenicView:
        return '🏞️ Scenic View';
      default:
        return 'Pit Stop';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Suggest Pit-Stop
          </DialogTitle>
          <DialogDescription>
            Add a pit-stop suggestion for your squad to vote on.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Pit-Stop Name *</Label>
            <Input
              id="name"
              placeholder="e.g., Shell Gas Station, Sunset Viewpoint"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-12 text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stopType">Type</Label>
            <Select
              value={stopType}
              onValueChange={(value) => setStopType(value as Variant_gasStation_scenicView_restArea_restaurant)}
            >
              <SelectTrigger id="stopType" className="h-12 text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={Variant_gasStation_scenicView_restArea_restaurant.gasStation}>
                  {getStopTypeLabel(Variant_gasStation_scenicView_restArea_restaurant.gasStation)}
                </SelectItem>
                <SelectItem value={Variant_gasStation_scenicView_restArea_restaurant.restaurant}>
                  {getStopTypeLabel(Variant_gasStation_scenicView_restArea_restaurant.restaurant)}
                </SelectItem>
                <SelectItem value={Variant_gasStation_scenicView_restArea_restaurant.restArea}>
                  {getStopTypeLabel(Variant_gasStation_scenicView_restArea_restaurant.restArea)}
                </SelectItem>
                <SelectItem value={Variant_gasStation_scenicView_restArea_restaurant.scenicView}>
                  {getStopTypeLabel(Variant_gasStation_scenicView_restArea_restaurant.scenicView)}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lat">Latitude</Label>
              <Input
                id="lat"
                type="number"
                step="any"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                className="h-12 text-base"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lng">Longitude</Label>
              <Input
                id="lng"
                type="number"
                step="any"
                value={customLng}
                onChange={(e) => setCustomLng(e.target.value)}
                className="h-12 text-base"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={suggestMutation.isPending}
              className="h-12"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={suggestMutation.isPending} className="h-12">
              {suggestMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Suggestion
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
