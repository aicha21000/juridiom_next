"use client";
import React from 'react';
import Link from 'next/link';
import { useTheme } from '../context/ThemeContext';
import { Article } from '@/lib/blog';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    FaArrowLeft,
    FaArrowRight,
    FaClock,
    FaFacebook,
    FaLinkedin,
    FaTwitter,
    FaUser,
} from 'react-icons/fa';

interface BlogPostProps {
    article: Article;
    relatedArticles?: Article[];
}

function formatFrenchDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

const BlogPost: React.FC<BlogPostProps> = ({ article, relatedArticles = [] }) => {
    const { isDarkMode } = useTheme();

    const canonicalUrl = `https://traductionenarabe.fr/blog/${article.slug}`;
    const encodedUrl = encodeURIComponent(canonicalUrl);
    const encodedTitle = encodeURIComponent(article.title);

    return (
        <div
            className={`min-h-screen ${isDarkMode ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'
                } transition-colors duration-300 pb-20`}
        >
            {/* Header Image or Gradient */}
            <div
                className={`min-h-[280px] md:min-h-[340px] w-full relative overflow-hidden flex items-end ${isDarkMode ? 'bg-gray-900' : 'bg-gray-200'
                    }`}
            >
                {article.imageUrl ? (
                    <img
                        src={article.imageUrl}
                        alt={article.title}
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                ) : (
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-red-700 via-red-600 to-orange-600" />
                )}
                <div className="absolute inset-0 bg-black/35" />
                <div className="relative z-10 w-full p-6 md:p-12">
                    <div className="max-w-4xl mx-auto">
                        <div className="flex flex-wrap items-center gap-3 mb-4">
                            <Link
                                href="/blog"
                                className="inline-flex items-center text-white/85 hover:text-white text-sm font-medium transition-colors"
                            >
                                <FaArrowLeft className="mr-2" /> Retour au blog
                            </Link>
                            {article.category && (
                                <span className="px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-bold uppercase tracking-wider">
                                    {article.category}
                                </span>
                            )}
                        </div>
                        <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-4 leading-tight">
                            {article.title}
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-white/90 text-sm md:text-base">
                            <span className="inline-flex items-center gap-1.5">
                                <FaUser className="text-xs opacity-80" /> Par {article.author}
                            </span>
                            <span>•</span>
                            <span>{formatFrenchDate(article.date)}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1.5">
                                <FaClock className="text-xs opacity-80" /> {article.readingTime} min
                                de lecture
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <article className="max-w-4xl mx-auto px-6 py-12">
                {article.summary && (
                    <p
                        className={`text-lg md:text-xl leading-relaxed mb-10 p-6 rounded-2xl border ${isDarkMode
                                ? 'bg-gray-900 border-gray-800 text-gray-200'
                                : 'bg-white border-gray-200 text-gray-700 shadow-sm'
                            }`}
                    >
                        {article.summary}
                    </p>
                )}

                <div className={`prose max-w-none ${isDarkMode ? 'prose-invert text-gray-200' : 'text-gray-800'}`}>
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                            a: ({ href, children, ...props }) => {
                                if (href && href.startsWith('/')) {
                                    return (
                                        <Link href={href} className="font-semibold underline underline-offset-2">
                                            {children}
                                        </Link>
                                    );
                                }
                                return (
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-semibold underline underline-offset-2"
                                        {...props}
                                    >
                                        {children}
                                    </a>
                                );
                            },
                        }}
                    >
                        {article.content}
                    </ReactMarkdown>
                </div>

                {/* Tags */}
                {article.tags && article.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-10">
                        {article.tags.map((tag) => (
                            <span
                                key={tag}
                                className={`text-xs font-medium px-3 py-1 rounded-full ${isDarkMode
                                        ? 'bg-gray-800 text-gray-300'
                                        : 'bg-gray-200/70 text-gray-700'
                                    }`}
                            >
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                {/* Conversion CTA */}
                <div
                    className={`mt-14 p-8 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between gap-6 ${isDarkMode
                            ? 'bg-gradient-to-r from-gray-900 to-red-950/40 border-gray-800'
                            : 'bg-gradient-to-r from-red-50 to-orange-50 border-red-100'
                        }`}
                >
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold mb-1">
                            Besoin de faire traduire ce document ?
                        </h2>
                        <p className={`text-sm md:text-base ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            Traduction certifiée par un traducteur assermenté arabe ↔ français par Aicha Salhi (Cour d&apos;appel
                            de Dijon). Délai standard : 24 à 48h.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3 shrink-0">
                        <Link
                            href="/services"
                            className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors"
                        >
                            Commander
                        </Link>
                        <Link
                            href="/devis"
                            className={`px-5 py-2.5 rounded-xl font-semibold border transition-colors ${isDarkMode
                                    ? 'border-gray-700 text-gray-100 hover:bg-gray-800'
                                    : 'bg-white border-gray-300 text-gray-800 hover:border-red-500 hover:text-red-600'
                                }`}
                        >
                            Devis gratuit
                        </Link>
                    </div>
                </div>

                {/* Share Section */}
                <div
                    className={`mt-12 pt-8 border-t ${isDarkMode ? 'border-gray-800' : 'border-gray-200'
                        }`}
                >
                    <h3 className="text-lg font-bold mb-4">Partager cet article</h3>
                    <div className="flex gap-3">
                        <a
                            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Partager sur Facebook"
                            className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                        >
                            <FaFacebook />
                        </a>
                        <a
                            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Partager sur LinkedIn"
                            className="p-3 rounded-full bg-blue-700 text-white hover:bg-blue-800 transition-colors"
                        >
                            <FaLinkedin />
                        </a>
                        <a
                            href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Partager sur X / Twitter"
                            className="p-3 rounded-full bg-sky-500 text-white hover:bg-sky-600 transition-colors"
                        >
                            <FaTwitter />
                        </a>
                    </div>
                </div>

                {/* Related articles */}
                {relatedArticles.length > 0 && (
                    <section
                        className={`mt-16 pt-10 border-t ${isDarkMode ? 'border-gray-800' : 'border-gray-200'
                            }`}
                    >
                        <h2 className="text-2xl font-extrabold mb-6">Articles recommandés</h2>
                        <div className="grid md:grid-cols-3 gap-6">
                            {relatedArticles.map((related) => (
                                <Link
                                    key={related.slug}
                                    href={`/blog/${related.slug}`}
                                    className={`p-5 rounded-2xl border flex flex-col transition-all hover:shadow-lg hover:-translate-y-0.5 ${isDarkMode
                                            ? 'bg-gray-900 border-gray-800 hover:border-red-600/60'
                                            : 'bg-white border-gray-200 hover:border-red-300'
                                        }`}
                                >
                                    <span className="text-xs font-semibold text-red-600 mb-2">
                                        {related.category || 'Guide'} • {related.readingTime} min
                                    </span>
                                    <h3 className="font-bold leading-snug mb-2 line-clamp-2">
                                        {related.title}
                                    </h3>
                                    <p
                                        className={`text-sm line-clamp-2 mb-4 flex-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                            }`}
                                    >
                                        {related.summary}
                                    </p>
                                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-red-600">
                                        Lire <FaArrowRight className="text-xs" />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </article>
        </div>
    );
};

export default BlogPost;
