<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Symfony\Component\DomCrawler\Crawler;
use App\Models\Article;

class ScrapeBeyondChats extends Command
{
    protected $signature = 'scrape:beyondchats';
    protected $description = 'Scrape 5 oldest articles from BeyondChats';

    public function handle()
    {
        $baseUrl = 'https://beyondchats.com/blogs/';
        $response = Http::get($baseUrl);

        if ($response->failed()) {
            $this->error('Failed to fetch blog listing');
            return;
        }

        $crawler = new Crawler($response->body());

        // Collect blog URLs
        $links = collect(
            $crawler->filter('a')->each(function ($node) {
                return $node->attr('href');
            })
        )
        ->filter(fn($link) =>
            $link &&
            str_starts_with($link, 'https://beyondchats.com/blogs/')
        )
        ->unique()
        ->take(5);

        foreach ($links as $link) {
            $articleResponse = Http::get($link);
            if ($articleResponse->failed()) continue;

            $articleCrawler = new Crawler($articleResponse->body());

            $title = $articleCrawler->filter('h1')->count()
                ? trim($articleCrawler->filter('h1')->text())
                : 'No Title';

            $content = $articleCrawler->filter('article')->count()
                ? trim($articleCrawler->filter('article')->text())
                : null;

            Article::updateOrCreate(
                ['url' => $link],
                [
                    'title' => $title,
                    'content' => $content
                ]
            );

            $this->info("Saved: $title");
        }

        $this->info('Articles scraped & stored successfully!');
    }
}
