import { useState, useEffect } from 'react';
import type { TweetData } from '../../shared/types';
import { getTweetData } from '../../shared/storage';

export function useTweetData() {
  const [tweetData, setTweetData] = useState<TweetData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTweetData().then((data) => {
      setTweetData(data);
      setLoading(false);
    });
  }, []);

  return { tweetData, loading };
}
