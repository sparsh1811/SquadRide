import { useEffect, useState, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useGetCallerUserProfile, useGetUserSquads } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Send, MessageCircle, Users } from 'lucide-react';
import { toast } from 'sonner';
import { validateSessionBeforeNavigation } from '../lib/sessionManager';

interface Message {
  id: number;
  sender: string;
  content: string;
  timestamp: number;
  isCurrentUser: boolean;
}

export default function ChatView() {
  const navigate = useNavigate();
  const { data: userProfile, isLoading: profileLoading } = useGetCallerUserProfile();
  const { data: squads, isLoading: squadsLoading } = useGetUserSquads();
  const [selectedSquadId, setSelectedSquadId] = useState<string>('');
  const [messageInput, setMessageInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Enhanced session persistence with bulletproof navigation guard implementation
  useEffect(() => {
    console.log('→ Chat page mounted: Validating session state');
    const sessionValid = validateSessionBeforeNavigation();
    
    if (sessionValid) {
      console.log('✓ Chat session validation: Session preserved on mount');
      console.log('✓ Navigation guard: User authentication maintained');
    } else {
      console.log('✗ Chat session validation: No valid session found');
      toast.error('Session expired. Please log in again.');
      navigate({ to: '/user-login' });
    }
  }, [navigate]);

  // Client-side navigation handler for back button (React Router only)
  const handleBackNavigation = () => {
    console.log('→ Chat: Client-side back navigation triggered');
    console.log('✓ Using React Router history API (no page reload)');
    
    // Validate session before navigation
    const sessionValid = validateSessionBeforeNavigation();
    if (sessionValid) {
      console.log('✓ Session state maintained during back navigation from Chat');
      navigate({ to: '/profile' });
    } else {
      console.log('✗ Session invalid during back navigation');
      navigate({ to: '/user-login' });
    }
  };

  // Auto-select first squad if available
  useEffect(() => {
    if (squads && squads.length > 0 && !selectedSquadId) {
      setSelectedSquadId(squads[0].id);
    }
  }, [squads, selectedSquadId]);

  // Mock message polling (will be replaced with backend polling)
  useEffect(() => {
    if (selectedSquadId) {
      // Simulate loading messages
      const mockMessages: Message[] = [
        {
          id: 1,
          sender: 'John Doe',
          content: 'Hey everyone! Ready for the ride?',
          timestamp: Date.now() - 300000,
          isCurrentUser: false,
        },
        {
          id: 2,
          sender: 'You',
          content: 'Yes! Just finished checking my bike.',
          timestamp: Date.now() - 240000,
          isCurrentUser: true,
        },
        {
          id: 3,
          sender: 'Jane Smith',
          content: 'I\'ll be there in 10 minutes!',
          timestamp: Date.now() - 180000,
          isCurrentUser: false,
        },
      ];
      setMessages(mockMessages);
    }
  }, [selectedSquadId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedSquadId) return;

    const newMessage: Message = {
      id: messages.length + 1,
      sender: 'You',
      content: messageInput,
      timestamp: Date.now(),
      isCurrentUser: true,
    };

    setMessages([...messages, newMessage]);
    setMessageInput('');
    toast.success('Message sent!');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  if (profileLoading || squadsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading chat...</p>
        </div>
      </div>
    );
  }

  if (!squads || squads.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-card to-background">
        <header className="w-full py-6 px-4 border-b border-border bg-card/50 backdrop-blur-sm">
          <div className="container mx-auto flex items-center justify-between">
            <Button variant="ghost" onClick={handleBackNavigation} className="gap-2">
              <ArrowLeft className="h-5 w-5" />
              Back
            </Button>
            <h1 className="text-2xl font-bold text-foreground">Group Chat</h1>
            <div className="w-20"></div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 max-w-2xl">
          <Card className="border-2 border-dashed border-border">
            <CardContent className="py-12 text-center">
              <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No squads yet</h3>
              <p className="text-muted-foreground mb-4">
                Join or create a squad to start chatting with your riding buddies!
              </p>
              <Button onClick={() => navigate({ to: '/squads' })}>
                Go to Squads
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between">
          <Button variant="ghost" onClick={handleBackNavigation} className="gap-2">
            <ArrowLeft className="h-5 w-5" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Group Chat</h1>
          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 max-w-4xl flex-1 flex flex-col">
        {/* Squad Selector */}
        {squads.length > 1 && (
          <div className="mb-4">
            <Select value={selectedSquadId} onValueChange={setSelectedSquadId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a squad" />
              </SelectTrigger>
              <SelectContent>
                {squads.map((squad) => (
                  <SelectItem key={squad.id} value={squad.id}>
                    {squad.name} ({squad.members.length} members)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Chat Card */}
        <Card className="border-2 border-border flex-1 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-primary" />
              {squads.find((s) => s.id === selectedSquadId)?.name || 'Squad Chat'}
            </CardTitle>
            <CardDescription>
              {squads.find((s) => s.id === selectedSquadId)?.members.length || 0} members
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col p-0">
            {/* Messages Area */}
            <ScrollArea ref={scrollAreaRef} className="flex-1 px-4 py-2" style={{ height: 'calc(100vh - 400px)' }}>
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isCurrentUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg px-4 py-2 ${
                        message.isCurrentUser
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      {!message.isCurrentUser && (
                        <p className="text-xs font-semibold mb-1 opacity-80">{message.sender}</p>
                      )}
                      <p className="text-sm break-words">{message.content}</p>
                      <p className="text-xs opacity-70 mt-1">{formatTimestamp(message.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type a message..."
                  className="flex-1"
                />
                <Button onClick={handleSendMessage} disabled={!messageInput.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border bg-card/50 backdrop-blur-sm">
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
