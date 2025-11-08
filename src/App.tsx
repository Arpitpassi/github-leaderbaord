import React, { useState, useEffect } from 'react';

interface Author {
  login: string;
  avatar_url: string;
}

interface Contributor {
  author: Author;
  total: number;
  weeks: Array<{ w: number; a: number; d: number; c: number }>;
}

interface TeamMember {
  id: string;
  name: string;
  repoUrl: string;
  commits: number;
  loading: boolean;
  error: string | null;
}

const App: React.FC = () => {
  // Hardcoded team details and GitHub links
  const hardcodedMembers = [
    { id: '1', name: 'Epitome', repoUrl: 'Shridharrrr/nit-hackathon' },
    { id: '2', name: 'Heck_no_way', repoUrl: 'Radni1910/Hack_no_way' },
    { id: '3', name: 'Team Hackers', repoUrl: 'tanishq205/Campus-Connect' },
    { id: '4', name: 'Adapt', repoUrl: 'chyorrr/nitgoahackathon' },
    { id: '5', name: 'Spartans', repoUrl: 'Adityasawant07/Spartans-CollabHub' },
    { id: '6', name: 'Anything', repoUrl: 'Risbern21/fakecheck' },
    { id: '7', name: 'Team Cook', repoUrl: 'jnrdnfx/nit_hack25' },
    { id: '8', name: 'Lucidox', repoUrl: 'vvm-hash/CampusConnect' },
    { id: '9', name: 'Codegpt', repoUrl: 'sharmaARYAN-dev/codegpt' },
    { id: '10', name: 'Tech chronicles', repoUrl: 'shravan1101/_city_Pulse' },
    { id: '11', name: 'Team Jota', repoUrl: '43bits/jotanews' },
    { id: '12', name: 'CodeCops', repoUrl: 'ash07-gif/NIT-hackathon' },
    { id: '13', name: 'Clones', repoUrl: 'VARCH09/NITG' },
    { id: '14', name: 'qBits', repoUrl: 'HarshF40/nit-hackathon-2025' },
    { id: '15', name: '404 error not found', repoUrl: 'VaMp-cell/Nit-hackathon' },
    { id: '16', name: 'Teen Tatava', repoUrl: 'shubhisme/nit_web' },
    { id: '17', name: 'Bug Byters', repoUrl: 'SomeshSawant/BugByters' },
    { id: '18', name: 'Npm', repoUrl: 'Kaarthikeya12/FAKE-CHECK' },
    { id: '19', name: 'Vissionminds', repoUrl: 'CleavDcos/AI-Fake-News-Checker--VissionMinds' },
    { id: '20', name: 'Binary Brains', repoUrl: 'ChiragSimepurushkar/Campus-Hive' },
    { id: '21', name: 'Sneaky Golems', repoUrl: 'Vighnesh2208/Nit-Hackathon' },
    { id: '22', name: 'Israeli tech team', repoUrl: 'SanjeetAllnight/campus-connect' },
    { id: '23', name: 'Team BitByBit', repoUrl: 'Prabhav1205/NIT-hackathon' },
    { id: '24', name: 'CodeX', repoUrl: 'SPB-6814/NIT-Goa-Hackathon' },
    { id: '25', name: 'AceX', repoUrl: 'pichkoosundar-tech/civictrack1' },
    { id: '26', name: 'CodeY', repoUrl: 'VibhavBilgoji/NIT_GOA_HACKATHON-1' },
    { id: '27', name: 'Team Brogrammers', repoUrl: 'DeltaG06/NIT-Hackathon' },
    { id: '28', name: 'Technicity', repoUrl: 'Jaidev-web/citypulse_technicity' },
  ];

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [token, setToken] = useState<string>('');
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [autoFetchInterval, setAutoFetchInterval] = useState<ReturnType<typeof setInterval> | null>(null);

  const updateToken = (value: string) => {
    setToken(value.trim());
    if (tokenError) setTokenError(null);
  };

  const validateToken = (tokenValue: string): string | null => {
    if (!tokenValue) return 'GitHub Personal Access Token is required for authenticated requests';
    if (!tokenValue.startsWith('ghp_') && !tokenValue.startsWith('github_pat_')) {
      return 'Invalid token format. It should start with "ghp_" or "github_pat_"';
    }
    return null;
  };

  const parseRepoUrl = (url: string): { owner: string; repo: string } | null => {
    let cleanUrl = url.trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
    cleanUrl = cleanUrl.replace(/\.git$/, '');

    const patterns = [
      /github\.com\/([^\/]+)\/([^\/]+)/,
      /^([^\/]+)\/([^\/]+)$/
    ];

    for (const pattern of patterns) {
      const match = cleanUrl.match(pattern);
      if (match) {
        return { owner: match[1], repo: match[2] };
      }
    }
    return null;
  };

  const validateMember = (member: TeamMember): string | null => {
    if (!member.name.trim()) return 'Please enter a name';
    if (!parseRepoUrl(member.repoUrl)) return 'Invalid repository URL or format';
    return null;
  };

  const fetchCommitsForMember = async (member: TeamMember, retries = 0): Promise<TeamMember> => {
    const validationError = validateMember(member);
    if (validationError) {
      return { ...member, error: validationError, loading: false };
    }

    const tokenErrorMsg = validateToken(token);
    if (tokenErrorMsg) {
      return { ...member, error: tokenErrorMsg, loading: false };
    }

    const parsed = parseRepoUrl(member.repoUrl)!;
    const headers: Record<string, string> = { 'User-Agent': 'commit-leaderboard-app/1.0' };
    if (token) {
      headers['Authorization'] = `token ${token}`;
    }

    try {
      const response = await fetch(
        `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/stats/contributors`,
        { headers }
      );

      if (response.status === 202 && retries < 3) {
        // Retry after delay for processing
        await new Promise(resolve => setTimeout(resolve, 2000 * (retries + 1)));
        return fetchCommitsForMember(member, retries + 1);
      }

      if (response.status === 403) {
        const errorMsg = token ? 'Token invalid or insufficient permissions. Check your PAT scopes (requires "repo" for private repos).' : 'Rate limit exceeded. Use a Personal Access Token for higher limits.';
        return { ...member, error: errorMsg, loading: false };
      }

      if (!response.ok) {
        let errorMsg = `Error: ${response.status}`;
        if (response.status === 404) errorMsg = 'Repository not found';
        return { ...member, error: errorMsg, loading: false };
      }

      const data: Contributor[] = await response.json();

      if (!Array.isArray(data) || data.length === 0) {
        return { ...member, error: 'No contributor data available', loading: false };
      }

      const totalCommits = data.reduce((sum, contrib) => sum + contrib.total, 0);
      return { ...member, commits: totalCommits, loading: false, error: null };
    } catch (error) {
      console.error('Fetch error:', error);
      return { ...member, error: 'Network error. Please check your connection.', loading: false };
    }
  };

  const fetchAllLeaderboards = async () => {
    const tokenValidationError = validateToken(token);
    if (tokenValidationError) {
      setTokenError(tokenValidationError);
      return;
    }

    // Pre-validate members (hardcoded, so should be valid)
    const validationErrors = teamMembers.map(validateMember);
    if (validationErrors.some(err => err !== null)) {
      return;
    }

    // Save previous state for change detection
    const previousMembers = [...teamMembers];

    // Set loading on all
    setTeamMembers(prev => prev.map(member => ({ ...member, loading: true, error: null })));
    setTokenError(null);

    // Sequential fetch for rate limit safety
    let results: TeamMember[] = [];
    for (let i = 0; i < teamMembers.length; i++) {
      const result = await fetchCommitsForMember(teamMembers[i]);
      results.push(result);
      // Progressive update with change check
      setTeamMembers(prev => {
        const newState = [...prev];
        const prevCommits = previousMembers[i].commits;
        const newCommits = result.commits;
        if (newCommits !== prevCommits && !result.loading && !result.error) {
          newState[i] = { ...result };
        } else {
          // Only update if changed, otherwise keep previous to avoid unnecessary re-renders
          newState[i] = { ...result, commits: prevCommits }; // But if error or loading, update anyway
        }
        return newState;
      });
      // Small delay between fetches to be extra safe
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Final update only for changed items
    setTeamMembers(prev => {
      const newState = [...prev];
      results.forEach((result, i) => {
        const prevCommits = previousMembers[i].commits;
        const newCommits = result.commits;
        if (newCommits !== prevCommits && !result.loading && !result.error) {
          newState[i] = result;
        }
      });
      return newState;
    });

    // Start auto-refetch every 5 minutes (sequential)
    if (autoFetchInterval) clearInterval(autoFetchInterval);
    const interval = setInterval(async () => {
      await fetchAllLeaderboards();
    }, 300000); // 5 minutes
    setAutoFetchInterval(interval);
  };

  // Load token from localStorage on mount
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('commitLeaderboardToken');
      if (savedToken) {
        setToken(savedToken);
      }
    } catch (e) {
      console.error('Failed to load token from localStorage:', e);
    }
  }, []);

  // Persist token to localStorage when changed
  useEffect(() => {
    localStorage.setItem('commitLeaderboardToken', token);
  }, [token]);

  // Initialize hardcoded members and fetch on mount if token valid
  useEffect(() => {
    const initializedMembers = hardcodedMembers.map(m => ({ ...m, commits: 0, loading: false, error: null }));
    setTeamMembers(initializedMembers);

    const tokenValid = validateToken(token) === null;
    if (tokenValid && initializedMembers.length > 0) {
      fetchAllLeaderboards();
    }
  }, [token]); // Re-fetch if token changes

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (autoFetchInterval) clearInterval(autoFetchInterval);
    };
  }, [autoFetchInterval]);

  const sortedMembers = [...teamMembers]
    .filter(m => m.commits > 0 && !m.error)
    .sort((a, b) => b.commits - a.commits);

  const maxCommits = sortedMembers.length > 0 ? sortedMembers[0].commits : 1;

  const getRankColor = (rank: number): string => {
    // No color fill - outline only
    return 'transparent';
  };

  const getRankBadgeColor = (rank: number): string => {
    // Black background with white text for badges
    return '#000000';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* Token input at the top for configuration */}
      <div className="max-w-4xl mx-auto mb-8 bg-white rounded-lg shadow p-6">
        <div className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">Personal Access Token (PAT)</label>
          <input
            type="password"
            value={token}
            onChange={e => updateToken(e.target.value)}
            placeholder="Enter your GitHub PAT (required for higher rate limits and private repos)"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${tokenError ? 'border-red-500' : 'border-gray-300'}`}
          />
          {tokenError && (
            <div className="text-red-600 text-sm">
              {tokenError}
            </div>
          )}
          <p className="text-sm text-gray-600">
            Generate a PAT at <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">github.com/settings/tokens</a>. 
            Requires "repo" scope for private repositories.
          </p>
          <button
            onClick={fetchAllLeaderboards}
            disabled={!!validateToken(token) || teamMembers.some(m => m.loading)}
            className="w-full bg-black text-white py-2 px-4 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
          >
            {teamMembers.some(m => m.loading) ? 'Loading...' : 'Fetch Now'}
          </button>
        </div>
      </div>

      <main className="max-w-4xl mx-auto">
        {sortedMembers.length > 0 ? (
          <section className="bg-white rounded-lg shadow overflow-hidden">
            <div className="bg-gradient-to-r from-gray-900 to-gray-700 text-white p-6">
              <h2 className="text-3xl font-bold">Team Leaderboard</h2>
              <p className="text-gray-300 mt-1">Ranked by total commits</p>
            </div>

            <div className="p-6 space-y-4">
              {/* Top 3 */}
              {sortedMembers.slice(0, 3).map((member, index) => {
                const rank = index + 1;
                const percentage = (member.commits / maxCommits) * 100;
                return (
                  <article key={member.id} className="border-2 border-gray-200 rounded-lg p-4 hover:shadow-lg transition">
                    <div className="flex items-center gap-4 mb-3">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-black text-white flex items-center justify-center text-xl font-bold">
                        {rank}
                      </div>
                      <div className="flex-grow">
                        <h3 className="text-lg font-semibold text-gray-900">{member.name}</h3>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-gray-800 to-gray-600 flex items-center justify-end pr-3 transition-all duration-500"
                          style={{ width: `${Math.max(percentage, 5)}%` }}
                        >
                          <span className="text-white font-bold text-sm">{member.commits.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Separator if there are more */}
              {sortedMembers.length > 3 && (
                <div className="flex items-center gap-4 my-6">
                  <hr className="flex-grow border-gray-300" />
                  <span className="text-gray-500 font-medium">Others</span>
                  <hr className="flex-grow border-gray-300" />
                </div>
              )}

              {/* Rest (compact list) */}
              {sortedMembers.slice(3).map((member, index) => {
                const rank = index + 4;
                return (
                  <div key={member.id} className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-lg transition">
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-semibold text-sm">
                      {rank}
                    </span>
                    <div className="flex-grow">
                      <h4 className="font-medium text-gray-900">{member.name}</h4>
                      <p className="text-sm text-gray-600">{member.commits.toLocaleString()} commits</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <footer className="bg-gray-50 border-t border-gray-200 p-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-3xl font-bold text-gray-900">{sortedMembers.length}</div>
                  <div className="text-sm text-gray-600">Repositories</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-gray-900">
                    {sortedMembers.reduce((sum, m) => sum + m.commits, 0).toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Total Commits</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-gray-900">{maxCommits.toLocaleString()}</div>
                  <div className="text-sm text-gray-600">Highest Score</div>
                </div>
              </div>
            </footer>
          </section>
        ) : (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-600">No valid leaderboard data yet. Enter a valid token and click Fetch Now.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;