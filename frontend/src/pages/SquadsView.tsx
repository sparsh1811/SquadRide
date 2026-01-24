import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetUserSquads, useCreateSquad, useInviteToSquad, useRemoveMember, useLeaveSquad, useDisbandSquad, useGetPendingInvitations, useAcceptInvitation, useDeclineInvitation } from '../hooks/useQueries';
import { toast } from 'sonner';
import { ArrowLeft, Users, Plus, UserPlus, UserMinus, LogOut, Trash2, Crown, Mail, Check, X, AlertCircle, RefreshCw } from 'lucide-react';

export default function SquadsView() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: squads = [], isLoading: squadsLoading, error: squadsError } = useGetUserSquads();
  const { data: pendingInvites = [], isLoading: invitesLoading, error: invitesError } = useGetPendingInvitations();
  const createSquadMutation = useCreateSquad();
  const inviteMemberMutation = useInviteToSquad();
  const removeMemberMutation = useRemoveMember();
  const leaveSquadMutation = useLeaveSquad();
  const disbandSquadMutation = useDisbandSquad();
  const acceptInvitationMutation = useAcceptInvitation();
  const declineInvitationMutation = useDeclineInvitation();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);
  const [newSquadName, setNewSquadName] = useState('');
  const [newSquadDescription, setNewSquadDescription] = useState('');
  const [invitePrincipal, setInvitePrincipal] = useState('');

  const currentUserId = identity?.getPrincipal().toString();

  const handleCreateSquad = async () => {
    if (!newSquadName.trim()) {
      toast.error('Please enter a squad name');
      return;
    }

    try {
      await createSquadMutation.mutateAsync({
        name: newSquadName.trim(),
        description: newSquadDescription.trim() || null,
      });
      toast.success('Squad created successfully!');
      setCreateDialogOpen(false);
      setNewSquadName('');
      setNewSquadDescription('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create squad');
    }
  };

  const handleInviteMember = async () => {
    if (!selectedSquadId || !invitePrincipal.trim()) {
      toast.error('Please enter a valid principal ID');
      return;
    }

    try {
      await inviteMemberMutation.mutateAsync({
        squadId: selectedSquadId,
        recipient: invitePrincipal.trim(),
      });
      toast.success('Invitation sent successfully!');
      setInviteDialogOpen(false);
      setInvitePrincipal('');
      setSelectedSquadId(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to send invitation');
    }
  };

  const handleRemoveMember = async (squadId: string, memberId: string) => {
    try {
      await removeMemberMutation.mutateAsync({ squadId, member: memberId });
      toast.success('Member removed successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove member');
    }
  };

  const handleLeaveSquad = async (squadId: string) => {
    try {
      await leaveSquadMutation.mutateAsync(squadId);
      toast.success('Left squad successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to leave squad');
    }
  };

  const handleDisbandSquad = async (squadId: string) => {
    try {
      await disbandSquadMutation.mutateAsync(squadId);
      toast.success('Squad disbanded successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to disband squad');
    }
  };

  const handleAcceptInvite = async (inviteId: string) => {
    try {
      await acceptInvitationMutation.mutateAsync(inviteId);
      toast.success('Invitation accepted!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to accept invitation');
    }
  };

  const handleDeclineInvite = async (inviteId: string) => {
    try {
      await declineInvitationMutation.mutateAsync(inviteId);
      toast.success('Invitation declined');
    } catch (error: any) {
      toast.error(error.message || 'Failed to decline invitation');
    }
  };

  const isSquadLeader = (squad: any) => {
    return squad.leader.toString() === currentUserId;
  };

  const hasError = squadsError || invitesError;
  const isTimeout = hasError && (squadsError?.message.includes('timeout') || invitesError?.message.includes('timeout'));

  if (squadsLoading || invitesLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading squads...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              onClick={() => navigate({ to: '/profile' })}
              variant="ghost"
              size="lg"
              className="h-12 w-12 p-0"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2">
              <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-10 w-10" />
              <h1 className="text-xl font-bold text-foreground">My Squads</h1>
            </div>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="h-12 bg-primary hover:bg-primary/90">
                <Plus className="mr-2 h-5 w-5" />
                Create Squad
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Squad</DialogTitle>
                <DialogDescription>
                  Create a new squad and invite members to join your rides.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="squad-name">Squad Name *</Label>
                  <Input
                    id="squad-name"
                    placeholder="Enter squad name"
                    value={newSquadName}
                    onChange={(e) => setNewSquadName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="squad-description">Description (Optional)</Label>
                  <Textarea
                    id="squad-description"
                    placeholder="Enter squad description"
                    value={newSquadDescription}
                    onChange={(e) => setNewSquadDescription(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleCreateSquad}
                  disabled={createSquadMutation.isPending}
                  className="w-full"
                >
                  {createSquadMutation.isPending ? 'Creating...' : 'Create Squad'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8">
        <div className="container mx-auto max-w-6xl space-y-6">
          {/* Error Alert */}
          {isTimeout && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Connection Timed Out</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span>Unable to load squads data. Please check your connection.</span>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  size="sm"
                  className="ml-4"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Pending Invitations */}
          {pendingInvites.length > 0 && (
            <Card className="border-2 border-primary shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Mail className="h-6 w-6 text-primary" />
                  Squad Invitations
                  <Badge variant="secondary" className="ml-2">{pendingInvites.length}</Badge>
                </CardTitle>
                <CardDescription>You have pending squad invitations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pendingInvites.map((invite) => {
                    const squad = squads.find(s => s.id === invite.squadId);
                    return (
                      <div key={invite.id} className="flex items-center justify-between p-4 rounded-lg border-2 border-border bg-card">
                        <div className="flex-1">
                          <p className="font-semibold text-foreground">
                            {squad?.name || 'Unknown Squad'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Invited by: {invite.sender.toString().slice(0, 10)}...
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleAcceptInvite(invite.id)}
                            disabled={acceptInvitationMutation.isPending || declineInvitationMutation.isPending}
                            size="lg"
                            className="bg-primary hover:bg-primary/90"
                          >
                            <Check className="mr-2 h-5 w-5" />
                            Join
                          </Button>
                          <Button
                            onClick={() => handleDeclineInvite(invite.id)}
                            disabled={acceptInvitationMutation.isPending || declineInvitationMutation.isPending}
                            variant="outline"
                            size="lg"
                          >
                            <X className="mr-2 h-5 w-5" />
                            Decline
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Squads List */}
          {squads.length === 0 && !isTimeout ? (
            <Card className="border-2 border-dashed border-border">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Users className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Squads Yet</h3>
                <p className="text-muted-foreground text-center mb-6">
                  Create your first squad to start riding with friends!
                </p>
                <Button
                  onClick={() => setCreateDialogOpen(true)}
                  size="lg"
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="mr-2 h-5 w-5" />
                  Create Your First Squad
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {squads.map((squad) => {
                const isLeader = isSquadLeader(squad);
                return (
                  <Card key={squad.id} className="border-2 border-border shadow-xl">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-2xl flex items-center gap-2">
                            {squad.name}
                            {isLeader && (
                              <Badge variant="default" className="bg-primary">
                                <Crown className="h-3 w-3 mr-1" />
                                Leader
                              </Badge>
                            )}
                          </CardTitle>
                          {squad.description && (
                            <CardDescription className="mt-2">{squad.description}</CardDescription>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Members List */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-sm text-muted-foreground">
                            MEMBERS ({squad.members.length})
                          </h4>
                          {isLeader && (
                            <Dialog
                              open={inviteDialogOpen && selectedSquadId === squad.id}
                              onOpenChange={(open) => {
                                setInviteDialogOpen(open);
                                if (open) setSelectedSquadId(squad.id);
                                else setSelectedSquadId(null);
                              }}
                            >
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <UserPlus className="h-4 w-4 mr-1" />
                                  Invite
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                  <DialogTitle>Invite Member</DialogTitle>
                                  <DialogDescription>
                                    Enter the principal ID of the user you want to invite.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="principal-id">Principal ID</Label>
                                    <Input
                                      id="principal-id"
                                      placeholder="Enter principal ID"
                                      value={invitePrincipal}
                                      onChange={(e) => setInvitePrincipal(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button
                                    onClick={handleInviteMember}
                                    disabled={inviteMemberMutation.isPending}
                                    className="w-full"
                                  >
                                    {inviteMemberMutation.isPending ? 'Sending...' : 'Send Invitation'}
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                        <Separator />
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {squad.members.map((member) => {
                            const memberId = member.toString();
                            const isMemberLeader = squad.leader.toString() === memberId;
                            const isCurrentUser = memberId === currentUserId;
                            return (
                              <div
                                key={memberId}
                                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                              >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  {isMemberLeader && <Crown className="h-4 w-4 text-primary flex-shrink-0" />}
                                  <span className="text-sm font-mono truncate">
                                    {memberId.slice(0, 12)}...{memberId.slice(-4)}
                                  </span>
                                  {isCurrentUser && (
                                    <Badge variant="secondary" className="text-xs">You</Badge>
                                  )}
                                </div>
                                {isLeader && !isMemberLeader && !isCurrentUser && (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                                        <UserMinus className="h-4 w-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Remove Member</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Are you sure you want to remove this member from the squad?
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() => handleRemoveMember(squad.id, memberId)}
                                          className="bg-destructive hover:bg-destructive/90"
                                        >
                                          Remove
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <Separator />

                      {/* Squad Actions */}
                      <div className="flex gap-2">
                        {isLeader ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" className="flex-1" size="lg">
                                <Trash2 className="mr-2 h-5 w-5" />
                                Disband Squad
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Disband Squad</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to disband this squad? This action cannot be undone and all members will be removed.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDisbandSquad(squad.id)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Disband
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" className="flex-1" size="lg">
                                <LogOut className="mr-2 h-5 w-5" />
                                Leave Squad
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Leave Squad</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to leave this squad? You'll need to be invited again to rejoin.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleLeaveSquad(squad.id)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Leave
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>

                      {/* Squad Info */}
                      <div className="text-xs text-muted-foreground pt-2">
                        Created: {new Date(Number(squad.createdAt) / 1000000).toLocaleDateString()}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          © 2025. Built with <span className="text-primary">♥</span> using{' '}
          <a href="https://caffeine.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            caffeine.ai
          </a>
        </div>
      </footer>
    </div>
  );
}
