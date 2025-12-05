import { useState, useMemo } from 'react';
import { useSeoMeta } from '@unhead/react';
import { nip19 } from 'nostr-tools';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthor } from '@/hooks/useAuthor';
import { genUserName } from '@/lib/genUserName';
import { cn } from '@/lib/utils';

// Snowflake component for the falling snow effect
function Snowflakes() {
  const snowflakes = useMemo(() => {
    return Array.from({ length: 40 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 10,
      duration: 12 + Math.random() * 8,
      size: 12 + Math.random() * 16,
      opacity: 0.4 + Math.random() * 0.5,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {snowflakes.map((flake) => (
        <div
          key={flake.id}
          className="snowflake animate-snowfall absolute"
          style={{
            left: `${flake.left}%`,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
          }}
        >
          ❄
        </div>
      ))}
    </div>
  );
}

// Parse npub to hex pubkey
function parseNpub(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  
  try {
    if (/^[a-fA-F0-9]{64}$/.test(trimmed)) {
      return trimmed.toLowerCase();
    }
    
    const decoded = nip19.decode(trimmed);
    if (decoded.type === 'npub') {
      return decoded.data;
    }
    if (decoded.type === 'nprofile') {
      return decoded.data.pubkey;
    }
  } catch {
    // Invalid format
  }
  return null;
}

// Generate a verdict based on pubkey (deterministic but appears random)
function getVerdict(pubkey: string): 'nice' | 'naughty' {
  const hash = pubkey.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  
  return Math.abs(hash) % 10 < 6 ? 'nice' : 'naughty';
}

// Profile card component
function ProfileCard({ 
  pubkey, 
  verdict, 
  position 
}: { 
  pubkey: string; 
  verdict: 'nice' | 'naughty';
  position: 'left' | 'right';
}) {
  const { data, isLoading } = useAuthor(pubkey);
  const metadata = data?.metadata;
  const displayName = metadata?.name || metadata?.display_name || genUserName(pubkey);
  const isNice = verdict === 'nice';

  return (
    <Card 
      className={cn(
        "relative overflow-hidden bg-white shadow-xl animate-reveal",
        isNice 
          ? "border-2 border-christmas-green" 
          : "border-2 border-christmas-red"
      )}
      style={{ animationDelay: position === 'right' ? '0.15s' : '0s' }}
    >
      {/* Top ribbon */}
      <div className={cn(
        "h-1.5",
        isNice ? "bg-christmas-green" : "bg-christmas-red"
      )} />

      <CardContent className="pt-6 pb-8 px-6">
        <div className="flex flex-col items-center text-center space-y-4">
          {isLoading ? (
            <>
              <Skeleton className="w-24 h-24 rounded-full" />
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-10 w-28" />
            </>
          ) : (
            <>
              <div className={cn(
                "p-1 rounded-full",
                isNice 
                  ? "bg-christmas-green" 
                  : "bg-christmas-red"
              )}>
                <Avatar className="w-24 h-24 border-4 border-white">
                  <AvatarImage src={metadata?.picture} alt={displayName} />
                  <AvatarFallback className="text-2xl bg-gray-100 text-gray-600">
                    {displayName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
              
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-gray-900">
                  {displayName}
                </h3>
                {metadata?.nip05 && (
                  <p className="text-sm text-gray-500">
                    {metadata.nip05}
                  </p>
                )}
              </div>

              {/* Verdict Badge */}
              <div className={cn(
                "px-6 py-2 rounded-full font-display text-xl font-bold tracking-wide shadow-md",
                isNice 
                  ? "bg-christmas-green text-white" 
                  : "bg-christmas-red text-white"
              )}>
                {isNice ? '✓ Nice' : '✗ Naughty'}
              </div>

              {/* Fun message */}
              <p className="text-sm text-gray-600 italic max-w-[200px]">
                {isNice 
                  ? "Made Santa's good list this year!" 
                  : "Getting coal in their stocking..."}
              </p>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

const Index = () => {
  useSeoMeta({
    title: "Santa's Naughty or Nice List",
    description: "Compare two Nostr npubs to see who made Santa's Nice List and who's getting coal!",
  });

  const [npub1, setNpub1] = useState('');
  const [npub2, setNpub2] = useState('');
  const [results, setResults] = useState<{ pubkey1: string; pubkey2: string } | null>(null);
  const [error, setError] = useState('');

  const handleCheck = () => {
    setError('');
    
    const pubkey1 = parseNpub(npub1);
    const pubkey2 = parseNpub(npub2);

    if (!pubkey1 || !pubkey2) {
      setError('Please enter valid npubs for both entries');
      return;
    }

    if (pubkey1 === pubkey2) {
      setError("Can't compare the same person to themselves!");
      return;
    }

    setResults({ pubkey1, pubkey2 });
  };

  const handleReset = () => {
    setResults(null);
    setNpub1('');
    setNpub2('');
    setError('');
  };

  const verdict1 = results ? getVerdict(results.pubkey1) : null;
  const verdict2 = results ? getVerdict(results.pubkey2) : null;

  return (
    <div className="min-h-screen relative overflow-hidden bg-christmas-cream">
      {/* Snowfall effect */}
      <Snowflakes />
      
      {/* Subtle pattern overlay */}
      <div className="fixed inset-0 opacity-[0.03] -z-10" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23166534' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }} />

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-12">
        {/* Header */}
        <header className="text-center mb-10 md:mb-14">
          {/* Decorative holly */}
          <div className="flex justify-center mb-4">
            <span className="text-4xl md:text-5xl">🎄</span>
          </div>
          
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold mb-3">
            <span className="text-christmas-red">Naughty</span>
            <span className="text-gray-400 mx-2">or</span>
            <span className="text-christmas-green">Nice</span>
          </h1>
          
          <p className="text-base md:text-lg text-gray-600 max-w-lg mx-auto">
            Enter two Nostr npubs and discover who made Santa's list this Christmas
          </p>

          {/* Decorative line */}
          <div className="flex items-center justify-center gap-3 mt-6">
            <div className="h-px w-16 bg-christmas-red/30" />
            <span className="text-christmas-red">❄</span>
            <div className="h-px w-16 bg-christmas-green/30" />
          </div>
        </header>

        {/* Main content */}
        {!results ? (
          <div className="max-w-md mx-auto">
            <Card className="bg-white border border-gray-200 shadow-lg overflow-hidden">
              {/* Decorative top stripe */}
              <div className="h-1 bg-gradient-to-r from-christmas-red via-white to-christmas-green" />
              
              <CardContent className="p-6 md:p-8 space-y-5">
                {/* Input 1 */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    First Person
                  </label>
                  <Input
                    type="text"
                    placeholder="npub1..."
                    value={npub1}
                    onChange={(e) => setNpub1(e.target.value)}
                    className="h-11 text-base border-gray-300 focus:border-christmas-green focus:ring-christmas-green"
                  />
                </div>

                {/* VS Divider */}
                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-4 text-sm font-medium text-gray-400">
                      vs
                    </span>
                  </div>
                </div>

                {/* Input 2 */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Second Person
                  </label>
                  <Input
                    type="text"
                    placeholder="npub1..."
                    value={npub2}
                    onChange={(e) => setNpub2(e.target.value)}
                    className="h-11 text-base border-gray-300 focus:border-christmas-green focus:ring-christmas-green"
                  />
                </div>

                {/* Error message */}
                {error && (
                  <p className="text-sm text-christmas-red text-center py-2">
                    {error}
                  </p>
                )}

                {/* Submit button */}
                <Button
                  onClick={handleCheck}
                  disabled={!npub1.trim() || !npub2.trim()}
                  className="w-full h-12 text-base font-semibold bg-christmas-red hover:bg-christmas-red/90 text-white shadow-md"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Check the List
                </Button>
              </CardContent>

              {/* Decorative bottom stripe */}
              <div className="h-1 bg-gradient-to-r from-christmas-green via-white to-christmas-red" />
            </Card>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            {/* Results */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <ProfileCard 
                pubkey={results.pubkey1} 
                verdict={verdict1!}
                position="left"
              />
              <ProfileCard 
                pubkey={results.pubkey2} 
                verdict={verdict2!}
                position="right"
              />
            </div>

            {/* Summary */}
            <Card className="bg-white border border-gray-200 shadow-lg">
              <CardContent className="p-6 text-center">
                <p className="font-display text-lg md:text-xl text-gray-800 mb-5">
                  {verdict1 === 'nice' && verdict2 === 'nice' && (
                    <>Both made the <span className="text-christmas-green font-semibold">Nice List</span>! 🎁</>
                  )}
                  {verdict1 === 'naughty' && verdict2 === 'naughty' && (
                    <>Both are on the <span className="text-christmas-red font-semibold">Naughty List</span>! 🪨</>
                  )}
                  {verdict1 !== verdict2 && (
                    <>One's <span className="text-christmas-green font-semibold">Nice</span>, one's <span className="text-christmas-red font-semibold">Naughty</span>!</>
                  )}
                </p>

                <Button
                  onClick={handleReset}
                  variant="outline"
                  className="h-10 px-6 border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Check Another Pair
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-14 text-center">
          <p className="text-gray-500 text-sm">
            Vibed with{' '}
            <a 
              href="https://shakespeare.diy" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-christmas-green hover:underline"
            >
              Shakespeare
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
