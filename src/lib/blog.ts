import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const postsDirectory = path.join(process.cwd(), 'src/content/articles');

export interface Article {
    slug: string;
    title: string;
    date: string;
    author: string;
    summary: string;
    content: string;
    category?: string;
    tags?: string[];
    imageUrl?: string;
    readingTime: number;
}

function estimateReadingTime(content: string): number {
    const plainText = content
        .replace(/[#>*_`[\]()-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!plainText) return 1;
    const words = plainText.split(' ').length;
    return Math.max(1, Math.ceil(words / 210));
}

function parseArticleFile(slug: string, fileContents: string): Article {
    const { data, content } = matter(fileContents);

    return {
        ...data,
        slug,
        content,
        title: typeof data.title === 'string' && data.title.trim() ? data.title : 'Sans titre',
        date: typeof data.date === 'string' && data.date.trim() ? data.date : new Date().toISOString().slice(0, 10),
        author: typeof data.author === 'string' && data.author.trim() ? data.author : 'Aicha Salhi',
        summary: typeof data.summary === 'string' ? data.summary : '',
        category: typeof data.category === 'string' && data.category.trim() ? data.category : 'Guides',
        tags: Array.isArray(data.tags) ? data.tags : [],
        imageUrl: typeof data.imageUrl === 'string' && data.imageUrl.trim() ? data.imageUrl : undefined,
        readingTime: estimateReadingTime(content),
    };
}

export function getAllArticles(): Article[] {
    if (!fs.existsSync(postsDirectory)) {
        return [];
    }

    const fileNames = fs.readdirSync(postsDirectory);
    const allArticlesData = fileNames
        .filter((fileName) => fileName.endsWith('.md'))
        .map((fileName) => {
            const slug = fileName.replace(/\.md$/, '');
            const fullPath = path.join(postsDirectory, fileName);
            const fileContents = fs.readFileSync(fullPath, 'utf8');
            return parseArticleFile(slug, fileContents);
        });

    return allArticlesData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getArticleBySlug(slug: string): Article | null {
    try {
        const fullPath = path.join(postsDirectory, `${slug}.md`);
        if (!fs.existsSync(fullPath)) {
            return null;
        }
        const fileContents = fs.readFileSync(fullPath, 'utf8');
        return parseArticleFile(slug, fileContents);
    } catch {
        return null;
    }
}

export function getRelatedArticles(currentSlug: string, limit = 3): Article[] {
    const allArticles = getAllArticles();
    const current = allArticles.find((article) => article.slug === currentSlug);
    const others = allArticles.filter((article) => article.slug !== currentSlug);

    if (!current) {
        return others.slice(0, limit);
    }

    const currentTags = new Set((current.tags || []).map((tag) => tag.toLowerCase()));

    return others
        .map((article) => {
            let score = 0;
            if (article.category && current.category && article.category === current.category) {
                score += 3;
            }
            for (const tag of article.tags || []) {
                if (currentTags.has(tag.toLowerCase())) {
                    score += 2;
                }
            }
            return { article, score };
        })
        .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return new Date(b.article.date).getTime() - new Date(a.article.date).getTime();
        })
        .slice(0, limit)
        .map((entry) => entry.article);
}
