import { useState, useEffect, useMemo } from 'react';
import { useSeoMeta } from '@unhead/react';
import { nip19 } from 'nostr-tools';
import { Gift, Sparkles, TreePine, Star } from 'lucide-react';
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
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 10,
      duration: 10 + Math.random() * 10,
      size: 10 + Math.random() * 20,
      opacity: 0.3 + Math.random() * 0.7,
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
    // If it's already a hex pubkey (64 chars)
    if (/^[a-fA-F0-9]{64}$/.test(trimmed)) {
      return trimmed.toLowerCase();
    }

    // Try to decode as npub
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
  // Use the pubkey to generate a consistent result
  const hash = pubkey.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);

  // 60% nice, 40% naughty - it's Christmas after all!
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
        "relative overflow-hidden border-2 transition-all duration-500 animate-reveal",
        isNice
          ? "border-christmas-green bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/50 dark:to-emerald-900/30"
          : "border-christmas-red bg-gradient-to-br from-red-50 to-rose-100 dark:from-red-950/50 dark:to-rose-900/30"
      )}
      style={{ animationDelay: position === 'right' ? '0.2s' : '0s' }}
    >
      {/* Decorative corner ornaments */}
      <div className={cn(
        "absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center",
        isNice ? "bg-christmas-green/20" : "bg-christmas-red/20"
      )}>
        {isNice ? (
          <Star className="w-4 h-4 text-christmas-gold fill-christmas-gold" />
        ) : (
          <span className="text-lg">🔥</span>
        )}
      </div>

      <CardContent className="pt-6 pb-8 px-6">
        <div className="flex flex-col items-center text-center space-y-4">
          {isLoading ? (
            <>
              <Skeleton className="w-24 h-24 rounded-full" />
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-24" />
            </>
          ) : (
            <>
              <div className={cn(
                "relative p-1 rounded-full",
                isNice
                  ? "bg-gradient-to-br from-christmas-green to-christmas-pine"
                  : "bg-gradient-to-br from-christmas-red to-red-700"
              )}>
                <Avatar className="w-24 h-24 border-4 border-white dark:border-gray-800">
                  <AvatarImage src={metadata?.picture} alt={displayName} />
                  <AvatarFallback className="text-2xl bg-muted">
                    {displayName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>

              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-foreground">
                  {displayName}
                </h3>
                {metadata?.nip05 && (
                  <p className="text-sm text-muted-foreground">
                    {metadata.nip05}
                  </p>
                )}
              </div>

              {/* Verdict Badge */}
              <div className={cn(
                "px-6 py-3 rounded-full font-display text-2xl font-bold uppercase tracking-wider shadow-lg",
                isNice
                  ? "bg-christmas-green text-white"
                  : "bg-christmas-red text-white"
              )}>
                {isNice ? '✨ Nice ✨' : '🔥 Naughty 🔥'}
              </div>

              {/* Fun message */}
              <p className="text-sm text-muted-foreground italic max-w-xs">
                {isNice
                  ? "Santa has been watching, and this one's getting presents!"
                  : "Uh oh! Someone's getting coal this year..."}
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
    title: "🎄 Santa's Naughty or Nice Checker",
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
    <div className="min-h-screen relative overflow-hidden">
      {/* Snowfall effect */}
      <Snowflakes />

      {/* Gradient background */}
      <div className="fixed inset-0 bg-gradient-to-b from-red-950 via-green-950 to-red-950 dark:from-red-950 dark:via-green-950 dark:to-red-950 -z-10" />

      {/* Christmas glow effect */}
      <div className="fixed inset-0 opacity-40 -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600 rounded-full blur-[128px] animate-pulse" />
        <div className="absolute top-20 right-1/4 w-72 h-72 bg-green-500 rounded-full blur-[128px] animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-40 left-1/2 w-80 h-80 bg-red-500 rounded-full blur-[128px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-20 right-1/3 w-64 h-64 bg-green-600 rounded-full blur-[128px] animate-pulse" style={{ animationDelay: '1.5s' }} />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-16">
        {/* Header */}
        <header className="text-center mb-12 md:mb-16">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <TreePine className="w-16 h-16 md:w-20 md:h-20 text-christmas-green animate-float" />
              <Star className="absolute -top-2 left-1/2 -translate-x-1/2 w-6 h-6 text-christmas-gold fill-christmas-gold" />
            </div>
          </div>

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-4 drop-shadow-lg">
            <span className="text-christmas-red">Naughty</span>
            {' '}or{' '}
            <span className="text-christmas-green">Nice</span>
            <span className="text-christmas-gold">?</span>
          </h1>

          <p className="text-lg md:text-xl text-green-100 max-w-2xl mx-auto">
            Enter two Nostr npubs and let Santa's magical algorithm determine
            who's been good and who's getting coal this year! 🎅
          </p>
        </header>

        {/* Main content */}
        {!results ? (
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              {/* Decorative holly corners */}
              <div className="absolute -top-3 -left-3 text-2xl">🎄</div>
              <div className="absolute -top-3 -right-3 text-2xl">🎄</div>
              <div className="absolute -bottom-3 -left-3 text-2xl rotate-180">🎄</div>
              <div className="absolute -bottom-3 -right-3 text-2xl rotate-180">🎄</div>

              <Card className="border-4 border-christmas-gold bg-gradient-to-br from-red-900/95 via-green-900/95 to-red-900/95 backdrop-blur-sm shadow-2xl overflow-hidden">
                {/* Inner glow border */}
                <div className="absolute inset-0 bg-gradient-to-br from-christmas-gold/20 via-transparent to-christmas-gold/20 pointer-events-none" />

                {/* Ribbon decoration at top */}
                <div className="h-2 bg-gradient-to-r from-christmas-red via-christmas-gold to-christmas-green" />

                <CardContent className="p-6 md:p-8 space-y-6 relative">
                  {/* Input 1 */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-medium text-red-100">
                      <Gift className="w-4 h-4 text-christmas-gold" />
                      First Contender
                    </label>
                    <Input
                      type="text"
                      placeholder="npub1..."
                      value={npub1}
                      onChange={(e) => setNpub1(e.target.value)}
                      className="h-12 text-base border-2 border-christmas-gold/50 bg-black/30 text-white placeholder:text-white/50 focus:border-christmas-gold focus:bg-black/40 transition-colors"
                    />
                  </div>

                  {/* VS Divider */}
                  <div className="relative py-4">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t-2 border-dashed border-christmas-gold/40" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-gradient-to-r from-christmas-red to-christmas-green px-5 py-2 rounded-full text-2xl font-display font-bold text-christmas-gold border-2 border-christmas-gold shadow-lg">
                        VS
                      </span>
                    </div>
                  </div>

                  {/* Input 2 */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-medium text-green-100">
                      <Gift className="w-4 h-4 text-christmas-gold" />
                      Second Contender
                    </label>
                    <Input
                      type="text"
                      placeholder="npub1..."
                      value={npub2}
                      onChange={(e) => setNpub2(e.target.value)}
                      className="h-12 text-base border-2 border-christmas-gold/50 bg-black/30 text-white placeholder:text-white/50 focus:border-christmas-gold focus:bg-black/40 transition-colors"
                    />
                  </div>

                  {/* Error message */}
                  {error && (
                    <p className="text-sm text-red-300 text-center font-medium bg-red-950/50 py-2 px-4 rounded-lg border border-red-500/30">
                      ❌ {error}
                    </p>
                  )}

                  {/* Submit button */}
                  <Button
                    onClick={handleCheck}
                    disabled={!npub1.trim() || !npub2.trim()}
                    className="w-full h-14 text-lg font-display font-bold bg-gradient-to-r from-christmas-red via-christmas-gold to-christmas-green hover:opacity-90 transition-opacity animate-pulse-glow text-white border-2 border-christmas-gold/50 shadow-xl"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Check Santa's List
                    <Sparkles className="w-5 h-5 ml-2" />
                  </Button>
                </CardContent>

                {/* Ribbon decoration at bottom */}
                <div className="h-2 bg-gradient-to-r from-christmas-green via-christmas-gold to-christmas-red" />
              </Card>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            {/* Results */}
            <div className="grid md:grid-cols-2 gap-6 md:gap-8 mb-8">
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
            <Card className="border-2 border-christmas-gold/30 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm">
              <CardContent className="p-6 text-center">
                <p className="font-display text-xl md:text-2xl text-foreground mb-6">
                  {verdict1 === 'nice' && verdict2 === 'nice' && (
                    <>🎄 Both made the <span className="text-christmas-green font-bold">Nice List</span>! Santa's sleigh is going to be busy! 🎁</>
                  )}
                  {verdict1 === 'naughty' && verdict2 === 'naughty' && (
                    <>😈 Double trouble! Both are on the <span className="text-christmas-red font-bold">Naughty List</span>! Coal for everyone! 🪨</>
                  )}
                  {verdict1 !== verdict2 && (
                    <>🎅 One's <span className="text-christmas-green font-bold">Nice</span>, one's <span className="text-christmas-red font-bold">Naughty</span>! The holiday drama is real! ❄️</>
                  )}
                </p>

                <Button
                  onClick={handleReset}
                  variant="outline"
                  className="h-12 px-8 text-base font-medium border-2 hover:bg-christmas-gold/10 hover:border-christmas-gold transition-all"
                >
                  <Gift className="w-4 h-4 mr-2" />
                  Check Another Pair
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 text-center">
          <p className="text-green-200 text-sm">
            Vibed with{' '}
            <a
              href="https://shakespeare.diy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-christmas-gold hover:underline font-medium"
            >
              Shakespeare
            </a>
            {' '}• Made with 🎄 for Nostr
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
