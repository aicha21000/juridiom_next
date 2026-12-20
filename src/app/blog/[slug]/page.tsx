import BlogPost from "@/components/BlogPost";
import { getAllArticles, getArticleBySlug, getRelatedArticles } from "@/lib/blog";
import { Metadata } from "next";
import { notFound } from "next/navigation";

type Props = {
    params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
    return getAllArticles().map((article) => ({
        slug: article.slug,
    }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const article = getArticleBySlug(slug);

    if (!article) {
        return {
            title: "Article non trouvé | Traduction en Arabe Aicha Salhi",
        };
    }

    const url = `https://traductionenarabe.fr/blog/${article.slug}`;

    return {
        title: `${article.title} | Traduction en Arabe Aicha Salhi`,
        description: article.summary,
        keywords: article.tags,
        openGraph: {
            title: article.title,
            description: article.summary,
            type: "article",
            url,
            publishedTime: article.date,
            authors: [article.author],
            tags: article.tags,
            images: article.imageUrl ? [article.imageUrl] : [],
        },
        alternates: {
            canonical: url,
        },
    };
}

export default async function Page({ params }: Props) {
    const { slug } = await params;
    const article = getArticleBySlug(slug);

    if (!article) {
        notFound();
    }

    const relatedArticles = getRelatedArticles(article.slug, 3);

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description: article.summary,
        datePublished: article.date,
        dateModified: article.date,
        author: {
            "@type": "Person",
            name: article.author,
        },
        publisher: {
            "@type": "Organization",
            name: "Traduction en Arabe - Aicha Salhi",
            url: "https://traductionenarabe.fr",
        },
        mainEntityOfPage: `https://traductionenarabe.fr/blog/${article.slug}`,
        keywords: article.tags?.join(", "),
        ...(article.imageUrl ? { image: article.imageUrl } : {}),
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <BlogPost article={article} relatedArticles={relatedArticles} />
        </>
    );
}
