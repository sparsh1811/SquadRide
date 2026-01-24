import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ThumbsUp, ThumbsDown, MapPin, Clock, Users, CheckCircle2 } from 'lucide-react';
import { SharedPitStopSuggestion, PitStopStatus } from '../backend';
import { useVotePitStop } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { toast } from 'sonner';

interface PitStopVotingCardProps {
  suggestion: SharedPitStopSuggestion;
  totalMembers: number;
}

export default function PitStopVotingCard({ suggestion, totalMembers }: PitStopVotingCardProps) {
  const { identity } = useInternetIdentity();
  const voteMutation = useVotePitStop();
  const [isVoting, setIsVoting] = useState(false);
  const [previousStatus, setPreviousStatus] = useState(suggestion.status);

  const currentUserId = identity?.getPrincipal().toString();
  const hasVoted = suggestion.votes.some(([principal]) => principal.toString() === currentUserId);
  const userVote = suggestion.votes.find(([principal]) => principal.toString() === currentUserId)?.[1];
  
  const yesVotes = suggestion.votes.filter(([_, vote]) => vote).length;
  const noVotes = suggestion.votes.filter(([_, vote]) => !vote).length;
  const totalVotes = suggestion.votes.length;
  const votePercentage = totalMembers > 0 ? (yesVotes / totalMembers) * 100 : 0;
  const majorityReached = yesVotes > totalMembers / 2;

  // Detect when status changes to approved and show toast
  useEffect(() => {
    if (previousStatus !== PitStopStatus.approved && suggestion.status === PitStopStatus.approved) {
      toast.success('Route updated!', {
        description: `${suggestion.details.name} has been added to your squad route.`,
        duration: 5000,
      });
    }
    setPreviousStatus(suggestion.status);
  }, [suggestion.status, previousStatus, suggestion.details.name]);

  const handleVote = async (inFavor: boolean) => {
    if (isVoting || hasVoted) return;

    setIsVoting(true);
    try {
      await voteMutation.mutateAsync({
        suggestionId: suggestion.id,
        inFavor,
        squadId: suggestion.squadId,
      });
      toast.success('Vote recorded!', {
        description: `You voted ${inFavor ? 'yes' : 'no'} for ${suggestion.details.name}`,
      });
    } catch (error: any) {
      console.error('Vote error:', error);
      toast.error('Failed to record vote. Please try again.');
    } finally {
      setIsVoting(false);
    }
  };

  const getStopTypeLabel = () => {
    switch (suggestion.details.stopType) {
      case 'gasStation':
        return 'Gas Station';
      case 'restaurant':
        return 'Restaurant';
      case 'restArea':
        return 'Rest Area';
      case 'scenicView':
        return 'Scenic View';
      default:
        return 'Pit Stop';
    }
  };

  const getStopTypeColor = () => {
    switch (suggestion.details.stopType) {
      case 'gasStation':
        return 'bg-blue-500/20 text-blue-700 dark:text-blue-300';
      case 'restaurant':
        return 'bg-orange-500/20 text-orange-700 dark:text-orange-300';
      case 'restArea':
        return 'bg-green-500/20 text-green-700 dark:text-green-300';
      case 'scenicView':
        return 'bg-purple-500/20 text-purple-700 dark:text-purple-300';
      default:
        return 'bg-gray-500/20 text-gray-700 dark:text-gray-300';
    }
  };

  const isApproved = suggestion.status === PitStopStatus.approved;

  return (
    <Card className="border-2 border-primary/50 shadow-lg bg-background/95 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              {suggestion.details.name}
            </CardTitle>
            <CardDescription className="mt-1">
              <Badge variant="outline" className={`${getStopTypeColor()} border-0`}>
                {getStopTypeLabel()}
              </Badge>
            </CardDescription>
          </div>
          {isApproved && (
            <Badge className="bg-green-500 hover:bg-green-600">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Approved
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Location Info */}
        <div className="text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            <span>
              {suggestion.location.lat.toFixed(4)}, {suggestion.location.lng.toFixed(4)}
            </span>
          </div>
        </div>

        {/* Voting Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">
                {yesVotes} / {totalMembers} votes
              </span>
            </div>
            <span className="text-muted-foreground">
              {votePercentage.toFixed(0)}%
            </span>
          </div>
          <Progress value={votePercentage} className="h-2" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <ThumbsUp className="h-3 w-3" />
              {yesVotes} Yes
            </span>
            <span className="flex items-center gap-1">
              <ThumbsDown className="h-3 w-3" />
              {noVotes} No
            </span>
          </div>
        </div>

        {/* Voting Status */}
        {majorityReached && !isApproved && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-sm text-green-700 dark:text-green-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-medium">Majority reached! Updating route...</span>
            </div>
          </div>
        )}

        {/* Vote Buttons */}
        {!hasVoted && !isApproved && (
          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => handleVote(true)}
              disabled={isVoting}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white h-12 text-base"
              size="lg"
            >
              <ThumbsUp className="h-5 w-5 mr-2" />
              Yes
            </Button>
            <Button
              onClick={() => handleVote(false)}
              disabled={isVoting}
              variant="destructive"
              className="flex-1 h-12 text-base"
              size="lg"
            >
              <ThumbsDown className="h-5 w-5 mr-2" />
              No
            </Button>
          </div>
        )}

        {/* Already Voted */}
        {hasVoted && !isApproved && (
          <div className="bg-muted rounded-lg p-3 text-sm text-center">
            <div className="flex items-center justify-center gap-2">
              {userVote ? (
                <>
                  <ThumbsUp className="h-4 w-4 text-green-600" />
                  <span className="font-medium">You voted Yes</span>
                </>
              ) : (
                <>
                  <ThumbsDown className="h-4 w-4 text-red-600" />
                  <span className="font-medium">You voted No</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Timestamp */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
          <Clock className="h-3 w-3" />
          <span>
            Suggested {new Date(Number(suggestion.createdAt) / 1_000_000).toLocaleString()}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
