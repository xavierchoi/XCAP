import { useState, useEffect } from 'react';
import type { TweetData } from '../../shared/types';
import { getTweetData } from '../../shared/storage';

export function useTweetData() {
  const [tweetData, setTweetData] = useState<TweetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    getTweetData()
      .then((data) => {
        setTweetData(data);
      })
      .catch((err) => {
        console.error('[Xcap] Failed to load tweet data:', err);
        setError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return { tweetData, loading, error };
}
