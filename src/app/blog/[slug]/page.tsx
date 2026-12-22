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

    const url = `https://www.traductionenarabe.fr/blog/${article.slug}`;
    const ogImageUrl = article.imageUrl
        ? article.imageUrl.startsWith("http")
            ? article.imageUrl.replace("https://traductionenarabe.fr", "https://www.traductionenarabe.fr")
            : `https://www.traductionenarabe.fr${article.imageUrl.startsWith("/") ? "" : "/"}${article.imageUrl}`
        : undefined;

    return {
        title: `${article.title} | Traduction en Arabe Aicha Salhi`,
        description: article.summary,
        keywords: article.tags,
        openGraph: {
            title: article.title,
            description: article.summary,
            type: "article",
            url,
            siteName: "Traduction en Arabe - Aicha Salhi",
            locale: "fr_FR",
            publishedTime: article.date,
            authors: [article.author],
            tags: article.tags,
            images: ogImageUrl
                ? [
                      {
                          url: ogImageUrl,
                          alt: article.title,
                      },
                  ]
                : [],
        },
        twitter: {
            card: "summary_large_image",
            title: article.title,
            description: article.summary,
            images: ogImageUrl ? [ogImageUrl] : [],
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
    const jsonLdImageUrl = article.imageUrl
        ? article.imageUrl.startsWith("http")
            ? article.imageUrl.replace("https://traductionenarabe.fr", "https://www.traductionenarabe.fr")
            : `https://www.traductionenarabe.fr${article.imageUrl.startsWith("/") ? "" : "/"}${article.imageUrl}`
        : undefined;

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
            url: "https://www.traductionenarabe.fr",
        },
        mainEntityOfPage: `https://www.traductionenarabe.fr/blog/${article.slug}`,
        keywords: article.tags?.join(", "),
        ...(jsonLdImageUrl ? { image: jsonLdImageUrl } : {}),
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
