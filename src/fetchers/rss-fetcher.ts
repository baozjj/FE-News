import Parser from 'rss-parser';
import type { RSSFeed } from '../parsers/opml-parser.js';

export interface Article {
  title: string;
  link: string;
  published: string;
  summary?: string;
  feedName: string;
  category?: string;
}

export class RSSFetcher {
  private parser: Parser;
  private requestTimeout: number;
  private requestInterval: number;

  constructor(requestTimeout: number = 10000, requestInterval: number = 500) {
    this.parser = new Parser({
      timeout: requestTimeout,
    });
    this.requestTimeout = requestTimeout;
    this.requestInterval = requestInterval;
  }

  /**
   * 抓取单个 RSS 源
   * @param feed RSS 订阅源
   * @param maxArticles 最大文章数
   * @returns 文章列表
   */
  async fetchFeed(feed: RSSFeed, maxArticles: number): Promise<Article[]> {
    try {
      const rssFeed = await this.parser.parseURL(feed.url);
      const articles: Article[] = [];

      const items = rssFeed.items.slice(0, maxArticles);
      
      for (const item of items) {
        if (!item.link) continue;

        articles.push({
          title: item.title || 'Untitled',
          link: item.link,
          published: item.pubDate || item.isoDate || new Date().toISOString(),
          summary: item.contentSnippet || item.content,
          feedName: feed.name,
          category: feed.category,
        });
      }

      return articles;
    } catch (error) {
      console.error(`抓取失败 [${feed.name}]: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  /**
   * 抓取所有 RSS 源
   * @param feeds RSS 订阅源列表
   * @param maxArticles 每个源的最大文章数
   * @returns 所有文章列表
   */
  async fetchAllFeeds(feeds: RSSFeed[], maxArticles: number): Promise<Article[]> {
    const allArticles: Article[] = [];

    for (const feed of feeds) {
      const articles = await this.fetchFeed(feed, maxArticles);
      allArticles.push(...articles);

      // 请求间隔，避免频率限制
      if (this.requestInterval > 0) {
        await this.sleep(this.requestInterval);
      }
    }

    return allArticles;
  }

  /**
   * 延迟函数
   * @param ms 毫秒数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

